#[path = "build_support/strip.rs"]
mod strip;

use std::path::Path;

const PAGE: &str = "ste.html";
const SHIM: &str = "src/shim.js";
const RULES: &str = "../web/rules.js";
const ASSET_DIRS: [&str; 2] = ["fonts", "bg"];

fn read_web_file(name: &str) -> String {
    let path = Path::new("../web").join(name);
    println!("cargo:rerun-if-changed={}", path.display());
    std::fs::read_to_string(&path).unwrap_or_else(|e| panic!("cannot read {}: {e}", path.display()))
}

fn assemble_page() -> String {
    let template = read_web_file(PAGE);
    let mut rest = template.as_str();
    let mut html = String::new();
    // preserve script boundaries and whitespace, including the first paint script
    while let Some((prefix, block)) = rest.split_once("{{include") {
        html.push_str(prefix);
        let (files, tail) = block.split_once("}}").expect("unclosed include in ste.html");
        assert!(!files.trim().is_empty(), "empty include in ste.html");
        for file in files.split_whitespace() {
            html.push_str(&read_web_file(file));
        }
        rest = tail;
    }
    html.push_str(rest);
    html
}

fn write_if_changed(path: &Path, data: &[u8]) {
    if std::fs::read(path).ok().as_deref() != Some(data) {
        std::fs::write(path, data).unwrap_or_else(|e| panic!("cannot write {}: {e}", path.display()));
    }
}

fn main() {
    println!("cargo:rerun-if-changed=build_support/strip.rs");
    let html = assemble_page();
    let clean = strip::strip_html(&html).unwrap_or_else(|e| panic!("cannot strip comments from the page: {e}"));
    std::fs::create_dir_all("gen-web").unwrap();
    write_if_changed(Path::new("gen-web/index.html"), clean.as_bytes());

    println!("cargo:rerun-if-changed={RULES}");
    let rules = std::fs::read_to_string(RULES).expect("rules.js not found");
    let rules = strip::strip_js(&rules).unwrap_or_else(|e| panic!("cannot strip rules.js: {e}"));
    write_if_changed(Path::new("gen-web/rules.js"), rules.as_bytes());

    // main.rs embeds the stripped shim separately
    println!("cargo:rerun-if-changed={SHIM}");
    let shim = std::fs::read_to_string(SHIM).expect("shim.js not found");
    let shim = strip::strip_js(&shim).unwrap_or_else(|e| panic!("cannot strip comments from shim.js: {e}"));
    let out = std::env::var("OUT_DIR").expect("OUT_DIR not set");
    write_if_changed(&Path::new(&out).join("shim.js"), shim.as_bytes());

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
                write_if_changed(&dst.join(entry.file_name()), &std::fs::read(entry.path()).unwrap());
            }
        }
    }
    tauri_build::build()
}
