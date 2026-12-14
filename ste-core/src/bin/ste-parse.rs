use std::fs::{self, File};
use std::io::{self, Read, Write};
use std::path::Path;

fn write_export(out: &Path, json: &str, replace: bool) -> io::Result<()> {
    let mut file = match File::create_new(out) {
        Ok(file) => file,
        Err(e) if replace && e.kind() == io::ErrorKind::AlreadyExists => {
            // replace only an earlier tracker export, without truncating linked files
            const PREFIX: &[u8] = br#"{"format":"skyrim-tracker/2","save":{"#;
            let mut start = [0; PREFIX.len()];
            if !out.extension().is_some_and(|ext| ext.eq_ignore_ascii_case("json"))
                || !fs::symlink_metadata(out)?.is_file()
                || File::open(out)?.read_exact(&mut start).is_err()
                || start.as_slice() != PREFIX
            {
                return Err(io::Error::other("refusing to replace a non-tracker file"));
            }
            let tmp = out.with_extension(format!("json.{}.tmp", std::process::id()));
            write_export(&tmp, json, false)?;
            return fs::rename(&tmp, out).inspect_err(|_| { let _ = fs::remove_file(&tmp); });
        }
        Err(e) => return Err(e),
    };
    let result = file.write_all(json.as_bytes()).and_then(|_| file.sync_all());
    drop(file);
    if result.is_err() {
        let _ = fs::remove_file(out);
    }
    result
}

fn main() {
    let mut args: Vec<String> = std::env::args().collect();
    let replace = args.len() > 3 && args.last().is_some_and(|s| s == "--replace");
    if replace { args.pop(); }
    if !(3..=4).contains(&args.len()) {
        eprintln!("Usage: ste-parse <save.ess> <tables folder> [out.json] [--replace]");
        std::process::exit(1);
    }
    let save = Path::new(&args[1]);
    let dir = Path::new(&args[2]);
    let mut tables = ste_core::Tables::new();
    for name in ste_core::CSV_ORDER {
        match std::fs::read(dir.join(name)) {
            Ok(b) => {
                tables.insert(name.to_string(), b);
            }
            Err(e) => {
                eprintln!("{}: {e}", dir.join(name).display());
                std::process::exit(1);
            }
        }
    }
    let raw = match std::fs::read(save) {
        Ok(b) => b,
        Err(e) => {
            eprintln!("{}: {e}", save.display());
            std::process::exit(1);
        }
    };
    let file_name = save.file_name().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default();
    let t0 = std::time::Instant::now();
    match ste_core::parse_save(&raw, &file_name, &tables, &mut |_| {}) {
        Ok(json) => {
            let out = args.get(3).map(std::path::PathBuf::from).unwrap_or_else(|| save.with_extension("tracker.json"));
            if let Err(e) = write_export(&out, &json, replace) {
                eprintln!("{}: {e}", out.display());
                if e.kind() == io::ErrorKind::AlreadyExists {
                    eprintln!("Choose a new path or use --replace for an existing tracker JSON export.");
                }
                std::process::exit(3);
            }
            println!("Done: {} ({} ms)", out.display(), t0.elapsed().as_millis());
        }
        Err(e) => {
            eprintln!("Parse failed at {e}");
            std::process::exit(2);
        }
    }
}
