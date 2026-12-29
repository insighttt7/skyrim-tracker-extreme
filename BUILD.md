# Building Skyrim Tracker Extreme on Windows

These instructions target **Windows 10 or 11 (x64)**. Run commands from the repository root, where [build.bat](build.bat) and [Cargo.toml](Cargo.toml) are located.

## Prerequisites

| Component | Required for | Setup |
|---|---|---|
| [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/) | Desktop and parser builds | Select **Desktop development with C++** with the MSVC x64 tools and Windows SDK. If Visual Studio is already installed, check the workload in Visual Studio Installer. |
| [Rust and Cargo](https://rustup.rs/) | Desktop and parser builds | Install the stable `x86_64-pc-windows-msvc` toolchain. |
| [Node.js](https://nodejs.org/) and npm | Desktop builds and interface tests | Use Node.js 24 with npm to match GitHub Actions. |
| Windows PowerShell and `tar.exe` | Packaging with `build.bat` | Make sure `powershell.exe` and `tar.exe` are on `PATH`. |
| [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) | Running the desktop app | Install the Evergreen Runtime if missing. |

To store Rust toolchains and Cargo downloads on another drive, set the user environment variables `RUSTUP_HOME` and `CARGO_HOME` before installing Rust. For example, use `D:\Rust\rustup` and `D:\Rust\cargo`. Project build output still goes into `target\` by default.

Open a new PowerShell window after installation. Check that the Rust host is `x86_64-pc-windows-msvc` and that the tools for your build are available.

```powershell
rustc -vV
cargo --version
node --version
npm --version
Get-Command powershell.exe, tar.exe
```

Node.js runs the CommonJS `.cts` files directly using [built-in type stripping](https://nodejs.org/api/typescript.html). This works without flags on Node.js 22.18.0 or later in the 22.x line, or 23.6.0 and above. Node.js skips type checking at runtime.

Install the TypeScript compiler and Node.js types pinned in [package-lock.json](package-lock.json) before running the checks.

```powershell
npm ci --ignore-scripts
```

Desktop builds through Cargo or `build.bat` and `npm run build` use [ui.cts](src-tauri/build_support/ui.cts). It runs `npm ci` with install scripts disabled if the local compiler is missing. If the installed version differs from the pinned version, the build stops. Run the install command above again.

## Build and package the desktop app

Close any running copy of the app from `dist\` so Windows can replace the executable. Allow several GB of free space for Cargo's build files and internet access to download any dependencies missing from the local caches.

Double-click `build.bat` or run it from PowerShell.

```powershell
.\build.bat
```

The script runs `cargo build --release --locked`, copies the executable and documentation into `dist\Skyrim Tracker Extreme\` and creates `dist\Skyrim Tracker Extreme v<version>.zip`. Wait for the `Done` and `Archive` lines.

The ZIP contains the following files.

```text
Skyrim Tracker Extreme/
├── Skyrim Tracker Extreme.exe
├── LICENSE.txt
├── README.txt
├── THIRD_PARTY_NOTICES.txt
├── addons/
│   └── README_addons.txt
└── lang/
    └── README_lang.txt
```

The script reads `<version>` from [tauri.conf.json](src-tauri/tauri.conf.json). **Rebuilding replaces the ZIP for that version.** The script updates the application directory in place and leaves other files in `dist\` intact. It stages only the files listed above in a temporary directory, so local settings, logs, translations and add-ons stay out of the ZIP.

## Compile without packaging

To build the desktop executable without changing `dist\`, run the following command.

```powershell
cargo build --release --locked -p skyrim-tracker-extreme
```

The default output is `target\release\skyrim-tracker-extreme.exe`. For an offline rebuild, first make sure the required Rust crates are cached and the pinned TypeScript compiler is installed locally. Cargo's `--offline` flag applies only to Cargo.

```powershell
cargo build --release --offline --locked -p skyrim-tracker-extreme
```

For a parser-only build and JSON export examples, see the [command-line parser guide](README.md#command-line-parser). The parser builds without Node.js or npm.

## Run checks

Run these checks before packaging.

```powershell
cargo test --workspace --locked
npm run check
npm test
```

- `cargo test --workspace --locked` runs the Rust tests for both workspace members with the existing Cargo lockfile.
- `npm run check` checks the interface and then the [Node.js build script and tests](tsconfig.node.json) in separate strict TypeScript projects without emitting JavaScript.
- `npm test` runs `npm run build` to compile TypeScript into `.ste-js/`, then runs the [interface tests](tests/ui.test.cts) with Node.js. The five tests cover Mark all during loading and reloading, tracker codes and compound target keys in rules, F5 save comparison, FormID lookup and CSV export.

Before a release, verify that the versions in [ste-core/Cargo.toml](ste-core/Cargo.toml), [src-tauri/Cargo.toml](src-tauri/Cargo.toml), both workspace entries in [Cargo.lock](Cargo.lock) and [tauri.conf.json](src-tauri/tauri.conf.json) agree. Test the app from a freshly extracted ZIP and from a separate copy with settings from the previous release.

## Embedded interface and tables

[build.rs](src-tauri/build.rs) invokes [ui.cts](src-tauri/build_support/ui.cts) to compile TypeScript into Cargo's `OUT_DIR/ui`. It assembles CSS and JavaScript in the order specified by [web/ste.html](web/ste.html) and writes the page, tracking rules, fonts and backgrounds to `src-tauri/gen-web/`. It combines the compiled [IPC validator](src-tauri/src/ipc.ts) and [interface bridge](src-tauri/src/shim.ts) in `OUT_DIR/shim.js`, which the app embeds separately.

Edit the sources under `web/` or the [tracking tables](tables/README.md) and rebuild the desktop app. Cargo regenerates the embedded interface from source on rebuild. It does not use the test output in `.ste-js/`.

## GitHub Actions

Run the [Build workflow](.github/workflows/build.yml) manually from the repository's **Actions** tab. It uses `windows-latest` and Node.js 24, then runs `npm ci --ignore-scripts`, `npm run check`, `npm test` and `cargo build --release --locked`. Run `cargo test --workspace --locked` locally to complete the [checks](#run-checks).

The workflow collects the same six files under `out/` and uploads its contents as the `Skyrim-Tracker-Extreme` artifact. The executable and documentation sit at the artifact root. Use `build.bat` to create the versioned ZIP with the enclosing `Skyrim Tracker Extreme/` directory.

## Troubleshooting

| Symptom | What to check |
|---|---|
| `Rust (cargo) was not found` | Open a new terminal and run `cargo --version`. If it fails, check that the `bin` folder under your Cargo home is on `PATH`. |
| `Install Node.js` or `Install npm` | Install Node.js with npm, open a new terminal and check `node --version` and `npm --version`. |
| `Unexpected local TypeScript version` or missing `tsc` during `npm run check` | Run `npm ci --ignore-scripts` from the repository root. |
| `TypeScript version differs from package-lock.json` | Check that [package.json](package.json) and [package-lock.json](package-lock.json) specify the same TypeScript version. Restore a matching pair before reinstalling dependencies. |
| The linker cannot find `link.exe` or Windows libraries | Check the MSVC toolchain, C++ workload and Windows SDK in the prerequisites. |
| Compilation succeeds but the script cannot find the executable | The script expects `target\release\skyrim-tracker-extreme.exe`. Check whether Cargo settings such as `CARGO_TARGET_DIR` or `CARGO_BUILD_TARGET` redirected the output. |
| `Cannot read the version from src-tauri\tauri.conf.json` | Check that `powershell.exe` is available and the configuration contains valid JSON with a top-level `version` field. |
| ZIP creation fails | Check that `tar.exe` is available and that Windows can write to `%TEMP%` and replace the archive in `dist\`. |
