#[path = "build_support/strip.rs"]
mod strip;

use std::path::{Path, PathBuf};
use std::process::Command;

const ASSET_DIRS: [&str; 2] = ["fonts", "bg"];

fn compile_ui(out: &Path) {
    for input in [
        "../tsconfig.json",
        "../package.json",
        "../package-lock.json",
        "../web/ts",
        "../web/types.d.ts",
        "../web/rules.ts",
        "../web/ipc.ts",
        "src/ipc.ts",
        "src/shim.ts",
        "build_support/ui.cjs",
    ] {
        println!("cargo:rerun-if-changed={input}");
    }
    let status = Command::new("node")
        .current_dir("..")
        .arg("src-tauri/build_support/ui.cjs")
        .arg(out)
        .status()
        .expect("install Node.js and npm as described in BUILD.md");
    assert!(status.success(), "TypeScript compilation failed");
}

fn read_web_file(name: &str, out: &Path) -> String {
    let source = Path::new("../web").join(name);
    println!("cargo:rerun-if-changed={}", source.display());
    assert!(source.is_file(), "missing web source {name}");
    let path = if name.ends_with(".ts") {
        out.join("web").join(name).with_extension("js")
    } else {
        source
    };
    std::fs::read_to_string(&path).unwrap_or_else(|e| panic!("cannot read {}: {e}", path.display()))
}

fn assemble_page(out: &Path) -> String {
    let template = read_web_file("ste.html", out);
    let mut rest = template.as_str();
    let mut html = String::new();
    // preserve script boundaries and whitespace, including the first paint script
    while let Some((prefix, block)) = rest.split_once("{{include") {
        html.push_str(prefix);
        let (files, tail) = block
            .split_once("}}")
            .expect("unclosed include in ste.html");
        assert!(!files.trim().is_empty(), "empty include in ste.html");
        for file in files.split_whitespace() {
            html.push_str(&read_web_file(file, out));
        }
        rest = tail;
    }
    html.push_str(rest);
    html
}

fn write_if_changed(path: &Path, data: &[u8]) {
    if std::fs::read(path).ok().as_deref() != Some(data) {
        std::fs::write(path, data)
            .unwrap_or_else(|e| panic!("cannot write {}: {e}", path.display()));
    }
}

fn main() {
    println!("cargo:rerun-if-changed=build_support/strip.rs");
    let out = PathBuf::from(std::env::var_os("OUT_DIR").unwrap());
    let ui = out.join("ui");
    compile_ui(&ui);
    let html = assemble_page(&ui);
    let clean = strip::strip_html(&html)
        .unwrap_or_else(|e| panic!("cannot strip comments from the page: {e}"));
    std::fs::create_dir_all("gen-web").unwrap();
    write_if_changed(Path::new("gen-web/index.html"), clean.as_bytes());

    let rules = read_web_file("rules.ts", &ui);
    write_if_changed(Path::new("gen-web/rules.js"), rules.as_bytes());

    let ipc =
        std::fs::read_to_string(ui.join("src-tauri/src/ipc.js")).expect("missing compiled ipc");
    let shim =
        std::fs::read_to_string(ui.join("src-tauri/src/shim.js")).expect("missing compiled shim");
    let shim = format!("(function(){{\n{ipc}\n{shim}\n}})();");
    write_if_changed(&out.join("shim.js"), shim.as_bytes());

    for dir in ASSET_DIRS {
        let src = Path::new("../web").join(dir);
        let dst = Path::new("gen-web").join(dir);
        println!("cargo:rerun-if-changed={}", src.display());
        // remove files that are gone from web/
        let _ = std::fs::remove_dir_all(&dst);
        std::fs::create_dir_all(&dst).unwrap();
        for entry in std::fs::read_dir(&src).unwrap_or_else(|e| panic!("{}: {e}", src.display())) {
            let entry = entry.unwrap();
            if entry.file_type().unwrap().is_file() {
                println!("cargo:rerun-if-changed={}", entry.path().display());
                write_if_changed(
                    &dst.join(entry.file_name()),
                    &std::fs::read(entry.path()).unwrap(),
                );
            }
        }
    }
    tauri_build::build()
}
