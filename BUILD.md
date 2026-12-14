# Building Skyrim Tracker Extreme on Windows

These instructions target **Windows 10 or 11 (x64)**. Run commands from the repository root, where [build.bat](build.bat) and [Cargo.toml](Cargo.toml) are located.

## Prerequisites

| Component | Purpose |
|---|---|
| [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/) | Install the **Desktop development with C++** workload with the MSVC x64 tools and Windows SDK. If you already have Visual Studio, check the workload in Visual Studio Installer. |
| [Rust and Cargo](https://rustup.rs/) | Run the x64 installer and select the stable `x86_64-pc-windows-msvc` toolchain. |
| Windows PowerShell and `tar.exe` | The packaging script reads the app version with `powershell.exe` and creates the ZIP with `tar.exe`. |
| [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) | Required to run the desktop app. If missing, install the Evergreen Runtime. |

Cargo handles the build. You can skip Node.js, Python and the Tauri CLI.

To store Rust toolchains and Cargo downloads on another drive, set the user environment variables `RUSTUP_HOME` and `CARGO_HOME` before installing Rust. For example, use `D:\Rust\rustup` and `D:\Rust\cargo`. Project build output still goes into `target\` by default.

Open a new PowerShell window after installation. Check that the Rust host is `x86_64-pc-windows-msvc` and that the packaging tools are available.

```powershell
rustc -vV
cargo --version
Get-Command powershell.exe, tar.exe
```

## Build and package the desktop app

Double-click `build.bat` or run it from PowerShell.

```powershell
.\build.bat
```

The first build needs internet access to download dependencies. Allow several GB of free space for Cargo's build files. Close any running copy of the app from `dist\` so Windows can replace the executable.

The script compiles the workspace with `cargo build --release`, copies the app and documentation into `dist\`, then creates a ZIP from a separate temporary folder. Wait for the `Done` and `Archive` lines.

| Output | Path for version 2.2.0 |
|---|---|
| Runnable application | `dist\Skyrim Tracker Extreme\Skyrim Tracker Extreme.exe` |
| Distribution archive | `dist\Skyrim Tracker Extreme v2.2.0.zip` |

The ZIP filename uses the version in [tauri.conf.json](src-tauri/tauri.conf.json). **Rebuilding replaces the ZIP for that version.** The script copies selected files into the temporary folder, so local settings, logs and other files left in the application folder stay out of the archive.

## Compile without packaging

For a local release build of the desktop executable, run the following command.

```powershell
cargo build --release -p skyrim-tracker-extreme
```

The executable is `target\release\skyrim-tracker-extreme.exe`. This command leaves `dist\` unchanged. For a parser-only build and JSON export examples, see the [command-line parser guide](README.md#command-line-parser).

## Embedded interface and tables

During compilation, [build.rs](src-tauri/build.rs) assembles the CSS and JavaScript in the order specified by [web/ste.html](web/ste.html). It writes the assembled page, tracking rules, fonts and backgrounds to `src-tauri\gen-web\`. The app embeds the interface bridge from [shim.js](src-tauri/src/shim.js) separately.

Edit the original files under `web\` or the [tracking tables](tables/README.md) and rebuild to see changes in the desktop app. Cargo regenerates the files in `src-tauri\gen-web\`.

## Troubleshooting

| Symptom | What to check |
|---|---|
| `Rust (cargo) was not found` | Open a new terminal and run `cargo --version`. If it fails, check that the `bin` folder under your Cargo home is on `PATH`. |
| The linker cannot find `link.exe` or Windows libraries | Check the MSVC toolchain, C++ workload and Windows SDK in the prerequisites. |
| Compilation succeeds but the script cannot find the executable | The script expects `target\release\skyrim-tracker-extreme.exe`. Check whether Cargo settings such as `CARGO_TARGET_DIR` or `CARGO_BUILD_TARGET` redirected the output. |
| `Cannot read the version from src-tauri\tauri.conf.json` | Check that `powershell.exe` is available and the configuration contains valid JSON with a top-level `version` field. |
| ZIP creation fails | Check that `tar.exe` is available and that Windows can write to `%TEMP%` and replace the archive in `dist\`. |
