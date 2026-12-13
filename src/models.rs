//! Recognition is deliberately stricter than a vendor/product match.
//! Protocol dispatch is explicit. A new profile does not imply PKB-60 compatibility.
#[derive(Debug, PartialEq, Eq, Clone, Copy)]
pub enum Driver {
    Pkb60,
}
#[derive(Debug)]
pub struct Model {
    pub name: &'static str,
    pub vid: u16,
    pub pid: u16,
    pub bits: (u32, u32),
    pub driver: Driver,
}
pub const MODELS: &[Model] = &[Model {
    name: "PKB-60",
    vid: 0x0483,
    pid: 0x5017,
    bits: (512, 512),
    driver: Driver::Pkb60,
}];
pub fn identify(event: &str) -> Option<&'static Model> {
    MODELS.iter().find(|m| {
        let expected = format!("HID_ID=0003:{:08X}:{:08X}", m.vid, m.pid);
        event
            .lines()
            .any(|line| line.eq_ignore_ascii_case(&expected))
    })
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn exact_usb_match() {
        assert_eq!(
            identify("HID_ID=0003:00000483:00005017").unwrap().name,
            "PKB-60"
        );
        assert!(identify("HID_ID=0005:00000483:00005017").is_none());
        assert!(identify("HID_ID=0003:00000483:00005018").is_none());
    }
}
