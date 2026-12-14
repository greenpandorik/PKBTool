use std::{env, fs, path::PathBuf};
fn main() {
    println!("cargo:rerun-if-changed=web");
    let mut html = fs::read_to_string("web/index.html").unwrap();
    for (name, tag) in [
        ("ui.css", "style"),
        ("i18n.js", "script"),
        ("en.js", "script"),
        ("es.js", "script"),
        ("de.js", "script"),
        ("zh.js", "script"),
        ("device.js", "script"),
        ("dat.js", "script"),
        ("editor.js", "script"),
    ] {
        let marker = if tag == "style" {
            format!(r#"<link rel="stylesheet" href="{name}">"#)
        } else {
            format!(r#"<script src="{name}"></script>"#)
        };
        assert!(html.contains(&marker), "Missing {name}");
        let source = fs::read_to_string(format!("web/{name}")).unwrap();
        html = html.replace(&marker, &format!("<{tag}>{source}</{tag}>"));
    }
    let page = PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("gui.html");
    fs::write(page, html).unwrap();
}
