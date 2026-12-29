use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

use serde_json::{Map, Value};

use crate::{logging::log_error, resources::load_addons};

const SETTINGS_VERSION: i64 = 2;
pub(crate) const PAGE_KEYS: [&str; 11] = ["theme", "tab", "dense", "marks", "lang", "filters", "eid", "addons_off", "fast_loading", "ui_animations", "skia_graphite"];

pub(crate) struct LoadedSave {
    pub(crate) session: u32,
    pub(crate) baseline: ste_core::engine::Baseline,
    pub(crate) path: PathBuf,
    pub(crate) snapshot: ste_core::engine::Snapshot,
}

pub(crate) struct AppState {
    pub(crate) settings: Mutex<Map<String, Value>>,
    pub(crate) addons: Vec<ste_core::addons::Addon>,
    /// the save shown now: read again when an add-on is switched on or off
    pub(crate) last_save: Mutex<Option<Arc<LoadedSave>>>,
    pub(crate) pending_save: Mutex<Option<(u32, LoadedSave)>>,
    pub(crate) settings_path: PathBuf,
    pub(crate) error_log: PathBuf,
    pub(crate) busy: AtomicBool,
    pub(crate) shown: AtomicBool,
}

fn normalize_render_settings(settings: &mut Map<String, Value>) {
    if !settings.get("theme").is_some_and(|v| valid_setting("theme", v)) {
        settings.insert("theme".into(), Value::from("dragonbone"));
    }
    let legacy = settings.remove("disable_ui_animations");
    let animations = settings.get("ui_animations").and_then(Value::as_bool)
        .or_else(|| legacy.and_then(|v| v.as_bool()).map(|disabled| !disabled))
        .unwrap_or(true);
    settings.insert("ui_animations".into(), Value::Bool(animations));
    let graphite = settings.get("skia_graphite").and_then(Value::as_bool).unwrap_or(true);
    settings.insert("skia_graphite".into(), Value::Bool(graphite));
}

impl AppState {
    pub(crate) fn load(data: &Path) -> AppState {
        let settings_path = data.join("settings.json");
        let error_log = data.join("error.log");
        let mut settings = Map::new();
        match std::fs::read_to_string(&settings_path) {
            Ok(text) => match serde_json::from_str::<Value>(text.strip_prefix('\u{feff}').unwrap_or(&text)) {
                Ok(Value::Object(m)) => settings = m,
                _ => log_error(&error_log, "settings.json could not be read, defaults are used", ""),
            },
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => {}
            Err(e) => log_error(&error_log, "settings.json could not be read, defaults are used", &e.to_string()),
        }
        settings.entry("fast_loading").or_insert(Value::Bool(false));
        normalize_render_settings(&mut settings);
        // mark ticks from 1.0.0 no longer match the rows
        if settings.get("version").and_then(Value::as_i64).unwrap_or(1) < 2 {
            settings.remove("marks");
        }
        let addons = load_addons(&error_log);
        AppState {
            settings: Mutex::new(settings),
            addons,
            last_save: Mutex::new(None),
            pending_save: Mutex::new(None),
            settings_path,
            error_log,
            busy: AtomicBool::new(false),
            shown: AtomicBool::new(false),
        }
    }

    pub(crate) fn save(&self) -> bool {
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

    pub(crate) fn get_str(&self, key: &str) -> Option<String> {
        self.settings.lock().unwrap().get(key).and_then(Value::as_str).map(str::to_string)
    }
}

pub(crate) fn theme_background(theme: Option<&str>) -> &'static str {
    match theme {
        Some("stalhrim") => "#141a20",
        Some("dwemer") => "#211f1d",
        _ => "#d3bfa3",
    }
}

pub(crate) fn hex_color(c: &str) -> (u8, u8, u8) {
    let v = u32::from_str_radix(c.trim_start_matches('#'), 16).unwrap_or(0);
    ((v >> 16) as u8, (v >> 8) as u8, v as u8)
}

pub(crate) fn valid_setting(key: &str, value: &Value) -> bool {
    if !PAGE_KEYS.contains(&key) { return false; }
    if key == "theme" {
        return matches!(value.as_str(), Some("stalhrim" | "dragonbone" | "dwemer"));
    }
    if value.is_null() { return true; }
    let ids = |v: &Value| v.as_array().is_some_and(|a| a.iter().all(|id| id.as_str().is_some_and(|s| !s.is_empty())));
    match key {
        "fast_loading" | "ui_animations" | "skia_graphite" => value.is_boolean(),
        "marks" => value.as_object().is_some_and(|m| m.values().all(ids)),
        "filters" => value.as_object().is_some_and(|m| m.values().all(Value::is_string)),
        "addons_off" => ids(value),
        _ => value.is_string(),
    }
}

#[tauri::command]
pub(crate) fn set_setting(webview: tauri::Webview, state: tauri::State<'_, AppState>, key: String, value: Value) -> bool {
    if !valid_setting(&key, &value) {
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

pub(crate) fn run_tool(state: &AppState, action: impl FnOnce() -> &'static str) -> &'static str {
    exclusive(state, "busy", || "error", action)
}

pub(crate) fn exclusive<T>(state: &AppState, busy: T, failed: impl FnOnce() -> T, action: impl FnOnce() -> T) -> T {
    if state.busy.swap(true, Ordering::SeqCst) {
        return busy;
    }
    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(action));
    state.busy.store(false, Ordering::SeqCst);
    result.unwrap_or_else(|_| failed())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn theme_defaults_and_native_backgrounds() {
        for (input, expected, color) in [
            (json!({}), "dragonbone", "#d3bfa3"),
            (json!({"theme":null}), "dragonbone", "#d3bfa3"),
            (json!({"theme":"dark"}), "dragonbone", "#d3bfa3"),
            (json!({"theme":"dragonbone"}), "dragonbone", "#d3bfa3"),
            (json!({"theme":"stalhrim"}), "stalhrim", "#141a20"),
            (json!({"theme":"dwemer"}), "dwemer", "#211f1d"),
        ] {
            let mut settings = input.as_object().unwrap().clone();
            settings.insert("marks".into(), json!({"Eira":["quest"]}));
            settings.insert("lang".into(), json!("RU"));
            assert_eq!(valid_setting("theme", &input["theme"]), input["theme"] == expected);
            normalize_render_settings(&mut settings);
            assert_eq!(settings["theme"], expected);
            assert_eq!(theme_background(settings["theme"].as_str()), color);
            assert_eq!(settings["marks"], json!({"Eira":["quest"]}));
            assert_eq!(settings["lang"], "RU");
        }
    }

    #[test]
    fn render_settings_preserve_preferences_and_remove_legacy_key() {
        for (input, animations, graphite) in [
            (json!({}), true, true),
            (json!({"skia_graphite":false}), true, false),
            (json!({"disable_ui_animations":true}), false, true),
            (json!({"disable_ui_animations":false}), true, true),
            (json!({"ui_animations":false,"disable_ui_animations":false,"skia_graphite":true}), false, true),
            (json!({"ui_animations":null,"skia_graphite":"false"}), true, true),
        ] {
            let mut settings = input.as_object().unwrap().clone();
            normalize_render_settings(&mut settings);
            assert_eq!(settings["ui_animations"], animations);
            assert_eq!(settings["skia_graphite"], graphite);
            assert!(!settings.contains_key("disable_ui_animations"));
        }
    }
}
