// Skyrim Tracker Extreme - the desktop app.
// Shows the tracker page, opens a save picked by the user and passes the result to the page.
// Portable: the page and tables are inside the exe, settings go to data\ next to it.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};

use serde_json::{Map, Value};
use tauri::{Manager, RunEvent, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};
use tauri_plugin_dialog::DialogExt;

const APP_NAME: &str = "Skyrim Tracker Extreme";
const APP_VERSION: &str = env!("CARGO_PKG_VERSION");
const SETTINGS_VERSION: i64 = 2;
const DEFAULT_SIZE: (f64, f64) = (1280.0, 860.0); // window size when not maximized
const MIN_SIZE: (f64, f64) = (480.0, 600.0);
const SHIM_JS: &str = include_str!(concat!(env!("OUT_DIR"), "/shim.js")); // comments removed by build.rs

/// window background while the webview is painting
fn theme_background(theme: Option<&str>) -> &'static str {
    match theme {
        Some("dark") => "#141a20",
        _ => "#d3bfa3",
    }
}

/// the tracker tables, built into the exe
const TABLES: [(&str, &[u8]); 13] = [
    ("rules.csv", include_bytes!("../../tables/rules.csv")),
    ("locations_tracker.csv", include_bytes!("../../tables/locations_tracker.csv")),
    ("map_markers.csv", include_bytes!("../../tables/map_markers.csv")),
    ("quests_tracker.csv", include_bytes!("../../tables/quests_tracker.csv")),
    ("spells_tracker.csv", include_bytes!("../../tables/spells_tracker.csv")),
    ("shouts_tracker.csv", include_bytes!("../../tables/shouts_tracker.csv")),
    ("enchanting_tracker.csv", include_bytes!("../../tables/enchanting_tracker.csv")),
    ("ingredients_tracker.csv", include_bytes!("../../tables/ingredients_tracker.csv")),
    ("perks_tracker.csv", include_bytes!("../../tables/perks_tracker.csv")),
    ("collectibles_tracker.csv", include_bytes!("../../tables/collectibles_tracker.csv")),
    ("collectibles_houses.csv", include_bytes!("../../tables/collectibles_houses.csv")),
    ("books_tracker.csv", include_bytes!("../../tables/books_tracker.csv")),
    ("stats_forms.csv", include_bytes!("../../tables/stats_forms.csv")),
];

fn tables() -> ste_core::Tables {
    TABLES.iter().map(|(n, b)| (n.to_string(), b.to_vec())).collect()
}

/// the add-ons in addons\ next to the exe; problems go to error.log
fn load_addons(log: &Path) -> Vec<ste_core::addons::Addon> {
    let dir = app_dir().join("addons");
    let _ = std::fs::create_dir_all(&dir);
    let addons = ste_core::addons::read_addons(&dir, APP_VERSION, &tables());
    for a in &addons {
        if !a.problems.is_empty() {
            log_error(log, &format!("addons\\{} not loaded", a.folder), &a.problems.join("\n"));
        }
    }
    addons
}

/// what the page shows in Settings - Add-ons
fn addons_json(addons: &[ste_core::addons::Addon]) -> Value {
    Value::Array(
        addons
            .iter()
            .map(|a| {
                let mut m = Map::new();
                m.insert("id".into(), Value::from(if a.id.is_empty() { a.folder.clone() } else { a.id.clone() }));
                m.insert("name".into(), Value::from(a.name.clone()));
                m.insert("version".into(), Value::from(a.version.clone()));
                m.insert("author".into(), Value::from(a.author.clone()));
                m.insert("tag".into(), Value::from(a.tag.clone()));
                m.insert("plugin".into(), Value::from(a.plugin.clone()));
                m.insert("requires".into(), Value::from(a.requires.clone()));
                if let Some(e) = &a.error {
                    m.insert("error".into(), Value::from(e.clone()));
                }
                Value::Object(m)
            })
            .collect(),
    )
}

// folders and error log

fn app_dir() -> PathBuf {
    std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(Path::to_path_buf))
        .unwrap_or_else(|| PathBuf::from("."))
}

/// data\ next to the exe, or %LOCALAPPDATA% if that folder is not writable
fn data_dir() -> PathBuf {
    let mut candidates = vec![app_dir().join("data")];
    if let Some(local) = std::env::var_os("LOCALAPPDATA") {
        candidates.push(PathBuf::from(local).join(APP_NAME));
    }
    candidates.push(std::env::temp_dir().join(APP_NAME));
    for dir in candidates {
        if std::fs::create_dir_all(&dir).is_ok() {
            let probe = dir.join(".write_test");
            if std::fs::write(&probe, b"ok").is_ok() {
                let _ = std::fs::remove_file(&probe);
                return dir;
            }
        }
    }
    std::env::temp_dir()
}

/// local time for the log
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

/// adds an entry to data\error.log
fn log_error(log: &Path, place: &str, details: &str) {
    use std::io::Write;
    if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(log) {
        let _ = write!(f, "[{}] {APP_NAME} {APP_VERSION} - {place}\n{details}\n\n", timestamp());
    }
}

// languages (lang\*.json next to the exe)

const LANG_FORMAT: &str = "ste-lang/1";
const LANG_SECTIONS: [&str; 9] =
    ["quests", "locations", "spells", "shouts", "enchanting", "ingredients", "perks", "books", "collectibles"];

/// one language file: code, name, row names (section -> key -> text)
fn read_lang(path: &Path) -> Result<Value, String> {
    let text = std::fs::read_to_string(path).map_err(|e| e.to_string())?;
    let v: Value = serde_json::from_str(text.trim_start_matches('\u{feff}')).map_err(|e| e.to_string())?;
    if v.get("format").and_then(Value::as_str) != Some(LANG_FORMAT) {
        return Err(format!("\"format\" is not \"{LANG_FORMAT}\""));
    }
    let code = v.get("code").and_then(Value::as_str).unwrap_or("");
    if code.len() != 2 || !code.bytes().all(|b| b.is_ascii_uppercase()) {
        return Err("\"code\" must be two capital Latin letters".into());
    }
    if code == "EN" {
        return Err("English is built in".into());
    }
    let name = v.get("name").and_then(Value::as_str).map(str::trim).unwrap_or("");
    if name.is_empty() {
        return Err("\"name\" is missing".into());
    }
    let src = v.get("rows").and_then(Value::as_object).ok_or("\"rows\" is missing")?;
    // only the known sections and text values; anything else is left out
    let mut rows = Map::new();
    for sec in LANG_SECTIONS {
        let mut out = Map::new();
        if let Some(m) = src.get(sec).and_then(Value::as_object) {
            for (k, t) in m {
                if let Some(t) = t.as_str().map(str::trim).filter(|t| !t.is_empty()) {
                    out.insert(k.clone(), Value::from(t));
                }
            }
        }
        rows.insert(sec.into(), Value::Object(out));
    }
    let mut lang = Map::new();
    lang.insert("code".into(), Value::from(code));
    lang.insert("name".into(), Value::from(name));
    lang.insert("rows".into(), Value::Object(rows));
    Ok(Value::Object(lang))
}

/// every language in lang\ (made if missing); bad files are skipped and logged
fn load_langs(log: &Path) -> Vec<Value> {
    let dir = app_dir().join("lang");
    let _ = std::fs::create_dir_all(&dir);
    let mut files: Vec<PathBuf> = match std::fs::read_dir(&dir) {
        Ok(rd) => rd
            .filter_map(|e| e.ok().map(|e| e.path()))
            .filter(|p| p.is_file() && p.extension().is_some_and(|x| x.eq_ignore_ascii_case("json")))
            .collect(),
        Err(_) => return Vec::new(),
    };
    files.sort();
    let mut langs: Vec<Value> = Vec::new();
    for f in files {
        let shown = format!("lang\\{}", f.file_name().map(|n| n.to_string_lossy()).unwrap_or_default());
        match read_lang(&f) {
            Ok(l) => {
                let code = l["code"].as_str().unwrap_or("").to_string();
                if langs.iter().any(|x| x["code"] == code.as_str()) {
                    log_error(log, &format!("{shown} skipped"), &format!("another file already has the code {code}"));
                } else {
                    langs.push(l);
                }
            }
            Err(e) => log_error(log, &format!("{shown} skipped"), &e),
        }
    }
    langs
}

// settings (data\settings.json)

struct AppState {
    settings: Mutex<Map<String, Value>>,
    addons: Vec<ste_core::addons::Addon>,
    /// the save shown now: read again when an add-on is switched on or off
    last_save: Mutex<Option<PathBuf>>,
    settings_path: PathBuf,
    error_log: PathBuf,
    busy: AtomicBool,
    shown: AtomicBool,
}

impl AppState {
    fn load(data: &Path) -> AppState {
        let settings_path = data.join("settings.json");
        let error_log = data.join("error.log");
        let mut settings = Map::new();
        match std::fs::read_to_string(&settings_path) {
            Ok(text) => match serde_json::from_str::<Value>(&text) {
                Ok(Value::Object(m)) => settings = m,
                _ => log_error(&error_log, "settings.json could not be read, defaults are used", ""),
            },
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => {}
            Err(e) => log_error(&error_log, "settings.json could not be read, defaults are used", &e.to_string()),
        }
        // old theme names from 1.0.0
        let old = match settings.get("theme").and_then(Value::as_str) {
            Some("daedric") => Some("dark"),
            Some("parchment") => Some("light"),
            _ => None,
        };
        if let Some(t) = old {
            settings.insert("theme".into(), Value::from(t));
        }
        settings.entry("fast_loading").or_insert(Value::Bool(false));
        // mark ticks from 1.0.0 no longer match the rows
        if settings.get("version").and_then(Value::as_i64).unwrap_or(1) < 2 {
            settings.remove("marks");
        }
        let addons = load_addons(&error_log);
        AppState {
            settings: Mutex::new(settings),
            addons,
            last_save: Mutex::new(None),
            settings_path,
            error_log,
            busy: AtomicBool::new(false),
            shown: AtomicBool::new(false),
        }
    }

    fn save(&self) -> bool {
        let mut s = self.settings.lock().unwrap();
        s.insert("version".into(), Value::from(SETTINGS_VERSION));
        // serialize writes under the same lock as the snapshot
        let tmp = self.settings_path.with_extension(format!("json.{}.tmp", std::process::id()));
        let ok = serde_json::to_vec_pretty(&*s).map_err(std::io::Error::other)
            .and_then(|bytes| std::fs::write(&tmp, bytes))
            .and_then(|_| std::fs::rename(&tmp, &self.settings_path));
        if let Err(e) = ok {
            log_error(&self.error_log, "settings.json could not be written", &e.to_string());
            return false;
        }
        true
    }

    fn get_str(&self, key: &str) -> Option<String> {
        self.settings.lock().unwrap().get(key).and_then(Value::as_str).map(str::to_string)
    }
}

// commands called from the page (shim.js)

/// settings the page reads and writes
const PAGE_KEYS: [&str; 9] = ["theme", "tab", "dense", "marks", "lang", "filters", "eid", "addons_off", "fast_loading"];

#[tauri::command]
fn log_rule_errors(state: tauri::State<'_, AppState>, messages: Vec<String>) {
    for message in messages.into_iter().take(100) {
        log_error(&state.error_log, "table rules", &message);
    }
}

#[tauri::command]
fn set_setting(webview: tauri::Webview, state: tauri::State<'_, AppState>, key: String, value: Value) -> bool {
    if !PAGE_KEYS.contains(&key.as_str()) {
        return false;
    }
    // update the resize background without forcing a native window repaint during the fade
    if key == "theme" {
        let (r, g, b) = hex_color(theme_background(value.as_str()));
        let _ = webview.set_background_color(Some(tauri::utils::config::Color(r, g, b, 255)));
    }
    {
        let mut s = state.settings.lock().unwrap();
        if value.is_null() {
            s.remove(&key);
        } else {
            s.insert(key, value);
        }
    }
    state.save()
}

#[tauri::command]
fn toggle_fullscreen(window: WebviewWindow, state: tauri::State<'_, AppState>) -> bool {
    let on = window.is_fullscreen().unwrap_or(false);
    // windows can expose the native background before the resized webview paints
    let theme = state.get_str("theme");
    let (r, g, b) = hex_color(theme_background(theme.as_deref()));
    if let Err(e) = window.set_background_color(Some(tauri::utils::config::Color(r, g, b, 255))) {
        log_error(&state.error_log, "updating fullscreen background", &e.to_string());
    }
    window.set_fullscreen(!on).is_ok()
}

/// Ctrl +/-/0 from the page: the browser's own keys are off
#[tauri::command]
fn set_zoom(window: WebviewWindow, zoom: f64) -> bool {
    zoom.is_finite() && (0.25..=5.0).contains(&zoom) && window.set_zoom(zoom).is_ok()
}

/// remembers the page zoom (ratio = zoom x display scale)
#[tauri::command]
fn zoom_changed(window: WebviewWindow, state: tauri::State<'_, AppState>, ratio: f64) -> bool {
    let scale = window.scale_factor().unwrap_or(1.0);
    if !(ratio.is_finite() && ratio > 0.0 && scale > 0.0) {
        return false;
    }
    let zoom = (ratio / scale * 100.0).round() / 100.0;
    {
        let mut s = state.settings.lock().unwrap();
        if (zoom - 1.0).abs() < 0.005 {
            s.remove("zoom");
        } else {
            s.insert("zoom".into(), Value::from(zoom));
        }
    }
    state.save()
}

/// the page calls this when it has painted; the window then appears at once
#[tauri::command]
fn page_ready(window: WebviewWindow) -> bool {
    show_window(&window);
    true
}

fn show_window(window: &WebviewWindow) {
    if window.state::<AppState>().shown.swap(true, Ordering::SeqCst) {
        return;
    }
    if let Ok(h) = window.hwnd() {
        let hwnd = h.0;
        cloak::set(hwnd, false);
        // the page's cursor shows only after the mouse moves, so move it a little
        let addr = hwnd as usize;
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_millis(60));
            cloak::nudge_cursor(addr as *mut core::ffi::c_void);
        });
    }
    let _ = window.set_focus();
}

#[cfg(windows)]
mod cloak {
    use core::ffi::c_void;
    #[link(name = "dwmapi")]
    extern "system" {
        fn DwmSetWindowAttribute(hwnd: *mut c_void, attribute: u32, value: *const c_void, size: u32) -> i32;
    }
    const DWMWA_CLOAK: u32 = 13;

    #[repr(C)]
    struct Point {
        x: i32,
        y: i32,
    }
    #[repr(C)]
    struct Rect {
        left: i32,
        top: i32,
        right: i32,
        bottom: i32,
    }
    #[link(name = "user32")]
    extern "system" {
        fn GetCursorPos(p: *mut Point) -> i32;
        fn SetCursorPos(x: i32, y: i32) -> i32;
        fn GetWindowRect(hwnd: *mut c_void, r: *mut Rect) -> i32;
    }

    /// moves the pointer 1 px and back if it is over the window
    pub fn nudge_cursor(hwnd: *mut c_void) {
        unsafe {
            let mut p = Point { x: 0, y: 0 };
            let mut r = Rect { left: 0, top: 0, right: 0, bottom: 0 };
            if GetCursorPos(&mut p) == 0 || GetWindowRect(hwnd, &mut r) == 0 {
                return;
            }
            if p.x < r.left || p.x >= r.right || p.y < r.top || p.y >= r.bottom {
                return;
            }
            SetCursorPos(p.x + 1, p.y);
            std::thread::sleep(std::time::Duration::from_millis(20));
            SetCursorPos(p.x, p.y);
        }
    }

    pub fn set(hwnd: *mut c_void, cloaked: bool) {
        let v: i32 = cloaked as i32;
        unsafe {
            DwmSetWindowAttribute(hwnd, DWMWA_CLOAK, &v as *const i32 as *const c_void, 4);
        }
    }
}

#[tauri::command]
fn choose_save(window: WebviewWindow) -> bool {
    // the dialog waits for the user, so it runs on its own thread
    std::thread::spawn(move || {
        let state = window.state::<AppState>();
        if state.busy.swap(true, Ordering::SeqCst) {
            return;
        }
        let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| pick_and_load(&window)));
        if result.is_err() {
            js(&window, "TrackerLoader.fail('unknown', 0)");
        }
        state.busy.store(false, Ordering::SeqCst);
    });
    true
}

#[tauri::command]
async fn reload_save(window: WebviewWindow, off: Vec<String>) -> Result<String, (String, usize)> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = window.state::<AppState>();
        if state.busy.swap(true, Ordering::SeqCst) {
            return Err(("busy".into(), 0));
        }
        let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            let path = state.last_save.lock().unwrap().clone().ok_or(("busy".to_string(), 0usize))?;
            parse_file(&window, &path, Some(off))
        }));
        state.busy.store(false, Ordering::SeqCst);
        result.unwrap_or_else(|_| Err(("unknown".into(), 0)))
    }).await.map_err(|_| ("unknown".to_string(), 0usize))?
}

fn js(window: &WebviewWindow, code: &str) {
    if let Err(e) = window.eval(code) {
        let state = window.state::<AppState>();
        log_error(&state.error_log, "evaluating script failed", &format!("{e}\n{}", code.chars().take(80).collect::<String>()));
    }
}

fn default_saves_dir(window: &WebviewWindow) -> Option<PathBuf> {
    let docs = window.path().document_dir().ok()?;
    for game in ["Skyrim Special Edition", "Skyrim Special Edition GOG"] {
        let p = docs.join("My Games").join(game).join("Saves");
        if p.is_dir() {
            return Some(p);
        }
    }
    [docs.join("My Games"), docs].into_iter().find(|p| p.is_dir())
}

fn pick_and_load(window: &WebviewWindow) {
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
    let Some(picked) = dialog.blocking_pick_file() else { return };
    let Some(path) = picked.as_path().map(Path::to_path_buf) else { return };
    let path = std::path::absolute(&path).unwrap_or(path);
    if let Some(parent) = path.parent() {
        state.settings.lock().unwrap().insert("saves_folder".into(), Value::from(parent.to_string_lossy().into_owned()));
        if !state.save() {
            js(window, "SteApp.settingsSaved(false)");
        }
    }
    let name = path.file_name().unwrap_or_default().to_string_lossy();
    js(window, &format!("TrackerLoader.start({})", Value::from(name.as_ref())));
    match parse_file(window, &path, None) {
        Ok(json) => {
            *state.last_save.lock().unwrap() = Some(path);
            js(window, &format!("TrackerData.load({json});TrackerLoader.done();"));
        }
        Err((kind, stage)) => js(window, &format!("TrackerLoader.fail('{kind}', {stage})")),
    }
}

// Settings - Tools

/// "Open data folder": settings.json and error.log in Explorer
#[tauri::command]
fn open_data_folder(state: tauri::State<'_, AppState>) -> bool {
    let Some(dir) = state.settings_path.parent() else { return false };
    #[cfg(windows)]
    {
        if let Err(e) = std::process::Command::new("explorer").arg(dir).spawn() {
            log_error(&state.error_log, "data folder could not be opened", &e.to_string());
            return false;
        }
    }
    #[cfg(not(windows))]
    let _ = dir;
    true
}

/// Opens the fixed project page in the user's default external browser.
#[tauri::command]
fn open_nexus_page(state: tauri::State<'_, AppState>) -> bool {
    #[cfg(windows)]
    {
        if let Err(e) = std::process::Command::new("explorer.exe")
            .arg("https://www.nexusmods.com/skyrimspecialedition/mods/193801")
            .spawn()
        {
            log_error(&state.error_log, "Nexus page could not be opened", &e.to_string());
            return false;
        }
        true
    }
    #[cfg(not(windows))]
    {
        let _ = state;
        false
    }
}

/// "Export not done": the page's CSV, saved where the user picks; the page hears the result
/// through SteApp.exported(true / false)
#[tauri::command]
fn export_csv(window: WebviewWindow, name: String, text: String) -> bool {
    // the dialog waits for the user, so it runs on its own thread
    std::thread::spawn(move || {
        let state = window.state::<AppState>();
        if state.busy.swap(true, Ordering::SeqCst) {
            js(&window, "SteApp.exported(false)");
            return;
        }
        let mut dialog = window
            .dialog()
            .file()
            .set_parent(&window)
            .set_file_name(&name)
            .add_filter("CSV file (*.csv)", &["csv"]);
        if let Ok(docs) = window.path().document_dir() {
            dialog = dialog.set_directory(docs);
        }
        let path = dialog.blocking_save_file().and_then(|p| p.as_path().map(Path::to_path_buf));
        let ok = match path {
            Some(p) => match std::fs::write(&p, text.as_bytes()) {
                Ok(()) => true,
                Err(e) => {
                    log_error(&state.error_log, "CSV could not be written", &format!("{}\n{e}", p.display()));
                    false
                }
            },
            None => false,
        };
        state.busy.store(false, Ordering::SeqCst);
        js(&window, &format!("SteApp.exported({ok})"));
    });
    true
}

fn parse_file(window: &WebviewWindow, path: &Path, off: Option<Vec<String>>) -> Result<String, (String, usize)> {
    use std::io::Read;
    let state = window.state::<AppState>();
    let name = path.file_name().unwrap_or_default().to_string_lossy();
    let quiet = off.is_some();
    let read_error = |e: std::io::Error| {
        log_error(&state.error_log, &format!("reading {} failed", path.display()), &e.to_string());
        ("read".to_string(), 0usize)
    };
    let mut file = std::fs::File::open(path).map_err(read_error)?;
    let mut magic = [0; 13];
    match file.read_exact(&mut magic) {
        Ok(()) if &magic == b"TESV_SAVEGAME" => {}
        Err(e) if e.kind() != std::io::ErrorKind::UnexpectedEof => return Err(read_error(e)),
        _ => return Err(("not_save".into(), 0)),
    }
    let mut raw = magic.to_vec();
    file.read_to_end(&mut raw).map_err(read_error)?;
    let stage = Arc::new(AtomicUsize::new(0));
    let st = stage.clone();
    let mut progress = |i: usize| {
        st.store(i, Ordering::SeqCst);
        if !quiet {
            js(window, &format!("TrackerLoader.stage({i})"));
        }
    };
    let tables = tables();
    let off = off.unwrap_or_else(|| {
        state.settings.lock().unwrap().get("addons_off").and_then(Value::as_array)
            .map(|a| a.iter().filter_map(Value::as_str).map(str::to_string).collect())
            .unwrap_or_default()
    }).into_iter().collect();
    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        ste_core::parse_save_with_addons(&raw, &name, &tables, &state.addons, &off, &mut progress)
    }));
    match result {
        Ok(Ok(json)) => Ok(json),
        Ok(Err(e)) => {
            let place = format!(
                "parsing {} failed at stage {} ({})",
                path.display(),
                e.stage,
                ste_core::STAGE_NAMES[e.stage.min(13)]
            );
            log_error(&state.error_log, &place, &e.message);
            let kind = match e.stage {
                _ if e.table_error => "table",
                0..=3 => "corrupt",
                4..=12 => "category",
                _ => "unknown",
            };
            Err((kind.into(), e.stage))
        }
        Err(panic) => {
            let i = stage.load(Ordering::SeqCst);
            let msg = panic
                .downcast_ref::<String>()
                .cloned()
                .or_else(|| panic.downcast_ref::<&str>().map(|s| s.to_string()))
                .unwrap_or_default();
            let place = format!("parsing {} failed at stage {i} ({})", path.display(), ste_core::STAGE_NAMES[i.min(13)]);
            log_error(&state.error_log, &place, &format!("panic: {msg}"));
            Err(("unknown".into(), i))
        }
    }
}

// window

fn hex_color(c: &str) -> (u8, u8, u8) {
    let v = u32::from_str_radix(c.trim_start_matches('#'), 16).unwrap_or(0);
    ((v >> 16) as u8, (v >> 8) as u8, v as u8)
}

/// browser data: one folder in %TEMP%, reused by every run
fn webview_data_dir() -> PathBuf {
    let base = std::env::temp_dir();
    // old per-run folders
    if let Ok(entries) = std::fs::read_dir(&base) {
        for e in entries.flatten() {
            if e.file_name().to_string_lossy().starts_with("SkyrimTrackerExtreme_") {
                let _ = std::fs::remove_dir_all(e.path());
            }
        }
    }
    base.join("SkyrimTrackerExtreme")
}

fn main() {
    let data = data_dir();
    let state = AppState::load(&data);
    {
        let log = state.error_log.clone();
        std::panic::set_hook(Box::new(move |info| log_error(&log, "unhandled error", &info.to_string())));
    }

    let theme = state.get_str("theme");
    let background = theme_background(theme.as_deref());
    // no grey flash before the page appears
    std::env::set_var("WEBVIEW2_DEFAULT_BACKGROUND_COLOR", format!("FF{}", background.trim_start_matches('#').to_uppercase()));
    let webdata_setup = webview_data_dir();

    let app = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(state)
        .invoke_handler(tauri::generate_handler![
            set_setting, choose_save, zoom_changed, set_zoom, page_ready, toggle_fullscreen, open_data_folder, open_nexus_page, export_csv,
            reload_save, log_rule_errors
        ])
        .setup(move |app| {
            let state = app.state::<AppState>();
            let (settings_js, size, zoom) = {
                let s = state.settings.lock().unwrap();
                let mut page = Map::new();
                for k in PAGE_KEYS {
                    if let Some(v) = s.get(k) {
                        page.insert(k.to_string(), v.clone());
                    }
                }
                let w = s.get("window").and_then(|w| w.get("width")).and_then(Value::as_f64).unwrap_or(DEFAULT_SIZE.0);
                let h = s.get("window").and_then(|w| w.get("height")).and_then(Value::as_f64).unwrap_or(DEFAULT_SIZE.1);
                let zoom = s.get("zoom").and_then(Value::as_f64).filter(|z| (0.25..=5.0).contains(z));
                (Value::Object(page).to_string(), (w.max(MIN_SIZE.0), h.max(MIN_SIZE.1)), zoom)
            };
            // the page builds its rows from the same tables, with the rows of every loaded add-on
            let mut page_tables = Map::new();
            for (name, bytes) in ste_core::merge::page_tables(&tables(), &state.addons) {
                if name.ends_with("_tracker.csv") || name == "rules.csv" {
                    page_tables.insert(name, Value::from(String::from_utf8_lossy(&bytes).into_owned()));
                }
            }
            let addons = addons_json(&state.addons);
            let langs = load_langs(&state.error_log);
            let scale = app.primary_monitor().ok().flatten().map(|m| m.scale_factor()).unwrap_or(1.0);
            let init = format!(
                "window.__STE_SETTINGS__={settings_js};window.__STE_TABLES__={};window.__STE_LANGS__={};\
                 window.__STE_ADDONS__={addons};\
                 window.__STE_SCALE__={scale};window.__STE_ZOOM__={};window.__STE_VERSION__=\"{APP_VERSION}\";\n{SHIM_JS}",
                Value::Object(page_tables),
                Value::Array(langs),
                zoom.unwrap_or(1.0)
            );
            let (r, g, b) = hex_color(background);
            let window = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title(format!("{APP_NAME} v{APP_VERSION}"))
                .inner_size(size.0, size.1)
                .min_inner_size(MIN_SIZE.0, MIN_SIZE.1)
                .center()
                .maximized(true)
                .visible(false)
                .background_color(tauri::utils::config::Color(r, g, b, 255))
                .initialization_script(&init)
                .incognito(true)
                .data_directory(webdata_setup.clone())
                .zoom_hotkeys_enabled(true)
                // Tauri's defaults, plus: keep painting while the window is hidden from view
                .additional_browser_args(
                    "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,CalculateNativeWinOcclusion",
                )
                .build()?;
            // leave shortcuts and pointer gestures to the tracker
            #[cfg(windows)]
            let _ = window.with_webview(|wv| unsafe {
                use webview2_com::Microsoft::Web::WebView2::Win32::{ICoreWebView2Settings3, ICoreWebView2Settings6};
                use windows::core::Interface;
                if let Ok(s) = wv.controller().CoreWebView2().and_then(|c| c.Settings()) {
                    let _ = s.SetAreDefaultContextMenusEnabled(false);
                    let _ = s.SetAreDevToolsEnabled(false);
                    if let Ok(s3) = s.cast::<ICoreWebView2Settings3>() {
                        let _ = s3.SetAreBrowserAcceleratorKeysEnabled(false);
                    }
                    if let Ok(s6) = s.cast::<ICoreWebView2Settings6>() {
                        let _ = s6.SetIsSwipeNavigationEnabled(false);
                    }
                }
            });
            // hidden from view until the page is ready
            if let Ok(h) = window.hwnd() {
                cloak::set(h.0, true);
            }
            let _ = window.show();
            // just in case the page never reports back
            let w_late = window.clone();
            std::thread::spawn(move || {
                std::thread::sleep(std::time::Duration::from_secs(8));
                show_window(&w_late);
            });
            if let Some(z) = zoom {
                let _ = window.set_zoom(z);
            }
            // remember the window size when not maximized
            let w2 = window.clone();
            window.on_window_event(move |event| match event {
                WindowEvent::Resized(size) => {
                    let maximized = w2.is_maximized().unwrap_or(false);
                    let minimized = w2.is_minimized().unwrap_or(false);
                    if !maximized && !minimized && size.width > 0 && size.height > 0 {
                        let scale = w2.scale_factor().unwrap_or(1.0);
                        let logical = size.to_logical::<f64>(scale);
                        let st = w2.state::<AppState>();
                        let mut s = st.settings.lock().unwrap();
                        let mut win = Map::new();
                        win.insert("width".into(), Value::from(logical.width.round() as i64));
                        win.insert("height".into(), Value::from(logical.height.round() as i64));
                        s.insert("window".into(), Value::Object(win));
                    }
                }
                WindowEvent::CloseRequested { .. } => { w2.state::<AppState>().save(); }
                // moved to a screen with another scale
                WindowEvent::ScaleFactorChanged { scale_factor, .. } => {
                    let _ = w2.eval(format!("window.__STE_SCALE__={scale_factor}"));
                }
                _ => {}
            });
            Ok(())
        })
        .build(tauri::generate_context!());

    let app = match app {
        Ok(a) => a,
        Err(e) => {
            let log = data.join("error.log");
            log_error(&log, "start-up failed", &e.to_string());
            message_box(&format!("{APP_NAME} could not start.\nDetails were written to:\n{}", log.display()));
            return;
        }
    };
    app.run(move |handle, event| {
        if let RunEvent::Exit = event {
            handle.state::<AppState>().save();
        }
    });
}

/// a plain Windows message box for start-up failures (no window exists yet)
fn message_box(text: &str) {
    #[cfg(windows)]
    {
        #[link(name = "user32")]
        extern "system" {
            fn MessageBoxW(hwnd: *mut core::ffi::c_void, text: *const u16, caption: *const u16, kind: u32) -> i32;
        }
        let wide = |s: &str| s.encode_utf16().chain(std::iter::once(0)).collect::<Vec<u16>>();
        let (t, c) = (wide(text), wide(APP_NAME));
        unsafe {
            MessageBoxW(std::ptr::null_mut(), t.as_ptr(), c.as_ptr(), 0x10);
        }
    }
    #[cfg(not(windows))]
    eprintln!("{text}");
}
