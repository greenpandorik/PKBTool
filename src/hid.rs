//! Linux x86_64 hidraw. Recheck the open descriptor against sysfs before any output.
use crate::{
    hex,
    protocol::{Frame, Request, Transport},
    Res,
};
use std::{
    fs::{self, File, OpenOptions},
    io::{self, Read, Write},
    os::{
        fd::AsRawFd,
        unix::fs::{FileTypeExt, OpenOptionsExt},
    },
    path::Path,
};
#[cfg(not(all(target_os = "linux", target_arch = "x86_64")))]
compile_error!("This build supports x86_64 Linux only.");

#[derive(Clone, Debug)]
pub struct Device {
    pub model: &'static crate::models::Model,
    pub path: String,
    pub desc: Vec<u8>,
    pub status: String,
    pub ok: bool,
}
pub fn device_path(name: &str) -> String {
    format!("/dev/{name}")
}
pub fn node(s: &str) -> bool {
    s.strip_prefix("hidraw")
        .is_some_and(|x| !x.is_empty() && x.bytes().all(|c| c.is_ascii_digit()))
}
pub fn scan() -> Res<Vec<Device>> {
    scan_at(Path::new("/sys/class/hidraw"))
}
fn scan_at(root: &Path) -> Res<Vec<Device>> {
    let dir = match fs::read_dir(root) {
        Ok(d) => d,
        Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(vec![]),
        Err(e) => return Err(e.to_string()),
    };
    let mut list = vec![];
    for ent in dir.flatten() {
        let name = ent.file_name().to_string_lossy().to_string();
        if !node(&name) {
            continue;
        }
        let p = ent.path().join("device");
        let Ok(ev) = fs::read_to_string(p.join("uevent")) else {
            continue;
        };
        let Some(model) = crate::models::identify(&ev) else {
            continue;
        };
        let desc = fs::read(p.join("report_descriptor")).unwrap_or_default();
        let size = sizes(&desc);
        let ok = size == Ok(model.bits);
        let status = match size {
            Ok((a, b)) => format!("IN {} / OUT {} бит", a, b),
            Err(e) => e,
        };
        list.push(Device {
            model,
            path: format!("/dev/{name}"),
            desc,
            status,
            ok,
        });
    }
    list.sort_by(|a, b| a.path.cmp(&b.path));
    Ok(list)
}
// Count short HID main items, including constant padding. Never guess a report ID.
fn sizes(desc: &[u8]) -> Res<(u32, u32)> {
    if desc.is_empty() {
        return Err("Нет HID-дескриптора".into());
    }
    let mut pos = 0;
    let mut stack = vec![];
    let mut global = (0u32, 0u32);
    let mut totals = [0u32; 2];
    let err = "Некорректный HID-дескриптор";
    while pos < desc.len() {
        let tag = desc[pos];
        pos += 1;
        if tag == 0xfe {
            return Err("Расширенный дескриптор".into());
        }
        let n = [0, 1, 2, 4][(tag & 3) as usize];
        let mut bytes = [0; 4];
        bytes[..n].copy_from_slice(desc.get(pos..pos + n).ok_or(err)?);
        pos += n;
        let val = u32::from_le_bytes(bytes);
        match tag & 0xfc {
            0x74 => global.0 = val,
            0x94 => global.1 = val,
            0x84 => return Err("Нумерованные отчёты".into()),
            0xa4 => stack.push(global),
            0xb4 => global = stack.pop().ok_or(err)?,
            0x80 | 0x90 => {
                let i = ((tag >> 4) & 1) as usize;
                totals[i] = totals[i]
                    .checked_add(global.0.checked_mul(global.1).ok_or(err)?)
                    .ok_or(err)?;
            }
            _ => (),
        }
    }
    if !stack.is_empty() {
        return Err(err.into());
    }
    Ok((totals[0], totals[1]))
}
pub fn choose(list: &[Device], path: Option<&str>) -> Res<Device> {
    let mut eligible = list
        .iter()
        .filter(|d| d.ok && path.map_or(true, |p| p == d.path));
    let dev = eligible
        .next()
        .ok_or("Нет подходящего интерфейса 0483:5017 с IN/OUT 64 Б. Проверьте pkbtool inspect.")?;
    if eligible.next().is_some() {
        return Err("Несколько подходящих устройств. Укажите --device /dev/hidrawN".into());
    }
    Ok(dev.clone())
}
#[repr(C)]
struct Info {
    bus: u32,
    vendor: u16,
    product: u16,
}
#[repr(C)]
struct Descriptor {
    size: u32,
    bytes: [u8; 4096],
}
#[repr(C)]
struct PollFd {
    fd: i32,
    events: i16,
    revents: i16,
}
extern "C" {
    fn ioctl(fd: i32, cmd: usize, ...) -> i32;
    fn poll(p: *mut PollFd, count: usize, timeout: i32) -> i32;
    fn flock(fd: i32, op: i32) -> i32;
}
pub struct Hid(File);
impl Hid {
    pub fn open(dev: &Device) -> Res<Self> {
        let file = OpenOptions::new()
            .read(true)
            .write(true)
            .custom_flags(0x800 | 0x20000) // O_NONBLOCK | O_NOFOLLOW
            .open(&dev.path)
            .map_err(|e| {
                format!(
                    "{}: {e}. Нужен доступ на чтение и отправку HID-запросов.",
                    dev.path
                )
            })?;
        if !file
            .metadata()
            .map_err(|e| e.to_string())?
            .file_type()
            .is_char_device()
        {
            return Err("Ожидалось символьное устройство".into());
        }
        let fd = file.as_raw_fd();
        let mut info = Info {
            bus: 0,
            vendor: 0,
            product: 0,
        };
        let mut d = Descriptor {
            size: 0,
            bytes: [0; 4096],
        };
        // Linux UAPI HIDIOCGRAWINFO, HIDIOCGRDESCSIZE, HIDIOCGRDESC. Storage
        // matches linux/hidraw.h and outlives each synchronous call.
        unsafe {
            if ioctl(fd, 0x80084803, &mut info as *mut Info) < 0
                || (info.bus, info.vendor, info.product) != (3, dev.model.vid, dev.model.pid)
            {
                return Err("USB ID не совпадает. Запрос отменён.".into());
            }
            if ioctl(fd, 0x80044801, &mut d.size as *mut u32) < 0
                || !(1..=4096).contains(&d.size)
                || ioctl(fd, 0x90044802, &mut d as *mut Descriptor) < 0
                || d.bytes.get(..d.size as usize) != Some(&dev.desc[..])
                || sizes(&dev.desc) != Ok(dev.model.bits)
            {
                return Err("HID-дескриптор изменился или не поддерживается".into());
            }
            if flock(fd, 2 | 4) != 0 {
                return Err("Интерфейс занят или блокировка недоступна".into());
            }
        }
        Ok(Self(file))
    }
}
impl Transport for Hid {
    fn send(&mut self, req: Request) -> Res<()> {
        let n = self
            .0
            .write(&req.report())
            .map_err(|e| format!("Передача HID: {e}"))?;
        if n != 65 {
            return Err(format!("Неполный HID-запрос: {n} из 65"));
        }
        Ok(())
    }
    fn receive(&mut self) -> Res<Frame> {
        let mut p = PollFd {
            fd: self.0.as_raw_fd(),
            events: 1,
            revents: 0,
        };
        // One valid pollfd, no pointer retained by poll.
        let rc = unsafe { poll(&mut p, 1, 3000) };
        if rc == 0 {
            return Err("Нет ответа за 3 с.".into());
        }
        if rc < 0 {
            return Err(io::Error::last_os_error().to_string());
        }
        if p.revents & 0x39 != 1 {
            return Err("Устройство отключено или недоступно.".into());
        }
        let mut b = [0u8; 65];
        let n = self.0.read(&mut b).map_err(|e| e.to_string())?;
        if n != 64 {
            return Err(format!("Получено {n} байт вместо 64."));
        }
        Ok(b[..64].try_into().unwrap())
    }
}
pub fn listing(devs: &[Device], verbose: bool) -> String {
    let mut out = String::new();
    if devs.is_empty() {
        out.push_str("USB HID 0483:5017 не найден. Проверьте USB-подключение и lsusb.\n")
    }
    for d in devs {
        out += &format!(
            "{}  {:04x}:{:04x}  {}  {}\n",
            d.path,
            d.model.vid,
            d.model.pid,
            d.status,
            if d.ok { d.model.name } else { "пропуск" }
        );
        if verbose {
            out += &format!("  descriptor={}\n", hex(&d.desc))
        }
    }
    out
}
#[cfg(test)]
mod tests {
    use super::*;
    const D: &[u8] = &[0x06, 0x00, 0xff, 0x75, 8, 0x95, 64, 0x81, 2, 0x91, 2];
    #[test]
    fn descriptors() {
        assert_eq!(sizes(D), Ok((512, 512)));
        assert!(sizes(&[0x85, 1]).is_err());
        assert!(sizes(&[0x76]).is_err());
        assert_eq!(
            sizes(&[0x75, 8, 0x95, 8, 0x81, 2, 0x75, 1, 0x95, 5, 0x91, 2]),
            Ok((64, 5))
        );
        assert_eq!(
            sizes(&[0x75, 8, 0x95, 64, 0xa4, 0x95, 32, 0x81, 2, 0x81, 2, 0xb4, 0x91, 2]),
            Ok((512, 512))
        );
    }
    #[test]
    fn discovery() {
        let root = std::env::temp_dir().join(format!("pkb-test-{}", std::process::id()));
        fs::create_dir(&root).unwrap();
        for (i, pid) in ["5017", "5000", "5017", "5017"].iter().enumerate() {
            let p = root.join(format!("hidraw{i}/device"));
            fs::create_dir_all(&p).unwrap();
            fs::write(
                p.join("uevent"),
                format!("HID_ID=0003:00000483:0000{pid}\n"),
            )
            .unwrap();
            fs::write(
                p.join("report_descriptor"),
                if i == 3 { &[0x85, 1] } else { D },
            )
            .unwrap();
        }
        let list = scan_at(&root).unwrap();
        fs::remove_dir_all(&root).unwrap();
        assert_eq!(list.len(), 3);
        assert!(choose(&list, None).is_err());
        assert!(choose(&list, Some("/dev/hidraw0")).is_ok());
        assert!(choose(&list, Some("/dev/hidraw3")).is_err());
        assert!(choose(&list, Some("/dev/other")).is_err());
    }
}
