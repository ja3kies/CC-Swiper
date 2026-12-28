use cc_swiper as recolor;
use cc_swiper::tsr;
use std::collections::HashSet;
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread;
use std::time::Duration;
use std::{env, fs};

static CLIPBOARD_MONITOR_RUNNING: AtomicBool = AtomicBool::new(false);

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
fn remove_tsr_item(item_id: u64) -> Result<Vec<tsr::TsrInboxItem>, String> {
    tsr::remove_item(item_id)
}
#[tauri::command]
fn get_bridge_status() -> tsr::BridgeStatus {
    tsr::bridge_status()
}

fn start_clipboard_monitor(app: tauri::AppHandle) -> Result<(), String> {
    if CLIPBOARD_MONITOR_RUNNING.swap(true, Ordering::SeqCst) {
        return Ok(());
    }
    thread::spawn(move || {
        let mut clipboard = match arboard::Clipboard::new() {
            Ok(c) => c,
            Err(e) => {
                CLIPBOARD_MONITOR_RUNNING.store(false, Ordering::SeqCst);
                eprintln!("Clipboard unavailable: {e}");
                return;
            }
        };
        let mut last = String::new();
        while CLIPBOARD_MONITOR_RUNNING.load(Ordering::SeqCst) {
            if let Ok(text) = clipboard.get_text() {
                if text != last {
                    last = text.clone();
                    // Clipboard content may contain several links inside prose, not only one URL per line.
                    let mut seen = HashSet::new();
                    for token in text.split_whitespace() {
                        let candidate = token.trim_matches(|c: char| {
                            matches!(
                                c,
                                '<' | '>' | '"' | '\'' | '(' | ')' | '[' | ']' | '{' | '}' | ',' | ';' | '.' | '!'
                                    | '«' | '»' | '“' | '”' | '’'
                            )
                        });
                        if let Some((id, _)) = tsr::parse_tsr_url(candidate) {
                            if !seen.insert(id) {
                                continue;
                            }
                            if let Ok(item) = tsr::enqueue(candidate, None, None, None, None) {
                                use tauri::Manager;
                                let _ = app.emit_all("tsr-item-captured", item);
                            }
                        }
                    }
                }
            }
            thread::sleep(Duration::from_millis(800));
        }
    });
    Ok(())
}

#[tauri::command]
fn start_tsr_clipboard_monitor(app: tauri::AppHandle) -> Result<(), String> {
    start_clipboard_monitor(app)
}
#[tauri::command]
fn stop_tsr_clipboard_monitor() {
    CLIPBOARD_MONITOR_RUNNING.store(false, Ordering::SeqCst);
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
            remove_tsr_item,
            get_bridge_status,
            start_tsr_clipboard_monitor,
            stop_tsr_clipboard_monitor
        ])
        .run(tauri::generate_context!())
        .expect("Tauri runtime failed");
}
