//! Single-session loopback UI. The fragment secret never appears in request URLs.
//! Only fixed operations on a freshly enumerated hidraw device are available.
use crate::{hex, hid, Res};
use std::{
    io::{Read, Write},
    net::{TcpListener, TcpStream},
    sync::{
        atomic::{AtomicBool, AtomicUsize, Ordering},
        Arc,
    },
    thread,
    time::Duration,
};
const PAGE: &str = include_str!(concat!(env!("OUT_DIR"), "/gui.html"));
#[derive(Default)]
struct State {
    busy: AtomicBool,
    count: AtomicUsize,
    stop: AtomicBool,
}
fn response(stream: &mut TcpStream, code: &str, mime: &str, data: &str) {
    let _=write!(stream,"HTTP/1.1 {code}\r\nContent-Type: {mime}; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nReferrer-Policy: no-referrer\r\nContent-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'\r\n\r\n{data}",data.len());
}
fn api(path: &str, state: &State) -> Res<String> {
    match path {
        "/list" => {
            let devices = hid::scan()?;
            Ok(format!(
                "[{}]",
                devices
                    .iter()
                    .map(|d| format!(
                        r#"{{"path":"{}","ok":{},"status":"{}"}}"#,
                        d.path, d.ok, d.status
                    ))
                    .collect::<Vec<_>>()
                    .join(",")
            ))
        }
        "/progress" => Ok(state.count.load(Ordering::Relaxed).to_string()),
        "/quit" if !state.busy.load(Ordering::Acquire) => {
            state.stop.store(true, Ordering::Release);
            Ok("true".into())
        }
        _ => {
            let name = path
                .strip_prefix("/read/")
                .filter(|s| hid::node(s))
                .ok_or("Операция недоступна")?;
            if state.busy.swap(true, Ordering::AcqRel) {
                return Err("Чтение уже запущено".into());
            }
            state.count.store(0, Ordering::Relaxed);
            let result = (|| {
                let dev = hid::choose(&hid::scan()?, Some(&hid::device_path(name)))?;
                let mut port = hid::Hid::open(&dev)?;
                crate::read_config(&dev, &mut port, |n| state.count.store(n, Ordering::Relaxed))
                    .map(|d| {
                        let name = crate::backup::capture(&d)
                            .ok()
                            .and_then(|path| path.file_name()?.to_str().map(str::to_owned))
                            .unwrap_or_default();
                        format!(r#"{{"backup":"{}","snapshot":{}}}"#, name, d.json())
                    })
            })();
            state.busy.store(false, Ordering::Release);
            result
        }
    }
}
fn handle(mut stream: TcpStream, key: &str, host: &str, state: &State) {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(3)));
    let _ = stream.set_write_timeout(Some(Duration::from_secs(5)));
    let mut buf = [0; 8192];
    let mut len = 0;
    while !buf[..len].windows(4).any(|s| s == b"\r\n\r\n") {
        let Ok(n) = stream.read(&mut buf[len..]) else {
            return;
        };
        if n == 0 {
            return;
        }
        len += n
    }
    let Ok(req) = std::str::from_utf8(&buf[..len]) else {
        return;
    };
    let mut lines = req.split("\r\n");
    let first = lines
        .next()
        .unwrap_or("")
        .split_ascii_whitespace()
        .collect::<Vec<_>>();
    let headers = lines
        .take_while(|l| !l.is_empty())
        .filter_map(|l| l.split_once(':'))
        .collect::<Vec<_>>();
    let field = |k: &str| {
        headers
            .iter()
            .find(|(h, _)| h.eq_ignore_ascii_case(k))
            .map(|(_, v)| v.trim())
    };
    if first.len() != 3 || field("host") != Some(host) {
        return;
    }
    if first[0] == "GET" && first[1] == "/" {
        response(&mut stream, "200 OK", "text/html", PAGE);
        return;
    }
    if first[0] != "POST"
        || field("x-pkb") != Some(key)
        || field("origin") != Some(format!("http://{host}").as_str())
    {
        response(&mut stream, "403 Forbidden", "text/plain", "Доступ закрыт");
        return;
    }
    match api(first[1], state) {
        Ok(s) => response(&mut stream, "200 OK", "application/json", &s),
        Err(e) => response(&mut stream, "400 Bad Request", "text/plain", &e),
    }
}
pub fn serve() -> Res<()> {
    let mut bytes = [0; 24];
    #[cfg(unix)]
    {
        extern "C" {
            fn geteuid() -> u32;
        }
        // No browser or HTTP service as root.
        if unsafe { geteuid() } == 0 {
            return Err("Запускайте GUI обычным пользователем, без sudo.".into());
        }

        std::fs::File::open("/dev/urandom")
            .and_then(|mut f| f.read_exact(&mut bytes))
            .map_err(|e| e.to_string())?;
    }
    #[cfg(windows)]
    hid::random(&mut bytes)?;
    let key = hex(&bytes);
    let listener = TcpListener::bind("127.0.0.1:0").map_err(|e| e.to_string())?;
    let host = listener
        .local_addr()
        .map_err(|e| e.to_string())?
        .to_string();
    let url = format!("http://{host}/#{key}");
    println!("Откройте в браузере на этой машине: {url}\nДля остановки нажмите Ctrl+C.");
    let _ = std::io::stdout().flush();
    #[cfg(unix)]
    if std::env::var_os("PKB_NO_OPEN").is_none()
        && (std::env::var_os("DISPLAY").is_some() || std::env::var_os("WAYLAND_DISPLAY").is_some())
    {
        let _ = std::process::Command::new("xdg-open").arg(&url).spawn();
    }
    #[cfg(windows)]
    if std::env::var_os("PKB_NO_OPEN").is_none() {
        hid::launch(&url)?;
    }
    let state = Arc::new(State::default());
    listener.set_nonblocking(true).map_err(|e| e.to_string())?;
    while !state.stop.load(Ordering::Acquire) {
        if Arc::strong_count(&state) < 12 {
            match listener.accept() {
                Ok((s, _)) => {
                    let (k, h, st) = (key.clone(), host.clone(), Arc::clone(&state));
                    thread::spawn(move || handle(s, &k, &h, &st));
                    continue;
                }
                Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => (),
                Err(e) => return Err(e.to_string()),
            }
        }
        thread::sleep(Duration::from_millis(25))
    }
    while Arc::strong_count(&state) > 1 {
        thread::sleep(Duration::from_millis(25))
    }
    Ok(())
}
