use serde_json::Value;
use std::{collections::HashSet, path::Path};

pub(crate) struct Languages(pub Vec<Value>);

use tauri::{Manager, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

use crate::{
    logging::log_error,
    state::{AppState, run_tool},
};

fn write_csv(path: &Path, text: &str, log: &Path) -> &'static str {
    match std::fs::write(path, text.as_bytes()) {
        Ok(()) => "ok",
        Err(e) => {
            log_error(
                log,
                "CSV could not be written",
                &format!("{}\n{e}", path.display()),
            );
            "error"
        }
    }
}

#[tauri::command]
pub(crate) async fn export_csv(
    window: WebviewWindow,
    name: String,
    text: Option<String>,
    session: Option<u32>,
    language: Option<String>,
    marks: Option<HashSet<String>>,
) -> (&'static str, usize) {
    tauri::async_runtime::spawn_blocking(move || {
        let state = window.state::<AppState>();
        let mut count = 0;
        let result = run_tool(&state, || {
            let text = if let Some(session) = session {
                let current = state.last_save.lock().unwrap();
                let Some(save) = current.as_ref().filter(|s| s.session == session) else {
                    return "error";
                };
                let languages = window.state::<Languages>();
                let rows = languages
                    .0
                    .iter()
                    .find(|l| l["code"].as_str() == language.as_deref())
                    .map(|l| &l["rows"]);
                let report = save.snapshot.progress(&marks.unwrap_or_default());
                let (csv, size) = report.not_done_csv(|cat, key| rows?[cat.name()][key].as_str());
                count = size;
                csv
            } else if let Some(text) = text {
                text
            } else {
                return "error";
            };
            let mut dialog = window
                .dialog()
                .file()
                .set_parent(&window)
                .set_file_name(&name)
                .add_filter("CSV file (*.csv)", &["csv"]);
            if let Ok(docs) = window.path().document_dir() {
                dialog = dialog.set_directory(docs);
            }
            let Some(file) = dialog.blocking_save_file() else {
                return "cancel";
            };
            let Some(path) = file.as_path() else {
                return "error";
            };
            write_csv(path, &text, &state.error_log)
        });
        (result, count)
    })
    .await
    .unwrap_or(("error", 0))
}
