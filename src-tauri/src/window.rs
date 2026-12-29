use std::path::PathBuf;
use std::sync::atomic::Ordering;

use serde_json::{Map, Value};
use tauri::{Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};

use crate::logging::log_error;
use crate::platform::{cloak, configure_webview};
use crate::resources::{addons_json, load_langs, tables};
use crate::state::{hex_color, theme_background, AppState, PAGE_KEYS};
use crate::{APP_NAME, APP_VERSION};

const DEFAULT_SIZE: (f64, f64) = (1280.0, 860.0); // window size when not maximized
const MIN_SIZE: (f64, f64) = (480.0, 600.0);
const SHIM_JS: &str = include_str!(concat!(env!("OUT_DIR"), "/shim.js")); // comments removed by build.rs

#[tauri::command]
pub(crate) fn toggle_fullscreen(window: WebviewWindow, state: tauri::State<'_, AppState>) -> bool {
    let on = window.is_fullscreen().unwrap_or(false);
    // windows can expose the native background before the resized webview paints
    let theme = state.get_str("theme");
    let (r, g, b) = hex_color(theme_background(theme.as_deref()));
    if let Err(e) = window.set_background_color(Some(tauri::utils::config::Color(r, g, b, 255))) {
        log_error(&state.error_log, "updating fullscreen background", &e.to_string());
    }
    window.set_fullscreen(!on).is_ok()
}

/// ctrl +/-/0 from the page: the browser's own keys are off
#[tauri::command]
pub(crate) fn set_zoom(window: WebviewWindow, zoom: f64) -> bool {
    zoom.is_finite() && (0.25..=5.0).contains(&zoom) && window.set_zoom(zoom).is_ok()
}

/// remembers the page zoom (ratio = zoom x display scale)
#[tauri::command]
pub(crate) fn zoom_changed(window: WebviewWindow, state: tauri::State<'_, AppState>, ratio: f64) -> bool {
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
pub(crate) fn page_ready(window: WebviewWindow) -> bool {
    show_window(&window);
    true
}

fn show_window(window: &WebviewWindow) {
    if window.state::<AppState>().shown.swap(true, Ordering::SeqCst) {
        return;
    }
    let hwnd = window.hwnd().ok();
    if let Some(h) = hwnd {
        cloak::set(h.0, false);
    }
    let _ = window.set_focus();
    if let Some(h) = hwnd {
        // refresh the webview cursor on reveal without blocking the ui thread
        let addr = h.0 as usize;
        std::thread::spawn(move || cloak::nudge_cursor(addr as *mut core::ffi::c_void));
    }
}

pub(crate) fn webview_data_dir() -> PathBuf {
    std::env::temp_dir().join("SkyrimTrackerExtreme")
}

pub(crate) fn setup(
    app: &mut tauri::App,
    class: String,
    background: &str,
    webdata_setup: PathBuf,
) -> Result<(), Box<dyn std::error::Error>> {
    let state = app.state::<AppState>();
    let (settings_js, size, zoom, graphite) = {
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
        let graphite = s.get("skia_graphite").and_then(Value::as_bool).unwrap_or(true);
        (Value::Object(page).to_string(), (w.max(MIN_SIZE.0), h.max(MIN_SIZE.1)), zoom, graphite)
    };
    // the page builds its rows from the same tables, with the rows of every loaded add-on
    let mut page_tables = Map::new();
    let merged = ste_core::merge::page_tables(&tables(), &state.addons);
    let catalog = ste_core::engine::Catalog::from_page_tables(&merged)?;
    let search = crate::search::search_keys(&catalog);
    for (name, bytes) in merged {
        if name.ends_with("_tracker.csv") || name == "rules.csv" {
            page_tables.insert(name, Value::from(String::from_utf8_lossy(&bytes).into_owned()));
        }
    }
    let addons = addons_json(&state.addons);
    let langs = load_langs(&state.error_log, &state.addons, &catalog);
    let translated = crate::search::languages(&catalog, &langs);
    app.manage(std::sync::Arc::new(catalog));
    let scale = app.primary_monitor().ok().flatten().map(|m| m.scale_factor()).unwrap_or(1.0);
    let init = format!(
        "window.__STE_SETTINGS__={settings_js};window.__STE_TABLES__={};window.__STE_SEARCH__={search};window.__STE_LANGS__={};\
         window.__STE_ADDONS__={addons};\
         window.__STE_SCALE__={scale};window.__STE_ZOOM__={};window.__STE_VERSION__=\"{APP_VERSION}\";\n{SHIM_JS}",
        Value::Object(page_tables),
        Value::Array(translated),
        zoom.unwrap_or(1.0)
    );
    app.manage(crate::export::Languages(langs));
    let (r, g, b) = hex_color(background);
    // keep painting while cloaked and let webview2 choose graphite unless disabled
    let mut browser_args = String::from("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,CalculateNativeWinOcclusion");
    if !graphite {
        browser_args.push_str(",SkiaGraphite");
    }
    let window = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()));
    #[cfg(windows)]
    let window = window.window_classname(class);
    let window = window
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
        .additional_browser_args(&browser_args)
        .build()?;
    configure_webview(&window);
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
}
