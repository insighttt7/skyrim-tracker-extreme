use crate::{logging::log_error, state::{run_tool, AppState}, APP_NAME};

#[cfg(windows)]
pub(crate) mod cloak {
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
            let x = if p.x + 1 < r.right { p.x + 1 } else { p.x - 1 };
            if SetCursorPos(x, p.y) == 0 {
                return;
            }
            std::thread::sleep(std::time::Duration::from_millis(20));
            // avoid undoing real mouse movement during the nudge
            let mut current = Point { x: 0, y: 0 };
            if GetCursorPos(&mut current) != 0 && current.x == x && current.y == p.y {
                SetCursorPos(p.x, p.y);
            }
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
pub(crate) fn open_data_folder(state: tauri::State<'_, AppState>) -> &'static str {
    run_tool(&state, || {
        let Some(dir) = state.settings_path.parent().filter(|p| p.is_dir()) else { return "error" };
        #[cfg(windows)]
        {
            use windows::core::{w, HSTRING};
            use windows::Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL};
            // the shell returns a value above 32 when it accepts the folder
            let path = HSTRING::from(dir.as_os_str());
            let result = unsafe { ShellExecuteW(None, w!("open"), &path, None, None, SW_SHOWNORMAL) };
            let code = result.0 as isize;
            if code > 32 {
                return "ok";
            }
            log_error(&state.error_log, "data folder could not be opened", &format!("{} (shell code {code})", dir.display()));
        }
        "error"
    })
}

/// opens the fixed project page in the user's default external browser
#[tauri::command]
pub(crate) fn open_nexus_page(state: tauri::State<'_, AppState>) -> bool {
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

pub(crate) fn message_box(text: &str) {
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

#[cfg(windows)]
pub(crate) fn configure_webview(window: &tauri::WebviewWindow) {
    // leave shortcuts and pointer gestures to the tracker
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
}
