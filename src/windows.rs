//! Windows HID transport. Expose opaque IDs to the browser, never device paths.
use crate::{
    models::{Model, MODELS},
    protocol::{Frame, Request, Transport},
    Res,
};
use std::{
    collections::hash_map::DefaultHasher,
    ffi::c_void,
    fs::{File, OpenOptions},
    hash::{Hash, Hasher},
    io,
    os::windows::{fs::OpenOptionsExt, io::AsRawHandle},
    ptr::{null, null_mut},
};
type Handle = *mut c_void;
#[repr(C)]
#[derive(Default)]
struct Attributes {
    size: u32,
    vid: u16,
    pid: u16,
    version: u16,
}
#[repr(C)]
#[derive(Default)]
struct Caps {
    usage: u16,
    page: u16,
    input: u16,
    output: u16,
    feature: u16,
    reserved: [u16; 17],
    counts: [u16; 10],
}
#[repr(C)]
#[derive(Default)]
struct Overlapped {
    internal: usize,
    high: usize,
    offset: u64,
    event: usize,
}
#[link(name = "hid")]
extern "system" {
    fn HidD_GetHidGuid(guid: *mut u32);
    fn HidD_GetAttributes(h: Handle, a: *mut Attributes) -> u8;
    fn HidD_GetPreparsedData(h: Handle, p: *mut Handle) -> u8;
    fn HidD_FreePreparsedData(p: Handle) -> u8;
    fn HidP_GetCaps(p: Handle, c: *mut Caps) -> i32;
}
#[link(name = "cfgmgr32")]
extern "system" {
    fn CM_Get_Device_Interface_List_SizeW(
        n: *mut u32,
        g: *const u32,
        id: *const u16,
        flags: u32,
    ) -> u32;
    fn CM_Get_Device_Interface_ListW(
        g: *const u32,
        id: *const u16,
        buf: *mut u16,
        n: u32,
        flags: u32,
    ) -> u32;
}
#[link(name = "kernel32")]
extern "system" {
    fn ReadFile(h: Handle, buf: *mut u8, len: u32, n: *mut u32, o: *mut Overlapped) -> i32;
    fn WriteFile(h: Handle, buf: *const u8, len: u32, n: *mut u32, o: *mut Overlapped) -> i32;
    fn GetOverlappedResultEx(
        h: Handle,
        o: *mut Overlapped,
        n: *mut u32,
        ms: u32,
        alert: i32,
    ) -> i32;
    fn CancelIoEx(h: Handle, o: *mut Overlapped) -> i32;
    fn GetOverlappedResult(h: Handle, o: *mut Overlapped, n: *mut u32, wait: i32) -> i32;
}
#[link(name = "bcrypt")]
extern "system" {
    fn BCryptGenRandom(alg: Handle, buf: *mut u8, n: u32, flags: u32) -> i32;
}
#[link(name = "shell32")]
extern "system" {
    fn ShellExecuteW(
        hwnd: Handle,
        op: *const u16,
        file: *const u16,
        args: *const u16,
        dir: *const u16,
        show: i32,
    ) -> isize;
}
pub fn random(buf: &mut [u8; 24]) -> Res<()> {
    if unsafe { BCryptGenRandom(null_mut(), buf.as_mut_ptr(), 24, 2) } != 0 {
        return Err("Windows RNG unavailable".into());
    }
    Ok(())
}
pub fn launch(url: &str) -> Res<()> {
    let wide: Vec<_> = url.encode_utf16().chain([0]).collect();
    if unsafe { ShellExecuteW(null_mut(), null(), wide.as_ptr(), null(), null(), 1) } <= 32 {
        eprintln!("Open the URL above in your browser.");
    }
    Ok(())
}
#[derive(Clone)]
pub struct Device {
    pub model: &'static Model,
    pub path: String,
    pub status: String,
    pub ok: bool,
    interface: String,
}
pub fn device_path(name: &str) -> String {
    name.into()
}
pub fn node(s: &str) -> bool {
    s.strip_prefix("hid-")
        .is_some_and(|id| id.len() == 16 && id.bytes().all(|b| b.is_ascii_hexdigit()))
}
fn identify(f: &File) -> Option<(&'static Model, Caps)> {
    let h = f.as_raw_handle();
    let mut a = Attributes {
        size: std::mem::size_of::<Attributes>() as u32,
        ..Default::default()
    };
    let mut p = null_mut();
    let mut c = Caps::default();
    // Only a valid HID handle and caller-owned buffers are passed to HID.DLL.
    unsafe {
        if HidD_GetAttributes(h, &mut a) == 0 {
            return None;
        }
        let model = MODELS.iter().find(|m| m.vid == a.vid && m.pid == a.pid)?;
        if HidD_GetPreparsedData(h, &mut p) == 0 {
            return None;
        }
        let rc = HidP_GetCaps(p, &mut c);
        HidD_FreePreparsedData(p);
        (rc == 0x110000).then_some((model, c))
    }
}
fn compatible(c: &Caps) -> bool {
    // Windows includes the leading report ID byte in both counts.
    c.input == 65 && c.output == 65 && !(c.page == 1 && matches!(c.usage, 2 | 6 | 7))
}
pub fn scan() -> Res<Vec<Device>> {
    let mut guid = [0u32; 4];
    let mut len = 0;
    unsafe { HidD_GetHidGuid(guid.as_mut_ptr()) };
    if unsafe { CM_Get_Device_Interface_List_SizeW(&mut len, guid.as_ptr(), null(), 0) } != 0
        || len > 4_000_000
    {
        return Err("Cannot enumerate HID devices".into());
    }
    if len < 2 {
        return Ok(vec![]);
    }
    let mut buf = vec![0u16; len as usize];
    if unsafe { CM_Get_Device_Interface_ListW(guid.as_ptr(), null(), buf.as_mut_ptr(), len, 0) }
        != 0
    {
        return Err("Device list changed. Refresh.".into());
    }
    let mut list = vec![];
    for item in buf.split(|x| *x == 0).take_while(|x| !x.is_empty()) {
        let Ok(interface) = String::from_utf16(item) else {
            continue;
        };
        let lower = interface.to_ascii_lowercase();
        if !MODELS
            .iter()
            .any(|m| lower.contains(&format!("vid_{:04x}&pid_{:04x}", m.vid, m.pid)))
        {
            continue;
        }
        let Ok(file) = OpenOptions::new()
            .access_mode(0)
            .share_mode(3)
            .open(&interface)
        else {
            continue;
        };
        let Some((model, c)) = identify(&file) else {
            continue;
        };
        let mut hash = DefaultHasher::new();
        lower.hash(&mut hash);
        list.push(Device {
            model,
            interface,
            path: format!("hid-{:016x}", hash.finish()),
            ok: compatible(&c),
            status: format!("IN {} / OUT {} bytes incl. ID", c.input, c.output),
        });
    }
    Ok(list)
}
pub fn choose(list: &[Device], path: Option<&str>) -> Res<Device> {
    let mut matches = list
        .iter()
        .filter(|d| d.ok && path.map_or(true, |s| s == d.path));
    let d = matches.next().ok_or("No compatible PKB-60 HID interface")?;
    if matches.next().is_some() {
        return Err("Specify a single --device ID".into());
    }
    Ok(d.clone())
}
pub fn listing(devs: &[Device], _: bool) -> String {
    if devs.is_empty() {
        return "No PKB-60 HID interface detected.\n".into();
    }
    devs.iter()
        .map(|d| {
            format!(
                "{}  {}  {}  {}\n",
                d.path,
                d.model.name,
                d.status,
                if d.ok { "experimental" } else { "skip" }
            )
        })
        .collect()
}
pub struct Hid(File);
impl Hid {
    pub fn open(dev: &Device) -> Res<Self> {
        let f = OpenOptions::new()
            .read(true)
            .write(true)
            .share_mode(0)
            .custom_flags(0x40000000)
            .open(&dev.interface)
            .map_err(|e| e.to_string())?;
        let (m, c) = identify(&f).ok_or("HID identity changed")?;
        if !dev.ok || !compatible(&c) || (m.vid, m.pid) != (dev.model.vid, dev.model.pid) {
            return Err("Unsupported HID interface".into());
        }
        Ok(Self(f))
    }
    fn transfer(&mut self, buf: &mut [u8; 65], write: bool) -> Res<()> {
        let h = self.0.as_raw_handle();
        let mut ov = Overlapped::default();
        let mut n = 0;
        // One operation per exclusive handle. Drain any cancelled I/O before releasing
        // the OVERLAPPED structure and buffer borrowed by the kernel.
        unsafe {
            let ok = if write {
                WriteFile(h, buf.as_ptr(), 65, &mut n, &mut ov)
            } else {
                ReadFile(h, buf.as_mut_ptr(), 65, &mut n, &mut ov)
            };
            if ok == 0 {
                let err = io::Error::last_os_error();
                if err.raw_os_error() != Some(997) {
                    return Err(err.to_string());
                }
                if GetOverlappedResultEx(h, &mut ov, &mut n, 3000, 0) == 0 {
                    let error = io::Error::last_os_error();
                    CancelIoEx(h, &mut ov);
                    GetOverlappedResult(h, &mut ov, &mut n, 1);
                    return Err(error.to_string());
                }
            }
        }
        if n != 65 {
            return Err(format!("Short HID report: {n}"));
        }
        Ok(())
    }
}
impl Transport for Hid {
    fn send(&mut self, r: Request) -> Res<()> {
        self.transfer(&mut r.report(), true)
    }
    fn receive(&mut self) -> Res<Frame> {
        let mut b = [0; 65];
        self.transfer(&mut b, false)?;
        if b[0] != 0 {
            return Err("Numbered HID report not supported".into());
        }
        Ok(b[1..].try_into().unwrap())
    }
}
#[test]
fn windows_report_filter() {
    let mut c = Caps {
        input: 65,
        output: 65,
        page: 0xff00,
        ..Default::default()
    };
    assert!(compatible(&c));
    c.input = 64;
    assert!(!compatible(&c));
    c.input = 65;
    c.page = 1;
    c.usage = 6;
    assert!(!compatible(&c));
    assert!(node("hid-1234567890abcdef"));
    assert!(!node("hid-../../windows"));
    assert_eq!(std::mem::size_of::<Caps>(), 64);
}
