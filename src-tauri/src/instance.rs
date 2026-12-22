use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};
use std::path::Path;
use std::time::{Duration, Instant};

use windows::core::{Error, HSTRING};
use windows::Win32::Foundation::{
    CloseHandle, HANDLE, WAIT_ABANDONED, WAIT_OBJECT_0, WAIT_TIMEOUT,
};
use windows::Win32::System::Threading::{CreateMutexW, ReleaseMutex, WaitForSingleObject};
use windows::Win32::UI::WindowsAndMessaging::{
    FindWindowW, IsIconic, SetForegroundWindow, ShowWindowAsync, SW_RESTORE,
};

pub struct Instance(HANDLE);

impl Drop for Instance {
    fn drop(&mut self) {
        unsafe {
            let _ = ReleaseMutex(self.0);
            let _ = CloseHandle(self.0);
        }
    }
}

pub fn window_class(folder: &Path) -> String {
    let path = folder.canonicalize().unwrap_or_else(|_| folder.to_owned());
    let mut hash = DefaultHasher::new();
    path.hash(&mut hash);
    format!("SkyrimTrackerExtreme.{:016x}", hash.finish())
}

pub fn acquire(class: &str) -> windows::core::Result<Option<Instance>> {
    let name = HSTRING::from(format!(r"Local\{class}"));
    let class = HSTRING::from(class);
    let mutex = unsafe { CreateMutexW(None, false, &name)? };
    // the owner may still be building its window or saving settings on exit
    let start = Instant::now();
    loop {
        match unsafe { WaitForSingleObject(mutex, 50) } {
            WAIT_OBJECT_0 | WAIT_ABANDONED => return Ok(Some(Instance(mutex))),
            WAIT_TIMEOUT => {}
            _ => {
                let error = Error::from_thread();
                unsafe {
                    let _ = CloseHandle(mutex);
                }
                return Err(error);
            }
        }
        if let Ok(hwnd) = unsafe { FindWindowW(&class, None) } {
            unsafe {
                if IsIconic(hwnd).as_bool() {
                    let _ = ShowWindowAsync(hwnd, SW_RESTORE);
                }
                let _ = SetForegroundWindow(hwnd);
            }
            break;
        }
        if start.elapsed() >= Duration::from_secs(10) {
            break;
        }
    }
    unsafe { CloseHandle(mutex)? };
    Ok(None)
}
