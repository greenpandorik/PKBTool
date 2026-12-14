//! Immutable, local copies of complete device reads. A partial read is
//! diagnostic data and cannot satisfy a pre-write backup requirement.
use crate::{protocol::Dump, Res};
use std::{
    env, fs,
    path::{Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};
fn store(dir: &Path, json: &str) -> Res<PathBuf> {
    let mut builder = fs::DirBuilder::new();
    builder.recursive(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::DirBuilderExt;
        builder.mode(0o700);
    }
    builder.create(dir).map_err(|e| e.to_string())?;
    let t = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_nanos();
    let dest = dir.join(format!("pkb60-{t}-{}.pkb.json", std::process::id()));
    crate::save(&dest, json.as_bytes())?;
    if fs::read(&dest).map_err(|e| e.to_string())? != json.as_bytes() {
        return Err("Backup verification failed".into());
    }
    Ok(dest)
}
pub fn capture(d: &Dump) -> Res<PathBuf> {
    if !matches!(d.shape(), "60x6" | "84x6") {
        return Err("Incomplete snapshot".into());
    }
    let home = if cfg!(windows) {
        "LOCALAPPDATA"
    } else {
        "HOME"
    };
    let base = env::var_os(home)
        .map(PathBuf::from)
        .filter(|p| p.is_absolute())
        .ok_or("Missing user data folder")?;
    let dir = base
        .join(if cfg!(windows) {
            "PKBTool"
        } else {
            ".local/share/pkbtool"
        })
        .join("backups");
    store(&dir, &d.json())
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn snapshots_do_not_overwrite() {
        let dir = env::temp_dir().join(format!(
            "pkbtool-test-{}-{}",
            std::process::id(),
            crate::now()
        ));
        let a = store(&dir, "first").unwrap();
        let b = store(&dir, "second").unwrap();
        assert_ne!(a, b);
        assert_eq!(fs::read(&a).unwrap(), b"first");
        assert_eq!(fs::read(&b).unwrap(), b"second");
        assert!(store(&a, "third").is_err());
        fs::remove_dir_all(dir).unwrap()
    }
}
