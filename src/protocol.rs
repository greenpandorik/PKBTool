//! USBKBPCSuit V1.3, read path. No configuration-write command is exposed.
use crate::{hex, Res};
use std::{
    collections::BTreeMap,
    fmt::Write,
    time::{Duration, Instant},
};
pub type Frame = [u8; 64];
pub trait Transport {
    fn send(&mut self, request: Request) -> Res<()>;
    fn receive(&mut self) -> Res<Frame>;
}
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Request {
    Read,
    Ack,
}
impl Request {
    pub fn report(self) -> [u8; 65] {
        let mut b = [match self {
            Self::Read => 0xe2,
            Self::Ack => 0xf5,
        }; 65];
        b[0] = 0; // unnumbered hidraw OUT
        b
    }
}
#[derive(Default, Debug)]
pub struct Dump {
    frames: Vec<Frame>,
    offset: Option<usize>,
    keys: BTreeMap<(u8, u8), Vec<u8>>,
    keyboard: Option<Vec<u8>>,
    reader: Option<Vec<u8>>,
    repeats: usize,
}
impl Dump {
    fn push(&mut self, f: Frame) -> Res<bool> {
        // 0x415db1 passes esp+1c; after ret 4 the opcode is at esp+1d.
        let i = *self.offset.get_or_insert(1);
        let b = &f[i..];
        match b[0] {
            0xf0 => {
                let (layer, key, len) = (b[1], b[2], b[3] as usize);
                if len > 55 {
                    return Err(format!(
                        "F0: длина {} превышает 55, слой {}, ID {}",
                        len, layer, key
                    ));
                }
                if layer > 6 {
                    return Err(format!("F0: неожиданный слой {layer}"));
                }
                let value = b[4..4 + len].to_vec();
                if let Some(old) = self.keys.get(&(key, layer)) {
                    if *old != value {
                        return Err(format!("Разные ответы для ID {key}, слой {layer}"));
                    }
                    self.repeats += 1
                }
                self.keys.insert((key, layer), value);
            }
            0xf4 | 0xf9 => {
                let (dest, n) = if b[0] == 0xf4 {
                    (&mut self.keyboard, 4)
                } else {
                    (&mut self.reader, 15)
                };
                let value = b[1..=n].to_vec();
                if let Some(ref old) = dest {
                    if *old != value {
                        return Err("Несовпадение повторных настроек".into());
                    }
                    self.repeats += 1;
                }
                *dest = Some(value);
            }
            0xf6 => {
                if self.keys.is_empty() {
                    return Err("F6 без данных клавиш".into());
                }
            }
            op => {
                return Err(format!(
                "Неизвестный ответ 0x{op:02X} в байте 1 (байт 0 = 0x{:02X}). Чтение остановлено.",
                f[0]
            ))
            }
        }
        self.frames.push(f);
        Ok(b[0] == 0xf6)
    }
    pub fn count(&self) -> usize {
        self.keys.len()
    }
    pub fn shape(&self) -> &str {
        if self.keyboard.is_none() || self.reader.is_none() {
            return "missing-settings";
        }
        for n in [60u8, 84] {
            if self.count() == n as usize * 6
                && (0..n).all(|k| (1..=6).all(|l| self.keys.contains_key(&(k, l))))
            {
                return if n == 60 { "60x6" } else { "84x6" };
            }
        }
        "unexpected-grid"
    }
    pub fn json(&self) -> String {
        let settings = |v: &Option<Vec<u8>>| {
            v.as_ref()
                .map(|x| format!("\"{}\"", hex(x)))
                .unwrap_or_else(|| "null".into())
        };
        let mut out=format!("{{\n\"format\":\"pkbtool/1\",\"usb\":\"0483:5017\",\"end_f6\":true,\"opcode_offset\":{},\"shape\":\"{}\",\"repeats\":{},\n\"keyboard_hex\":{},\"reader_hex\":{},\n\"keys\":[\n",self.offset.unwrap(),self.shape(),self.repeats,settings(&self.keyboard),settings(&self.reader));
        for (i, ((k, l), v)) in self.keys.iter().enumerate() {
            if i > 0 {
                out.push_str(",\n")
            }
            write!(out, "{{\"id\":{k},\"layer\":{l},\"hex\":\"{}\"}}", hex(v)).unwrap()
        }
        out.push_str("\n],\n\"reports_hex\":[\n");
        for (i, f) in self.frames.iter().enumerate() {
            if i > 0 {
                out.push_str(",\n")
            }
            write!(out, "\"{}\"", hex(f)).unwrap()
        }
        out.push_str("\n]}\n");
        out
    }
}
pub fn capture(t: &mut impl Transport, mut progress: impl FnMut(usize)) -> Res<Dump> {
    let mut dump = Dump::default();
    let start = Instant::now();
    t.send(Request::Read)?;
    for n in 0..1024 {
        if start.elapsed() > Duration::from_secs(60) {
            return Err("Превышено время сеанса".into());
        }
        let f = t
            .receive()
            .map_err(|e| format!("{e} Получено пакетов: {n}."))?;
        let done = dump.push(f).map_err(|e| format!("Пакет {}. {e}", n + 1))?;
        if !done {
            t.send(Request::Ack)?;
        }
        progress(n + 1);
        if done {
            return Ok(dump);
        }
    }
    Err("Нет F6 после 1024 пакетов".into())
}

#[cfg(test)]
mod tests {
    use super::*;
    struct Fake(Vec<Frame>, Vec<Request>);
    impl Transport for Fake {
        fn send(&mut self, r: Request) -> Res<()> {
            self.1.push(r);
            Ok(())
        }
        fn receive(&mut self) -> Res<Frame> {
            self.0.pop().ok_or("timeout".into())
        }
    }
    fn f(data: &[u8]) -> Frame {
        let mut b = [0; 64];
        b[1..1 + data.len()].copy_from_slice(data);
        b
    }
    #[test]
    fn exchange() {
        let mut t = Fake(
            vec![
                f(&[0xf6]),
                f(&[0xf9, 1]),
                f(&[0xf4, 2]),
                f(&[0xf0, 1, 7, 2, 5, 6]),
            ],
            vec![],
        );
        let d = capture(&mut t, |_| {}).unwrap();
        assert_eq!(
            t.1,
            [Request::Read, Request::Ack, Request::Ack, Request::Ack]
        );
        assert_eq!(d.keys[&(7, 1)], [5, 6]);
        assert_eq!(d.shape(), "unexpected-grid");
        assert!(d.json().contains("0506"));
    }
    #[test]
    fn wire() {
        for (r, v) in [(Request::Read, 0xe2), (Request::Ack, 0xf5)] {
            let b = r.report();
            assert_eq!(b[0], 0);
            assert_eq!(&b[1..], &[v; 64]);
        }
    }
    #[test]
    fn interrupted() {
        let mut t = Fake(vec![f(&[0xf0, 1, 0, 1, 5])], vec![]);
        assert!(capture(&mut t, |_| {}).unwrap_err().contains("timeout"));
    }
    #[test]
    fn reject_bad() {
        for invalid in [
            f(&[0xf6]),
            f(&[0xf0, 1, 2, 56]),
            f(&[0xf1]),
            f(&[0xf0, 7]),
            [0; 64],
        ] {
            let mut t = Fake(vec![invalid], vec![]);
            assert!(capture(&mut t, |_| {}).is_err());
            assert_eq!(t.1, [Request::Read])
        }
    }
    #[test]
    fn conflicting() {
        let mut d = Dump::default();
        d.push(f(&[0xf0, 1, 7, 1, 3])).unwrap();
        assert!(d.push(f(&[0xf0, 1, 7, 1, 2])).is_err())
    }
    #[test]
    fn full() {
        for n in [60, 84] {
            let mut input = vec![f(&[0xf6]), f(&[0xf4]), f(&[0xf9])];
            for l in 1..=6 {
                for k in 0..n {
                    input.push(f(&[0xf0, l, k, 1, 3]))
                }
            }
            let mut t = Fake(input, vec![]);
            let d = capture(&mut t, |_| {}).unwrap();
            assert_eq!(d.shape(), format!("{n}x6"));
            assert_eq!(t.1.len(), n as usize * 6 + 3);
        }
    }
}
