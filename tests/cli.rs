use std::process::Command;

#[test]
fn supported_models_are_visible_offline() {
    let result = Command::new(env!("CARGO_BIN_EXE_pkbtool"))
        .arg("models")
        .output()
        .unwrap();
    assert!(result.status.success());
    let out = String::from_utf8(result.stdout).unwrap();
    for word in ["PKB-60", "0483:5017", "experimental read"] {
        assert!(out.contains(word));
    }
}

#[test]
fn write_commands_are_unavailable() {
    for cmd in ["write", "flash", "erase"] {
        let status = Command::new(env!("CARGO_BIN_EXE_pkbtool"))
            .arg(cmd)
            .output()
            .unwrap()
            .status;
        assert!(!status.success());
    }
}
