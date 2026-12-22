use std::path::{Path, PathBuf};

use crate::APP_NAME;

pub(crate) fn app_dir() -> PathBuf {
    std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(Path::to_path_buf))
        .unwrap_or_else(|| PathBuf::from("."))
}

fn can_write_data(dir: &Path) -> bool {
    use std::io::{ErrorKind, Write};

    let mut options = std::fs::OpenOptions::new();
    options.write(true).create_new(true);
    #[cfg(windows)]
    {
        use std::os::windows::fs::OpenOptionsExt;
        // bind cleanup to the new file handle instead of reopening its path
        const FILE_FLAG_DELETE_ON_CLOSE: u32 = 0x0400_0000;
        options.custom_flags(FILE_FLAG_DELETE_ON_CLOSE).share_mode(0);
    }
    for attempt in 0..8 {
        let path = dir.join(format!(".ste-write-{}-{attempt}.tmp", std::process::id()));
        let mut file = match options.open(&path) {
            Ok(file) => file,
            Err(e) if e.kind() == ErrorKind::AlreadyExists => continue,
            Err(_) => return false,
        };
        let written = file.write_all(b"ok").is_ok();
        drop(file);
        #[cfg(not(windows))]
        let _ = std::fs::remove_file(path);
        return written;
    }
    false
}

#[cfg(test)]
#[test]
fn write_probe_preserves_existing_files() {
    let pid = std::process::id();
    let dir = std::env::temp_dir().join(format!("ste-probe-test-{pid}"));
    std::fs::create_dir(&dir).unwrap();
    let legacy = dir.join(".write_test");
    let collision = dir.join(format!(".ste-write-{pid}-0.tmp"));
    for path in [&legacy, &collision] {
        std::fs::write(path, b"keep").unwrap();
    }
    assert!(can_write_data(&dir));
    for path in [&legacy, &collision] {
        assert_eq!(std::fs::read(path).unwrap(), b"keep");
        std::fs::remove_file(path).unwrap();
    }
    std::fs::remove_dir(&dir).unwrap();
}

/// data\ next to the exe, or %localappdata% if that folder is not writable
pub(crate) fn data_dir() -> PathBuf {
    let mut candidates = vec![app_dir().join("data")];
    if let Some(local) = std::env::var_os("LOCALAPPDATA") {
        candidates.push(PathBuf::from(local).join(APP_NAME));
    }
    candidates.push(std::env::temp_dir().join(APP_NAME));
    for dir in candidates {
        if std::fs::create_dir_all(&dir).is_ok() && can_write_data(&dir) {
            return dir;
        }
    }
    std::env::temp_dir()
}
