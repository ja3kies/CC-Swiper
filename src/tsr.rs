use serde::{Deserialize, Serialize};
use fs2::FileExt;
use std::{fs::{self, File, OpenOptions}, io::Write, path::{Path, PathBuf}, sync::atomic::{AtomicBool, Ordering}, thread, time::Duration};

static CLIPBOARD_MONITOR_RUNNING: AtomicBool = AtomicBool::new(false);

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TsrInboxItem {
    pub item_id: u64,
    pub url: String,
    pub title: Option<String>,
    pub creator: Option<String>,
    pub thumbnail: Option<String>,
    pub category: Option<String>,
    pub status: String,
    pub download_path: Option<String>,
}

fn inbox_path() -> Result<PathBuf, String> {
    let root = std::env::var_os("APPDATA").map(PathBuf::from)
        .or_else(|| std::env::var_os("LOCALAPPDATA").map(PathBuf::from))
        .ok_or("Windows app-data directory is unavailable")?;
    Ok(root.join("CC-Swiper").join("tsr-inbox.json"))
}

pub fn parse_tsr_url(input: &str) -> Option<(u64, String)> {
    let candidate = input.trim().trim_matches(|c: char| {
        c.is_whitespace() || matches!(c, '<' | '>' | '"' | '\'' | '(' | ')' | '[' | ']' | '{' | '}' | ',' | ';' | '.' | '!')
    });
    let lower = candidate.to_ascii_lowercase();
    if !lower.starts_with("https://") && !lower.starts_with("http://") { return None; }
    let host = lower.split('/').nth(2)?;
    if host != "thesimsresource.com" && host != "www.thesimsresource.com" { return None; }
    let id = lower.split("/id/").nth(1)
        .or_else(|| lower.split("/itemid/").nth(1))
        .or_else(|| lower.split("/downloads/").nth(1))?
        .split(|c: char| !c.is_ascii_digit()).next()?
        .parse::<u64>().ok()?;
    if id == 0 { return None; }
    Some((id, format!("https://www.thesimsresource.com/downloads/details/id/{id}")))
}

fn inbox_lock(path: &Path) -> Result<File, String> {
    let lock_path = path.with_extension("json.lock");
    if let Some(parent) = lock_path.parent() { fs::create_dir_all(parent).map_err(|e| e.to_string())?; }
    let file = OpenOptions::new().create(true).read(true).write(true).open(lock_path).map_err(|e| e.to_string())?;
    file.lock_exclusive().map_err(|e| format!("Impossible de verrouiller la file TSR : {e}"))?;
    Ok(file)
}

fn read_items(path: &Path) -> Result<Vec<TsrInboxItem>, String> {
    if !path.exists() { return Ok(Vec::new()); }
    let bytes = fs::read(path).map_err(|e| e.to_string())?;
    serde_json::from_slice(&bytes).map_err(|e| format!("La file TSR est illisible ; aucune donnée n'a été écrasée : {e}"))
}

pub fn enqueue(url: &str, title: Option<String>, creator: Option<String>, thumbnail: Option<String>, category: Option<String>) -> Result<TsrInboxItem, String> {
    let (item_id, canonical_url) = parse_tsr_url(url).ok_or("URL TSR non reconnue")?;
    let path = inbox_path()?;
    if let Some(parent) = path.parent() { fs::create_dir_all(parent).map_err(|e| e.to_string())?; }
    let _lock = inbox_lock(&path)?;
    let mut items = read_items(&path)?;
    if let Some(existing) = items.iter_mut().find(|x| x.item_id == item_id) {
        if existing.title.is_none() { existing.title = title; }
        if existing.creator.is_none() { existing.creator = creator; }
        if existing.thumbnail.is_none() { existing.thumbnail = thumbnail; }
        if existing.category.is_none() { existing.category = category; }
        let updated = existing.clone();
        persist(&path, &items)?;
        return Ok(updated);
    }
    let item = TsrInboxItem { item_id, url: canonical_url, title, creator, thumbnail, category, status: "saved".into(), download_path: None };
    items.push(item.clone());
    persist(&path, &items)?;
    Ok(item)
}

pub fn mark_download(item_id: u64, file_path: String) -> Result<(), String> {
    let path = inbox_path()?;
    let _lock = inbox_lock(&path)?;
    let mut items = read_items(&path)?;
    if !items.iter().any(|item| item.item_id == item_id) {
        return Err("Élément TSR introuvable ; aucun fichier n'a été copié.".into());
    }
    let source = PathBuf::from(&file_path);
    if !source.is_file() { return Err("Le fichier téléchargé est introuvable.".into()); }
    let extension = source.extension().and_then(|value| value.to_str()).unwrap_or("").to_ascii_lowercase();
    if !["zip", "package", "rar", "7z"].contains(&extension.as_str()) {
        return Err("Extension de fichier TSR non prise en charge.".into());
    }
    let downloads_dir = path.parent().ok_or("Invalid inbox directory")?.join("Downloads");
    fs::create_dir_all(&downloads_dir).map_err(|e| e.to_string())?;
    let filename = source.file_name().ok_or("Invalid downloaded filename")?;
    let mut destination = downloads_dir.join(filename);
    if destination.exists() {
        let stem = source.file_stem().and_then(|v| v.to_str()).unwrap_or("tsr-download");
        let extension = source.extension().and_then(|v| v.to_str()).unwrap_or("zip");
        let mut suffix = 1u32;
        loop {
            let candidate = downloads_dir.join(format!("{stem}-{item_id}-{suffix}.{extension}"));
            if !candidate.exists() { destination = candidate; break; }
            suffix += 1;
        }
    }
    fs::copy(&source, &destination).map_err(|e| format!("Impossible de copier le téléchargement dans CC-Swiper : {e}"))?;
    let item = items.iter_mut().find(|x| x.item_id == item_id).ok_or("Élément TSR introuvable")?;
    item.download_path = Some(destination.to_string_lossy().into_owned());
    item.status = "downloaded".into();
    persist(&path, &items)
}

fn persist(path: &Path, items: &[TsrInboxItem]) -> Result<(), String> {
    let parent = path.parent().ok_or("Répertoire de file TSR invalide")?;
    let bytes = serde_json::to_vec_pretty(items).map_err(|e| e.to_string())?;
    let mut tmp = tempfile::NamedTempFile::new_in(parent).map_err(|e| format!("Impossible de créer le fichier temporaire : {e}"))?;
    tmp.write_all(&bytes).map_err(|e| e.to_string())?;
    tmp.as_file().sync_all().map_err(|e| e.to_string())?;
    tmp.persist(path).map_err(|e| format!("Impossible de remplacer la file TSR sans perte de données : {}", e.error))?;
    Ok(())
}

pub fn list_inbox() -> Result<Vec<TsrInboxItem>, String> {
    let path = inbox_path()?;
    let _lock = inbox_lock(&path)?;
    read_items(&path)
}

pub fn start_clipboard_monitor(app: tauri::AppHandle) -> Result<(), String> {
    if CLIPBOARD_MONITOR_RUNNING.swap(true, Ordering::SeqCst) { return Ok(()); }
    thread::spawn(move || {
        let mut clipboard = match arboard::Clipboard::new() {
            Ok(c) => c,
            Err(e) => { CLIPBOARD_MONITOR_RUNNING.store(false, Ordering::SeqCst); eprintln!("Clipboard unavailable: {e}"); return; }
        };
        let mut last = String::new();
        while CLIPBOARD_MONITOR_RUNNING.load(Ordering::SeqCst) {
            if let Ok(text) = clipboard.get_text() {
                if text != last {
                    last = text.clone();
                    // Clipboard content may contain several links inside prose, not only one URL per line.
                    let mut seen = std::collections::HashSet::new();
                    for token in text.split_whitespace() {
                        let candidate = token.trim_matches(|c: char| {
                            matches!(c, '<' | '>' | '"' | '\'' | '(' | ')' | '[' | ']' | '{' | '}' | ',' | ';' | '.' | '!')
                        });
                        if let Some((id, _)) = parse_tsr_url(candidate) {
                            if !seen.insert(id) { continue; }
                            if let Ok(item) = enqueue(candidate, None, None, None, None) {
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

pub fn stop_clipboard_monitor() { CLIPBOARD_MONITOR_RUNNING.store(false, Ordering::SeqCst); }

// Native Messaging uses a 4-byte little-endian length prefix followed by JSON.
pub fn run_native_host() -> Result<(), String> {
    use std::io::{Read, Write};
    let stdin = std::io::stdin();
    let stdout = std::io::stdout();
    let mut input = stdin.lock();
    let mut output = stdout.lock();
    loop {
        let mut header = [0u8; 4];
        match input.read_exact(&mut header) {
            Ok(()) => {},
            Err(e) if e.kind() == std::io::ErrorKind::UnexpectedEof => return Ok(()),
            Err(e) => return Err(e.to_string()),
        }
        let length = u32::from_le_bytes(header) as usize;
        if length == 0 || length > 1024 * 1024 { return Err("Invalid native message size".into()); }
        let mut body = vec![0u8; length];
        input.read_exact(&mut body).map_err(|e| e.to_string())?;
        let message: serde_json::Value = serde_json::from_slice(&body).map_err(|e| e.to_string())?;
        let kind = message.get("type").and_then(|v| v.as_str()).unwrap_or("");
        let response = match kind {
            "add_tsr_item" => {
                let url = message.get("url").and_then(|v| v.as_str()).unwrap_or("");
                match enqueue(url,
                    message.get("title").and_then(|v| v.as_str()).map(str::to_owned),
                    message.get("creator").and_then(|v| v.as_str()).map(str::to_owned),
                    message.get("thumbnail").and_then(|v| v.as_str()).map(str::to_owned),
                    message.get("category").and_then(|v| v.as_str()).map(str::to_owned)) {
                    Ok(item) => serde_json::json!({"ok":true,"item":item}),
                    Err(error) => serde_json::json!({"ok":false,"error":error}),
                }
            },
            "download_completed" => {
                let item_id = message.get("itemId").and_then(|v| v.as_u64()).unwrap_or(0);
                let file_path = message.get("filePath").and_then(|v| v.as_str()).unwrap_or("").to_owned();
                match mark_download(item_id, file_path) {
                    Ok(()) => serde_json::json!({"ok":true}),
                    Err(error) => serde_json::json!({"ok":false,"error":error}),
                }
            },
            "list_tsr_items" => match list_inbox() {
                Ok(items) => serde_json::json!({"ok":true,"items":items}),
                Err(error) => serde_json::json!({"ok":false,"error":error}),
            },
            _ => serde_json::json!({"ok":false,"error":"Unsupported message type"}),
        };
        let bytes = serde_json::to_vec(&response).map_err(|e| e.to_string())?;
        output.write_all(&(bytes.len() as u32).to_le_bytes()).map_err(|e| e.to_string())?;
        output.write_all(&bytes).map_err(|e| e.to_string())?;
        output.flush().map_err(|e| e.to_string())?;
    }
}


#[cfg(test)]
mod tests {
    use super::parse_tsr_url;
    #[test]
    fn parses_modern_tsr_item_url() {
        let parsed = parse_tsr_url("https://www.thesimsresource.com/downloads/details/category/sims4-clothing-female/title/example/id/123456/").unwrap();
        assert_eq!(parsed.0, 123456);
        assert!(parsed.1.ends_with("/id/123456"));
    }
    #[test]
    fn parses_urls_surrounded_by_copy_punctuation() {
        let parsed = parse_tsr_url("(https://thesimsresource.com/downloads/details/id/24680/),").unwrap();
        assert_eq!(parsed.0, 24680);
    }
    #[test]
    fn rejects_non_tsr_urls() {
        assert!(parse_tsr_url("https://example.com/id/123").is_none());
        assert!(parse_tsr_url("https://www.thesimsresource.com/").is_none());
    }
    #[test]
    fn accepts_case_insensitive_item_id_segment() {
        let parsed = parse_tsr_url("https://www.thesimsresource.com/downloads/itemId/98765").unwrap();
        assert_eq!(parsed.0, 98765);
    }
}
