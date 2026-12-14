//! Offline replay of original CLI snapshots. No HID or backup operations.
use super::{Dump, Frame, Res};
use std::io::Read;

fn input(path: &str) -> Res<String> {
    let mut text = String::new();
    std::fs::File::open(path)
        .and_then(|f| f.take(1_048_577).read_to_string(&mut text))
        .map_err(|e| e.to_string())?;
    if text.len() > 1_048_576 {
        return Err("Файл больше 1 МБ".into());
    }
    Ok(text)
}

fn replay(text: &str) -> Res<Dump> {
    let bad = "Нужен исходный JSON команды read версии 0.3.4 или 0.3.5";
    let rows = text
        .split_once("\"reports_hex\":[\n")
        .and_then(|(_, s)| s.strip_suffix("\n]}\n"))
        .ok_or(bad)?;
    let mut d = Dump::default();
    let mut ended = false;
    for (i, line) in rows.split(",\n").enumerate() {
        let s = line
            .strip_prefix('"')
            .and_then(|s| s.strip_suffix('"'))
            .ok_or(bad)?;
        if ended || i >= 1024 || s.len() != 128 || !s.is_ascii() {
            return Err(bad.into());
        }
        let mut frame: Frame = [0; 64];
        for (byte, pair) in frame.iter_mut().zip(s.as_bytes().chunks_exact(2)) {
            *byte = u8::from_str_radix(std::str::from_utf8(pair).map_err(|_| bad)?, 16)
                .map_err(|_| bad)?;
        }
        ended = d.push(frame)?;
    }
    // Require canonical serialization, including the derived key table and all settings.
    if !ended || d.json() != text {
        return Err("Снимок не завершён или JSON не совпадает с исходными пакетами".into());
    }
    Ok(d)
}

fn compare(d: &Dump, source: &str, base: u8) -> Res<usize> {
    let bad = "Нужна таблица HomeCare DAT V0.4 с 84 ID и 6 слоями";
    let mut seen = std::collections::BTreeSet::new();
    let mut diffs = 0;
    let mut version = false;
    for line in source.lines().map(str::trim) {
        if line.trim_matches('*').trim() == "END OF KEY FILE" {
            if version && seen.len() == 504 {
                return Ok(diffs);
            }
            break;
        }
        if line.starts_with('*') {
            if let Some((a, b)) = line.trim_start_matches('*').split_once(':') {
                version |= a.trim().eq_ignore_ascii_case("Version")
                    && b.trim().eq_ignore_ascii_case("V0.4");
            }
            continue;
        }
        if line.is_empty() {
            continue;
        }
        let fields = line
            .strip_prefix('<')
            .and_then(|s| s.strip_suffix('>'))
            .ok_or(bad)?
            .split_ascii_whitespace()
            .map(str::parse::<u8>)
            .collect::<Result<Vec<_>, _>>()
            .map_err(|_| bad)?;
        let &[id, l, ref codes @ ..] = fields.as_slice() else {
            return Err(bad.into());
        };
        if !(1..=84).contains(&id)
            || !(1..=6).contains(&l)
            || codes.len() > 55
            || !seen.insert((id, l))
        {
            return Err(bad.into());
        }
        let key = d.keys.get(&(id - 1 + base, l)).ok_or(bad)?;
        if key.as_slice() != codes {
            diffs += 1;
        }
    }
    Err(bad.into())
}

pub fn check(path: &str, reference: Option<String>) -> Res<()> {
    let d = replay(&input(path)?)?;
    println!("{} F6 OK", d.summary());
    let Some((n, base)) = d.grid() else {
        return Err("Неполная или неизвестная таблица F0".into());
    };
    println!(
        "F0 OK · {n} × 6 · первый ID {base} · назначений с данными {}",
        d.keys.values().filter(|v| !v.is_empty()).count()
    );
    let positions: Vec<_> = (0..15)
        .filter(|i| d.reader.windows(2).any(|w| w[0][*i] != w[1][*i]))
        .map(|i| i + 1)
        .collect();
    println!(
        "F9 · различаются позиции байтов {positions:?} · статус снимка {}",
        d.shape()
    );
    println!("Проверена структура файла. Восстановление не проверено.");
    if let Some(file) = reference {
        if n != 84 {
            return Err("Для сравнения нужны 84 ID".into());
        }
        let diffs = compare(&d, &input(&file)?, base)?;
        println!(
            "DAT ↔ F0 · совпало {} из 504 · различий {diffs} · только байты назначений",
            504 - diffs
        );
        if diffs != 0 {
            return Err("Есть различия с DAT".into());
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn replay_register_and_compare() {
        let mut d = Dump::default();
        let mut dat = String::from("* Version : V0.4\r\n");
        for l in 1..=6 {
            for id in 1..=84 {
                let mut f = [0; 64];
                f[1..6].copy_from_slice(&[0xf0, l, id, 1, id]);
                d.push(f).unwrap();
                dat.push_str(&format!("<{id} {l} {id} >\r\n"));
            }
        }
        for (op, val) in [(0xf4, 1), (0xf9, 0), (0xf9, 1), (0xf9, 2), (0xf6, 0)] {
            let mut f = [0; 64];
            f[1] = op;
            f[2] = val;
            d.push(f).unwrap();
        }
        let text = d.json();
        let d = replay(&text).unwrap();
        assert_eq!(d.grid(), Some((84, 1)));
        assert_eq!(d.shape(), "multiple-settings");
        assert!(crate::backup::capture(&d).is_err());
        assert!(replay(&text.replace("\"hex\":\"01\"", "\"hex\":\"02\"")).is_err());
        assert!(replay(&text[..text.len() - 5]).is_err());
        assert!(compare(&d, &dat, 1).is_err());
        dat.push_str("***END OF KEY FILE***\n");
        assert_eq!(compare(&d, &dat, 1).unwrap(), 0);
        assert_eq!(
            compare(&d, &dat.replace("<84 6 84 >", "<84 6 >"), 1).unwrap(),
            1
        );
        assert!(compare(&d, &dat.replace("<84 6 84 >", "<83 6 >"), 1).is_err());
    }
}
