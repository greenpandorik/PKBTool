mod backup;
mod gui;
#[cfg(target_os = "linux")]
mod hid;
#[cfg(windows)]
#[path = "windows.rs"]
mod hid;
mod models;
mod protocol;
use std::{
    env,
    fs::{self, OpenOptions},
    io::Write,
    path::Path,
    time::{SystemTime, UNIX_EPOCH},
};
type Res<T> = Result<T, String>;
fn hex(b: &[u8]) -> String {
    use std::fmt::Write;
    let mut s = String::with_capacity(b.len() * 2);
    for x in b {
        write!(s, "{x:02X}").unwrap()
    }
    s
}
fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}
fn save(dest: &Path, bytes: &[u8]) -> Res<()> {
    let temp = dest.with_file_name(format!(".pkb-{}-{}.tmp", std::process::id(), now()));
    let mut opts = OpenOptions::new();
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        opts.mode(0o600);
    }
    let mut f = opts
        .create_new(true)
        .write(true)
        .open(&temp)
        .map_err(|e| format!("{}: {e}", temp.display()))?;
    let result = f
        .write_all(bytes)
        .and_then(|_| f.sync_all())
        .and_then(|_| fs::hard_link(&temp, dest));
    let _ = fs::remove_file(temp);
    result.map_err(|e| format!("Сохранение {}: {e}", dest.display()))
}
fn read_config(
    dev: &hid::Device,
    port: &mut hid::Hid,
    progress: impl FnMut(usize),
) -> Res<protocol::Dump> {
    match dev.model.driver {
        models::Driver::Pkb60 => protocol::capture(port, progress),
    }
}
fn run() -> Res<()> {
    let mut args = env::args().skip(1);
    let cmd = args.next().unwrap_or_else(|| {
        if cfg!(windows)
            || env::var_os("DISPLAY").is_some()
            || env::var_os("WAYLAND_DISPLAY").is_some()
        {
            "gui".into()
        } else {
            "help".into()
        }
    });
    match cmd.as_str() {
        "models" => {
            for model in models::MODELS {
                println!(
                    "{}  {:04x}:{:04x}  experimental read",
                    model.name, model.vid, model.pid
                )
            }
        }
        "help" | "--help" | "-h" => println!(
            "PKBTool {} · {} x86_64 · экспериментальное чтение конфигурации PKB-60
  pkbtool models               Поддерживаемые модели
  pkbtool list                 Показать интерфейсы 0483:5017
  pkbtool inspect              Показать также HID-дескриптор
  pkbtool read [--device ID] [--output copy.pkb.json]
  pkbtool check copy.pkb.json [reference.DAT]   Проверить файл без USB
  pkbtool gui                  Локальный интерфейс в браузере
Только для стенда. Во время чтения не нажимайте клавиши и не проводите карты.
Данные сохраняются в собственном формате JSON. Запись настроек недоступна.",
            env!("CARGO_PKG_VERSION"),
            env::consts::OS
        ),
        "list" | "inspect" if args.len() == 0 => {
            let ds = hid::scan()?;
            print!("{}", hid::listing(&ds, cmd == "inspect"));
        }
        "check" if (1..=2).contains(&args.len()) => {
            protocol::check::check(&args.next().unwrap(), args.next())?
        }
        "gui" if args.len() == 0 => gui::serve()?,
        "read" => {
            let mut device = None;
            let mut output = None;
            while let Some(k) = args.next() {
                let v = args.next().ok_or("Пропущено значение аргумента")?;
                match k.as_str() {
                    "--device" if device.is_none() => device = Some(v),
                    "--output" if output.is_none() => output = Some(v),
                    _ => return Err(format!("Неизвестный или повторный аргумент {k}")),
                }
            }
            let dev = hid::choose(&hid::scan()?, device.as_deref())?;
            let name = output.unwrap_or_else(|| format!("pkb60-{}.pkb.json", now()));
            if !name.ends_with(".json") {
                return Err("Укажите расширение .json".into());
            }
            let dest = Path::new(&name);
            if dest.symlink_metadata().is_ok() {
                return Err(format!("Файл {name} существует. Выберите другое имя."));
            }
            let dir = dest
                .parent()
                .filter(|x| !x.as_os_str().is_empty())
                .unwrap_or(Path::new("."));
            if !dir.is_dir() {
                return Err("Папка назначения не найдена".into());
            }
            let mut port = hid::Hid::open(&dev)?;
            eprintln!("{} · Чтение конфигурации. Не нажимайте клавиши.", dev.path);
            let d = crate::read_config(&dev, &mut port, |n| {
                if n % 50 == 0 {
                    eprintln!("Пакетов: {n}")
                }
            })?;
            drop(port);
            println!("{}", d.summary());
            if let Some((n, base)) = d.grid() {
                println!("F0 OK · {n} × 6 · первый ID {base}");
            }
            let backup = backup::capture(&d);
            if let Ok(path) = &backup {
                println!("Backup: {}", path.display());
            }
            save(dest, d.json().as_bytes())?;
            if matches!(d.shape(), "60x6" | "84x6") {
                backup.map_err(|e| format!("Backup failed: {e}"))?;
            }
            println!(
                "{name} · F6 получен · записей: {} · {}",
                d.count(),
                d.shape()
            );
            if !matches!(d.shape(), "60x6" | "84x6") {
                return Err(if d.shape() == "multiple-settings" {
                    "Несколько вариантов настроек. Снимок сохранён для диагностики. Резервная копия не подтверждена.".into()
                } else {
                    "Снимок сохранён для диагностики, полнота не подтверждена.".into()
                });
            }
        }
        _ => return Err("Проверьте параметры: pkbtool --help".into()),
    }
    Ok(())
}
fn main() {
    if let Err(e) = run() {
        eprintln!("PKBTool: {e}");
        std::process::exit(1)
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn no_overwrite() {
        use super::*;
        #[cfg(unix)]
        use std::os::unix::fs::PermissionsExt;
        let path = env::temp_dir().join(format!("pkb-{}-{}.json", std::process::id(), now()));
        save(&path, b"first").unwrap();
        assert!(save(&path, b"second").is_err());
        assert_eq!(fs::read(&path).unwrap(), b"first");
        #[cfg(unix)]
        assert_eq!(fs::metadata(&path).unwrap().permissions().mode() & 0o077, 0);
        fs::remove_file(path).unwrap();
    }
}
