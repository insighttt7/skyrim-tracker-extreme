use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;

use serde::{Deserialize, Serialize};
use serde_json::Value;
use ste_core::engine::{Catalog, Snapshot};
use tauri::{Emitter, Manager, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

use crate::{
    logging::log_error,
    resources::tables,
    state::{exclusive, AppState, LoadedSave},
};

#[derive(Deserialize)]
#[serde(tag = "mode", rename_all = "lowercase", deny_unknown_fields)]
pub(crate) enum LoadRequest {
    Choose,
    Reload { session: u32, off: Vec<String> },
}

#[derive(Clone, Copy, Serialize)]
#[serde(rename_all = "snake_case")]
enum Kind {
    Read,
    NotSave,
    Corrupt,
    Category,
    Table,
    Stale,
    Unknown,
}

#[derive(Serialize)]
#[serde(tag = "status", rename_all = "lowercase")]
enum Outcome {
    Ready { session: u32, json: String },
    Error { kind: Kind, stage: usize },
    Cancelled,
    Busy,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct LoadReply {
    operation: u32,
    name: String,
    settings_saved: bool,
    #[serde(flatten)]
    outcome: Outcome,
}

#[derive(Clone, Serialize)]
#[serde(tag = "type", rename_all = "lowercase")]
enum Progress<'a> {
    Start { operation: u32, name: &'a str },
    Stage { operation: u32, stage: usize },
}

fn notify(window: &WebviewWindow, event: Progress<'_>) {
    if let Err(e) = window.emit("ste-load", event) {
        log_error(
            &window.state::<AppState>().error_log,
            "load progress event failed",
            &e.to_string(),
        );
    }
}

impl LoadReply {
    fn new(operation: u32, outcome: Outcome) -> Self {
        Self {
            operation,
            name: String::new(),
            settings_saved: true,
            outcome,
        }
    }
}

#[tauri::command]
pub(crate) async fn load_save(
    window: WebviewWindow,
    operation: u32,
    request: LoadRequest,
) -> LoadReply {
    let failed = move || {
        LoadReply::new(
            operation,
            Outcome::Error {
                kind: Kind::Unknown,
                stage: 0,
            },
        )
    };
    tauri::async_runtime::spawn_blocking(move || {
        let state = window.state::<AppState>();
        exclusive(
            &state,
            LoadReply::new(operation, Outcome::Busy),
            failed,
            || {
                // an unacknowledged reply must never become the next comparison baseline
                state.pending_save.lock().unwrap().take();
                let mut reply = LoadReply::new(operation, Outcome::Cancelled);
                let (path, off) = match request {
                    LoadRequest::Choose => {
                        let Some(path) = pick_file(&window) else {
                            return reply;
                        };
                        if let Some(parent) = path.parent() {
                            state.settings.lock().unwrap().insert(
                                "saves_folder".into(),
                                Value::from(parent.to_string_lossy().into_owned()),
                            );
                            reply.settings_saved = state.save();
                        }
                        (path, None)
                    }
                    LoadRequest::Reload { session, off } => {
                        let current = state.last_save.lock().unwrap();
                        let Some(save) = current.as_ref().filter(|s| s.session == session) else {
                            return LoadReply::new(
                                operation,
                                Outcome::Error {
                                    kind: Kind::Stale,
                                    stage: 0,
                                },
                            );
                        };
                        (save.path.clone(), Some(off))
                    }
                };
                reply.name = path
                    .file_name()
                    .unwrap_or_default()
                    .to_string_lossy()
                    .into_owned();
                notify(
                    &window,
                    Progress::Start {
                        operation,
                        name: &reply.name,
                    },
                );
                reply.outcome = match parse_file(&window, &path, off, operation) {
                    Ok((loaded, json)) => {
                        let session = loaded.session;
                        *state.pending_save.lock().unwrap() = Some((operation, loaded));
                        Outcome::Ready { session, json }
                    }
                    Err((kind, stage)) => Outcome::Error { kind, stage },
                };
                reply
            },
        )
    })
    .await
    .unwrap_or_else(|_| failed())
}

#[tauri::command]
pub(crate) fn finish_save(
    state: tauri::State<'_, AppState>,
    operation: u32,
    session: u32,
    accept: bool,
) -> bool {
    let mut pending = state.pending_save.lock().unwrap();
    if !matches!(pending.as_ref(),Some((id,save)) if *id==operation && save.session==session) {
        return false;
    }
    let (_, save) = pending.take().unwrap();
    if accept {
        *state.last_save.lock().unwrap() = Some(Arc::new(save));
    }
    true
}

fn default_saves_dir(window: &WebviewWindow) -> Option<PathBuf> {
    let docs = window.path().document_dir().ok()?;
    for game in ["Skyrim Special Edition", "Skyrim Special Edition GOG"] {
        let p = docs.join("My Games").join(game).join("Saves");
        if p.is_dir() {
            return Some(p);
        }
    }
    [docs.join("My Games"), docs]
        .into_iter()
        .find(|p| p.is_dir())
}

fn pick_file(window: &WebviewWindow) -> Option<PathBuf> {
    let state = window.state::<AppState>();
    let folder = state
        .get_str("saves_folder")
        .map(PathBuf::from)
        .filter(|p| p.is_dir())
        .or_else(|| default_saves_dir(window));
    let mut dialog = window
        .dialog()
        .file()
        .set_parent(window)
        .add_filter("Skyrim save (*.ess)", &["ess"])
        .add_filter("All files (*.*)", &["*"]);
    if let Some(f) = folder {
        dialog = dialog.set_directory(f);
    }
    let picked = dialog.blocking_pick_file()?;
    let path = picked.as_path()?.to_path_buf();
    Some(std::path::absolute(&path).unwrap_or(path))
}

fn parse_file(
    window: &WebviewWindow,
    path: &Path,
    off: Option<Vec<String>>,
    operation: u32,
) -> Result<(LoadedSave, String), (Kind, usize)> {
    use std::io::Read;
    let state = window.state::<AppState>();
    let name = path.file_name().unwrap_or_default().to_string_lossy();
    let quiet = off.is_some();
    let read_error = |e: std::io::Error| {
        log_error(
            &state.error_log,
            &format!("reading {} failed", path.display()),
            &e.to_string(),
        );
        (Kind::Read, 0usize)
    };
    let mut file = std::fs::File::open(path).map_err(read_error)?;
    let mut magic = [0; 13];
    match file.read_exact(&mut magic) {
        Ok(()) if &magic == b"TESV_SAVEGAME" => {}
        Err(e) if e.kind() != std::io::ErrorKind::UnexpectedEof => return Err(read_error(e)),
        _ => return Err((Kind::NotSave, 0)),
    }
    let mut raw = magic.to_vec();
    file.read_to_end(&mut raw).map_err(read_error)?;
    let stage = Arc::new(AtomicUsize::new(0));
    let st = stage.clone();
    let mut progress = |i: usize| {
        st.store(i, Ordering::SeqCst);
        notify(
            window,
            Progress::Stage {
                operation,
                stage: i,
            },
        );
    };
    let tables = tables();
    let off = off
        .unwrap_or_else(|| {
            state
                .settings
                .lock()
                .unwrap()
                .get("addons_off")
                .and_then(Value::as_array)
                .map(|a| {
                    a.iter()
                        .filter_map(Value::as_str)
                        .map(str::to_string)
                        .collect()
                })
                .unwrap_or_default()
        })
        .into_iter()
        .collect();
    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        let facts = ste_core::extract_facts(
            &raw,
            &name,
            &tables,
            &state.addons,
            &off,
            &mut progress,
            &mut |message| {
                log_error(
                    &state.error_log,
                    &format!("warning while reading {name}"),
                    message,
                );
            },
        )?;
        let catalog = window.state::<Arc<Catalog>>();
        let snapshot = Snapshot::new(Arc::clone(catalog.inner()), facts).map_err(|message| {
            ste_core::ParseError {
                stage: 13,
                message,
                table_error: true,
            }
        })?;
        static NEXT_SESSION: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(1);
        let session = NEXT_SESSION.fetch_add(1, Ordering::Relaxed);
        let facts = snapshot.facts();
        let marks = crate::progress::saved_marks(&state, &facts.header.name);
        let (report, baseline) = {
            let current = state.last_save.lock().unwrap().clone();
            crate::progress::load_report(
                &snapshot,
                &marks,
                session,
                current.as_ref().map(|s| &s.baseline),
                quiet,
            )
        };
        // keep the cli contract intact while the page still consumes raw save details
        let mut json = facts.to_tracker_json()?;
        json.pop();
        json.push_str(",\"engine\":");
        json.push_str(&report.to_string());
        json.push('}');
        let loaded = LoadedSave {
            path: path.to_owned(),
            snapshot,
            session,
            baseline,
        };
        Ok::<_, ste_core::ParseError>((loaded, json))
    }));
    match result {
        Ok(Ok(value)) => Ok(value),
        Ok(Err(e)) => {
            let place = format!(
                "parsing {} failed at stage {} ({})",
                path.display(),
                e.stage,
                ste_core::STAGE_NAMES[e.stage.min(13)]
            );
            log_error(&state.error_log, &place, &e.message);
            let kind = match e.stage {
                _ if e.table_error => Kind::Table,
                0..=3 => Kind::Corrupt,
                4..=12 => Kind::Category,
                _ => Kind::Unknown,
            };
            Err((kind, e.stage))
        }
        Err(panic) => {
            let i = stage.load(Ordering::SeqCst);
            let msg = panic
                .downcast_ref::<String>()
                .cloned()
                .or_else(|| panic.downcast_ref::<&str>().map(|s| s.to_string()))
                .unwrap_or_default();
            let place = format!(
                "parsing {} failed at stage {i} ({})",
                path.display(),
                ste_core::STAGE_NAMES[i.min(13)]
            );
            log_error(&state.error_log, &place, &format!("panic: {msg}"));
            Err((Kind::Unknown, i))
        }
    }
}
