#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{Manager, RunEvent};

mod export;
#[cfg(windows)]
mod instance;
mod loading;
mod logging;
mod paths;
mod platform;
mod progress;
mod resources;
mod search;
mod state;
mod window;

use logging::log_error;
use paths::{app_dir, data_dir};
use platform::message_box;
use state::{theme_background, AppState};
use window::webview_data_dir;

const APP_NAME: &str = "Skyrim Tracker Extreme";
const APP_VERSION: &str = env!("CARGO_PKG_VERSION");

fn main() {
    #[cfg(windows)]
    let class = instance::window_class(&app_dir());
    #[cfg(windows)]
    let _instance = match instance::acquire(&class) {
        Ok(Some(guard)) => guard,
        Ok(None) => return,
        Err(e) => {
            message_box(&format!("{APP_NAME} could not check for another instance.\n{e}"));
            return;
        }
    };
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
            state::set_setting,
            progress::mark_progress,
            loading::load_save,
            window::zoom_changed,
            window::set_zoom,
            window::page_ready,
            window::toggle_fullscreen,
            platform::open_data_folder,
            platform::open_nexus_page,
            export::export_csv,
            loading::finish_save,
            logging::log_rule_errors
        ])
        .setup(move |app| window::setup(app, class, background, webdata_setup))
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
