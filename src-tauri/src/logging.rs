use std::path::Path;

use crate::{state::AppState, APP_NAME, APP_VERSION};

fn timestamp() -> String {
    #[cfg(windows)]
    {
        #[repr(C)]
        struct SystemTime {
            year: u16,
            month: u16,
            day_of_week: u16,
            day: u16,
            hour: u16,
            minute: u16,
            second: u16,
            ms: u16,
        }
        #[link(name = "kernel32")]
        extern "system" {
            fn GetLocalTime(t: *mut SystemTime);
        }
        let mut t = SystemTime { year: 0, month: 0, day_of_week: 0, day: 0, hour: 0, minute: 0, second: 0, ms: 0 };
        unsafe { GetLocalTime(&mut t) };
        format!("{:04}-{:02}-{:02} {:02}:{:02}:{:02}", t.year, t.month, t.day, t.hour, t.minute, t.second)
    }
    #[cfg(not(windows))]
    {
        String::new()
    }
}

pub(crate) fn log_error(log: &Path, place: &str, details: &str) {
    use std::io::Write;
    if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(log) {
        let _ = write!(f, "[{}] {APP_NAME} {APP_VERSION} - {place}\n{details}\n\n", timestamp());
    }
}

#[tauri::command]
pub(crate) fn log_rule_errors(state: tauri::State<'_, AppState>, messages: Vec<String>) {
    for message in messages.into_iter().take(100) {
        log_error(&state.error_log, "table rules", &message);
    }
}
