mod recolor { include!("lib.rs"); }
mod tsr;

use std::{env, fs};

#[tauri::command]
fn inspect_package(bytes: Vec<u8>) -> Result<Vec<recolor::SwatchInfo>, String> {
    recolor::extract_color_swatches(&bytes)
}
#[tauri::command]
fn recolor_package_command(bytes: Vec<u8>, swatch_index: usize, color: String) -> Result<Vec<u8>, String> {
    recolor::recolor_package(&bytes, swatch_index, &color)
}
#[tauri::command]
fn get_tsr_inbox() -> Result<Vec<tsr::TsrInboxItem>, String> {
    tsr::list_inbox()
}
#[tauri::command]
fn add_tsr_item(url: String, title: Option<String>, creator: Option<String>, thumbnail: Option<String>, category: Option<String>) -> Result<tsr::TsrInboxItem, String> {
    tsr::enqueue(&url, title, creator, thumbnail, category)
}
#[tauri::command]
fn start_tsr_clipboard_monitor(app: tauri::AppHandle) -> Result<(), String> {
    tsr::start_clipboard_monitor(app)
}
#[tauri::command]
fn stop_tsr_clipboard_monitor() {
    tsr::stop_clipboard_monitor()
}

fn cli() -> Result<(), String> {
    let mut a = env::args().skip(1);
    let input = a.next().ok_or("Usage: cc-swiper file.package --list | --swatch N --color #RRGGBB [--out file]")?;
    let (mut list, mut ix, mut color, mut out) = (false, None, None, None);
    while let Some(v) = a.next() {
        match v.as_str() {
            "--list" => list = true,
            "--swatch" => ix = Some(a.next().ok_or("Missing index")?.parse::<usize>().map_err(|_| "Invalid index")?),
            "--color" => color = Some(a.next().ok_or("Missing colour")?),
            "--out" => out = Some(a.next().ok_or("Missing output path")?),
            _ => return Err(format!("Unknown option {v}")),
        }
    }
    let data = fs::read(&input).map_err(|e| e.to_string())?;
    if list {
        for s in recolor::extract_color_swatches(&data)? {
            println!("{} {} {}", s.index, s.resource_id, s.current_color.unwrap_or_else(|| "unknown".into()));
        }
        return Ok(());
    }
    let result = recolor::recolor_package(&data, ix.ok_or("--swatch required")?, &color.ok_or("--color required")?)?;
    let path = out.unwrap_or_else(|| format!("{input}.recolored.package"));
    fs::write(&path, result).map_err(|e| e.to_string())?;
    println!("Wrote {path}");
    Ok(())
}

fn main() {
    let args: Vec<String> = env::args().collect();
    if args.iter().any(|arg| arg == "--native-host") {
        if let Err(error) = tsr::run_native_host() {
            eprintln!("CC-Swiper native host error: {error}");
            std::process::exit(1);
        }
        return;
    }
    if args.len() > 1 {
        if let Err(error) = cli() {
            eprintln!("{error}");
            std::process::exit(1);
        }
        return;
    }
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            inspect_package,
            recolor_package_command,
            get_tsr_inbox,
            add_tsr_item,
            start_tsr_clipboard_monitor,
            stop_tsr_clipboard_monitor
        ])
        .run(tauri::generate_context!())
        .expect("Tauri runtime failed");
}
