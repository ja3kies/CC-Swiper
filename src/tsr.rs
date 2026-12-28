use fs2::FileExt;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::fs::{self, File, OpenOptions};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

/// Maximum accepted Native Messaging frame (browser -> host).
pub const MAX_NATIVE_MESSAGE_BYTES: usize = 1024 * 1024;
/// Maximum accepted downloaded archive size (4 GiB).
pub const MAX_DOWNLOAD_BYTES: u64 = 4 * 1024 * 1024 * 1024;
pub const MAX_URL_LENGTH: usize = 2048;
pub const MAX_TITLE_LENGTH: usize = 300;
pub const MAX_CREATOR_LENGTH: usize = 200;
pub const MAX_CATEGORY_LENGTH: usize = 200;
pub const MAX_PATH_LENGTH: usize = 4096;

const ALLOWED_EXTENSIONS: [&str; 4] = ["zip", "package", "rar", "7z"];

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
    #[serde(default)]
    pub added_at: u64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BridgeStatus {
    pub native_host_manifest_found: bool,
    pub manifest_directory: Option<String>,
}

fn now_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn default_inbox_path() -> Result<PathBuf, String> {
    let root = std::env::var_os("APPDATA")
        .map(PathBuf::from)
        .or_else(|| std::env::var_os("LOCALAPPDATA").map(PathBuf::from))
        .ok_or("Windows app-data directory is unavailable")?;
    Ok(root.join("CC-Swiper").join("tsr-inbox.json"))
}

/// Parse a TSR item URL (or a URL surrounded by copy punctuation).
/// Returns the numeric item id and the canonical TSR URL.
pub fn parse_tsr_url(input: &str) -> Option<(u64, String)> {
    let candidate = input.trim().trim_matches(|c: char| {
        c.is_whitespace()
            || matches!(
                c,
                '<' | '>' | '"' | '\'' | '(' | ')' | '[' | ']' | '{' | '}' | ',' | ';' | '.' | '!' | '…'
                    | '«' | '»' | '“' | '”' | '’'
            )
    });
    let (scheme, rest) = candidate.split_once("://")?;
    let https = scheme.eq_ignore_ascii_case("https");
    if !https && !scheme.eq_ignore_ascii_case("http") {
        return None;
    }
    let authority_end = rest.find(['/', '?', '#']).unwrap_or(rest.len());
    let authority = &rest[..authority_end];
    if authority.is_empty() || authority.contains('@') {
        return None;
    }
    let host = match authority.split_once(':') {
        Some((host, port)) => {
            let default_port = if https { "443" } else { "80" };
            if port != default_port {
                return None;
            }
            host
        }
        None => authority,
    };
    if !host.eq_ignore_ascii_case("thesimsresource.com")
        && !host.eq_ignore_ascii_case("www.thesimsresource.com")
    {
        return None;
    }
    let path = rest[authority_end..]
        .split(['?', '#'])
        .next()
        .unwrap_or("");
    let lower = path.to_ascii_lowercase();
    let segments: Vec<&str> = lower.split('/').filter(|s| !s.is_empty()).collect();
    fn is_digits(value: &str) -> bool {
        !value.is_empty() && value.bytes().all(|b| b.is_ascii_digit())
    }

    // /id/123, /itemId/123, /downloads/details/.../id/123
    let mut id = None;
    for (index, segment) in segments.iter().enumerate() {
        if (*segment == "id" || *segment == "itemid")
            && segments.get(index + 1).is_some_and(|value| is_digits(value))
        {
            id = segments[index + 1].parse::<u64>().ok();
            break;
        }
    }
    // Legacy /downloads/123456
    if id.is_none() {
        if let Some(position) = segments.iter().position(|s| *s == "downloads") {
            if segments.get(position + 1).is_some_and(|value| is_digits(value)) {
                id = segments[position + 1].parse::<u64>().ok();
            }
        }
    }
    let id = id?;
    if id == 0 {
        return None;
    }
    Some((id, format!("https://www.thesimsresource.com/downloads/details/id/{id}")))
}

fn is_http_url(value: &str) -> bool {
    let Some((scheme, rest)) = value.split_once("://") else {
        return false;
    };
    (scheme.eq_ignore_ascii_case("http") || scheme.eq_ignore_ascii_case("https"))
        && !rest.is_empty()
        && !rest.chars().any(|c| c.is_whitespace())
}

fn inbox_lock(path: &Path) -> Result<File, String> {
    let lock_path = path.with_extension("json.lock");
    if let Some(parent) = lock_path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let file = OpenOptions::new()
        .create(true)
        .truncate(false)
        .read(true)
        .write(true)
        .open(lock_path)
        .map_err(|e| e.to_string())?;
    file.lock_exclusive()
        .map_err(|e| format!("Impossible de verrouiller la file TSR : {e}"))?;
    Ok(file)
}

fn read_items(path: &Path) -> Result<Vec<TsrInboxItem>, String> {
    if !path.exists() {
        return Ok(Vec::new());
    }
    let bytes = fs::read(path).map_err(|e| e.to_string())?;
    serde_json::from_slice(&bytes)
        .map_err(|e| format!("La file TSR est illisible ; aucune donnée n'a été écrasée : {e}"))
}

fn persist(path: &Path, items: &[TsrInboxItem]) -> Result<(), String> {
    let parent = path.parent().ok_or("Répertoire de file TSR invalide")?;
    let bytes = serde_json::to_vec_pretty(items).map_err(|e| e.to_string())?;
    let mut tmp = tempfile::NamedTempFile::new_in(parent)
        .map_err(|e| format!("Impossible de créer le fichier temporaire : {e}"))?;
    tmp.write_all(&bytes).map_err(|e| e.to_string())?;
    tmp.as_file().sync_all().map_err(|e| e.to_string())?;
    tmp.persist(path).map_err(|e| {
        format!(
            "Impossible de remplacer la file TSR sans perte de données : {}",
            e.error
        )
    })?;
    Ok(())
}

/// Enqueue a TSR item into the default inbox file.
pub fn enqueue(
    url: &str,
    title: Option<String>,
    creator: Option<String>,
    thumbnail: Option<String>,
    category: Option<String>,
) -> Result<TsrInboxItem, String> {
    let path = default_inbox_path()?;
    enqueue_at(&path, url, title, creator, thumbnail, category)
}

/// Enqueue a TSR item into an explicit inbox file (testable, file-locked).
pub fn enqueue_at(
    path: &Path,
    url: &str,
    title: Option<String>,
    creator: Option<String>,
    thumbnail: Option<String>,
    category: Option<String>,
) -> Result<TsrInboxItem, String> {
    let (item_id, canonical_url) = parse_tsr_url(url).ok_or("URL TSR non reconnue")?;
    let _lock = inbox_lock(path)?;
    let mut items = read_items(path)?;
    if let Some(existing) = items.iter_mut().find(|x| x.item_id == item_id) {
        if existing.title.is_none() {
            existing.title = title;
        }
        if existing.creator.is_none() {
            existing.creator = creator;
        }
        if existing.thumbnail.is_none() {
            existing.thumbnail = thumbnail;
        }
        if existing.category.is_none() {
            existing.category = category;
        }
        let updated = existing.clone();
        persist(path, &items)?;
        return Ok(updated);
    }
    let item = TsrInboxItem {
        item_id,
        url: canonical_url,
        title,
        creator,
        thumbnail,
        category,
        status: "saved".into(),
        download_path: None,
        added_at: now_secs(),
    };
    items.push(item.clone());
    persist(path, &items)?;
    Ok(item)
}

/// Remove an item from the inbox. Downloaded files are never deleted.
pub fn remove_item(item_id: u64) -> Result<Vec<TsrInboxItem>, String> {
    let path = default_inbox_path()?;
    remove_item_at(&path, item_id)
}

pub fn remove_item_at(path: &Path, item_id: u64) -> Result<Vec<TsrInboxItem>, String> {
    let _lock = inbox_lock(path)?;
    let mut items = read_items(path)?;
    let before = items.len();
    items.retain(|x| x.item_id != item_id);
    if items.len() == before {
        return Err("Élément TSR introuvable.".into());
    }
    persist(path, &items)?;
    Ok(items)
}

fn has_expected_file_signature(path: &Path, extension: &str) -> Result<bool, String> {
    let mut file = File::open(path).map_err(|e| format!("Téléchargement illisible : {e}"))?;
    let mut header = [0u8; 8];
    let count = file.read(&mut header).map_err(|e| format!("Impossible de lire la signature du fichier : {e}"))?;
    let bytes = &header[..count];
    let valid = match extension {
        "zip" => bytes.starts_with(b"PK\\x03\\x04") || bytes.starts_with(b"PK\\x05\\x06") || bytes.starts_with(b"PK\\x07\\x08"),
        "package" => bytes.starts_with(b"DBPF"),
        "rar" => bytes.starts_with(b"Rar!\\x1A\\x07\\x00") || bytes.starts_with(b"Rar!\\x1A\\x07\\x01"),
        "7z" => bytes.starts_with(b"7z\\xBC\\xAF\\x27\\x1C"),
        _ => false,
    };
    Ok(valid)
}

/// Associate a completed browser download with a TSR item and copy the file
/// into the CC-Swiper managed Downloads folder.
#[allow(dead_code)]
pub fn mark_download(item_id: u64, file_path: String) -> Result<(), String> {
    let path = default_inbox_path()?;
    mark_download_at(&path, item_id, &file_path)
}

pub fn mark_download_at(path: &Path, item_id: u64, file_path: &str) -> Result<(), String> {
    let _lock = inbox_lock(path)?;
    let mut items = read_items(path)?;
    let index = items
        .iter()
        .position(|item| item.item_id == item_id)
        .ok_or("Élément TSR introuvable ; aucun fichier n'a été copié.")?;
    let source = PathBuf::from(file_path);
    if !source.is_file() {
        return Err("Le fichier téléchargé est introuvable.".into());
    }
    let extension = source
        .extension()
        .and_then(|value| value.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if !ALLOWED_EXTENSIONS.contains(&extension.as_str()) {
        return Err("Extension de fichier TSR non prise en charge.".into());
    }
    let metadata = fs::metadata(&source).map_err(|e| format!("Téléchargement illisible : {e}"))?;
    if metadata.len() == 0 {
        return Err("Le fichier téléchargé est vide.".into());
    }
    if metadata.len() > MAX_DOWNLOAD_BYTES {
        return Err("Le fichier téléchargé dépasse la taille maximale prise en charge.".into());
    }
    if !has_expected_file_signature(&source, &extension)? {
        return Err("Le contenu du fichier ne correspond pas à son extension ; copie refusée.".into());
    }
    let downloads_dir = path
        .parent()
        .ok_or("Invalid inbox directory")?
        .join("Downloads");
    fs::create_dir_all(&downloads_dir).map_err(|e| e.to_string())?;
    let filename = source.file_name().ok_or("Invalid downloaded filename")?;
    let mut destination = downloads_dir.join(filename);
    if destination.exists() {
        let stem = source
            .file_stem()
            .and_then(|v| v.to_str())
            .unwrap_or("tsr-download");
        let extension = source
            .extension()
            .and_then(|v| v.to_str())
            .unwrap_or("zip");
        let mut suffix = 1u32;
        loop {
            let candidate = downloads_dir.join(format!("{stem}-{item_id}-{suffix}.{extension}"));
            if !candidate.exists() {
                destination = candidate;
                break;
            }
            suffix += 1;
        }
    }
    fs::copy(&source, &destination)
        .map_err(|e| format!("Impossible de copier le téléchargement dans CC-Swiper : {e}"))?;
    let item = &mut items[index];
    item.download_path = Some(destination.to_string_lossy().into_owned());
    item.status = "downloaded".into();
    if let Err(error) = persist(path, &items) {
        // Do not leave an orphan copy when the queue could not be persisted.
        let _ = fs::remove_file(&destination);
        return Err(error);
    }
    Ok(())
}

pub fn list_inbox() -> Result<Vec<TsrInboxItem>, String> {
    let path = default_inbox_path()?;
    list_inbox_at(&path)
}

pub fn list_inbox_at(path: &Path) -> Result<Vec<TsrInboxItem>, String> {
    let _lock = inbox_lock(path)?;
    read_items(path)
}

/// Report whether the native host manifest files written by install-native-host.ps1 exist.
/// This is an installation check, not a live connection test.
pub fn bridge_status() -> BridgeStatus {
    let directory = std::env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .map(|p| p.join("CC-Swiper").join("native-host"));
    let native_host_manifest_found = directory
        .as_ref()
        .map(|dir| dir.join("chrome-host.json").is_file() || dir.join("firefox-host.json").is_file())
        .unwrap_or(false);
    BridgeStatus {
        native_host_manifest_found,
        manifest_directory: directory.map(|d| d.to_string_lossy().into_owned()),
    }
}

fn string_field(message: &Value, name: &str, max_len: usize) -> Result<Option<String>, String> {
    match message.get(name) {
        None | Some(Value::Null) => Ok(None),
        Some(Value::String(value)) => {
            let trimmed = value.trim();
            if trimmed.is_empty() {
                return Ok(None);
            }
            if trimmed.chars().count() > max_len {
                return Err(format!(
                    "Champ '{name}' trop long (limite {max_len} caractères)."
                ));
            }
            Ok(Some(trimmed.to_string()))
        }
        Some(_) => Err(format!("Champ '{name}' invalide : chaîne attendue.")),
    }
}

fn error(message: impl Into<String>) -> Value {
    json!({ "ok": false, "error": message.into() })
}

/// Validate and process a decoded Native Messaging JSON message against an inbox file.
pub fn process_native_message_with_inbox(path: &Path, message: &Value) -> Value {
    if !message.is_object() {
        return error("Le message natif doit être un objet JSON.");
    }
    let kind = match message.get("type") {
        Some(Value::String(value)) => value.as_str(),
        _ => return error("Type de message manquant ou invalide."),
    };
    match kind {
        "add_tsr_item" => {
            let url = match message.get("url") {
                Some(Value::String(value)) => value.trim(),
                _ => return error("Champ 'url' manquant ou invalide."),
            };
            if url.len() > MAX_URL_LENGTH {
                return error(format!(
                    "Champ 'url' trop long (limite {MAX_URL_LENGTH} caractères)."
                ));
            }
            if parse_tsr_url(url).is_none() {
                return error("URL TSR non reconnue.");
            }
            let fields = (
                string_field(message, "title", MAX_TITLE_LENGTH),
                string_field(message, "creator", MAX_CREATOR_LENGTH),
                string_field(message, "thumbnail", MAX_URL_LENGTH),
                string_field(message, "category", MAX_CATEGORY_LENGTH),
            );
            let (title, creator, thumbnail, category) = match fields {
                (Ok(t), Ok(c), Ok(th), Ok(cat)) => (t, c, th, cat),
                (Err(e), _, _, _) | (_, Err(e), _, _) | (_, _, Err(e), _) | (_, _, _, Err(e)) => {
                    return error(e)
                }
            };
            if let Some(thumb) = &thumbnail {
                if !is_http_url(thumb) {
                    return error("Champ 'thumbnail' invalide : URL http(s) attendue.");
                }
            }
            match enqueue_at(path, url, title, creator, thumbnail, category) {
                Ok(item) => json!({ "ok": true, "item": item }),
                Err(e) => error(e),
            }
        }
        "download_completed" => {
            let item_id = match message.get("itemId") {
                Some(value) => match value.as_u64() {
                    Some(id) if id > 0 => id,
                    _ => return error("Champ 'itemId' invalide : entier positif attendu."),
                },
                None => return error("Champ 'itemId' manquant."),
            };
            let file_path = match message.get("filePath") {
                Some(Value::String(value)) if !value.trim().is_empty() => value.trim(),
                _ => return error("Champ 'filePath' manquant ou invalide."),
            };
            if file_path.len() > MAX_PATH_LENGTH {
                return error("Champ 'filePath' trop long.");
            }
            match mark_download_at(path, item_id, file_path) {
                Ok(()) => json!({ "ok": true }),
                Err(e) => error(e),
            }
        }
        "list_tsr_items" => match list_inbox_at(path) {
            Ok(items) => json!({ "ok": true, "items": items }),
            Err(e) => error(e),
        },
        _ => error("Type de message non pris en charge."),
    }
}

#[allow(dead_code)]
pub fn process_native_message(message: &Value) -> Value {
    match default_inbox_path() {
        Ok(path) => process_native_message_with_inbox(&path, message),
        Err(e) => error(e),
    }
}

fn read_native_frame<R: Read>(input: &mut R) -> Result<Option<Vec<u8>>, String> {
    let mut header = [0u8; 4];
    match input.read_exact(&mut header) {
        Ok(()) => {}
        Err(e) if e.kind() == std::io::ErrorKind::UnexpectedEof => return Ok(None),
        Err(e) => return Err(e.to_string()),
    }
    let length = u32::from_le_bytes(header) as usize;
    if length == 0 {
        return Err("Empty native message".into());
    }
    if length > MAX_NATIVE_MESSAGE_BYTES {
        return Err(format!(
            "Native message too large ({length} bytes, limit {MAX_NATIVE_MESSAGE_BYTES})"
        ));
    }
    let mut body = vec![0u8; length];
    input.read_exact(&mut body).map_err(|e| e.to_string())?;
    Ok(Some(body))
}

fn write_native_frame<W: Write>(output: &mut W, response: &Value) -> Result<(), String> {
    let bytes = serde_json::to_vec(response).map_err(|e| e.to_string())?;
    if bytes.len() > MAX_NATIVE_MESSAGE_BYTES {
        return Err("Native response too large".into());
    }
    output
        .write_all(&(bytes.len() as u32).to_le_bytes())
        .map_err(|e| e.to_string())?;
    output.write_all(&bytes).map_err(|e| e.to_string())?;
    output.flush().map_err(|e| e.to_string())
}

/// Native Messaging loop over arbitrary streams (testable).
pub fn run_native_host_io<R: Read, W: Write>(
    input: &mut R,
    output: &mut W,
    inbox: &Path,
) -> Result<(), String> {
    loop {
        let body = match read_native_frame(input) {
            Ok(Some(body)) => body,
            Ok(None) => return Ok(()),
            Err(framing_error) => {
                // The stream cannot be resynchronised after a framing error.
                let _ = write_native_frame(
                    output,
                    &error(format!("Erreur de cadrage du message natif : {framing_error}")),
                );
                return Ok(());
            }
        };
        let response = match serde_json::from_slice::<Value>(&body) {
            Ok(message) => process_native_message_with_inbox(inbox, &message),
            Err(e) => error(format!("Message JSON illisible : {e}")),
        };
        write_native_frame(output, &response)?;
    }
}

// Native Messaging uses a 4-byte little-endian length prefix followed by JSON.
pub fn run_native_host() -> Result<(), String> {
    let inbox = default_inbox_path()?;
    let stdin = std::io::stdin();
    let stdout = std::io::stdout();
    let mut input = stdin.lock();
    let mut output = stdout.lock();
    run_native_host_io(&mut input, &mut output, &inbox)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashSet;
    use std::io::Cursor;
    use std::sync::Arc;
    use std::thread;

    fn temp_inbox() -> (tempfile::TempDir, PathBuf) {
        let dir = tempfile::tempdir().expect("temp dir");
        let path = dir.path().join("tsr-inbox.json");
        (dir, path)
    }

    fn frame(value: &Value) -> Vec<u8> {
        let bytes = serde_json::to_vec(value).unwrap();
        let mut out = (bytes.len() as u32).to_le_bytes().to_vec();
        out.extend_from_slice(&bytes);
        out
    }

    fn decode_frames(bytes: &[u8]) -> Vec<Value> {
        let mut frames = Vec::new();
        let mut offset = 0usize;
        while offset < bytes.len() {
            let length = u32::from_le_bytes(bytes[offset..offset + 4].try_into().unwrap()) as usize;
            offset += 4;
            let body = &bytes[offset..offset + length];
            frames.push(serde_json::from_slice(body).unwrap());
            offset += length;
        }
        frames
    }

    #[test]
    fn parses_modern_tsr_item_url() {
        let parsed = parse_tsr_url(
            "https://www.thesimsresource.com/downloads/details/category/sims4-clothing-female/title/example/id/123456/",
        )
        .unwrap();
        assert_eq!(parsed.0, 123456);
        assert!(parsed.1.ends_with("/id/123456"));
    }

    #[test]
    fn parses_urls_surrounded_by_copy_punctuation() {
        let parsed = parse_tsr_url("(https://thesimsresource.com/downloads/details/id/24680/),").unwrap();
        assert_eq!(parsed.0, 24680);
        assert_eq!(parse_tsr_url("«https://thesimsresource.com/itemId/42.»").unwrap().0, 42);
    }

    #[test]
    fn parses_query_fragment_and_default_ports() {
        assert_eq!(
            parse_tsr_url("https://www.thesimsresource.com/downloads/details/id/777/?utm_source=x#top")
                .unwrap()
                .0,
            777
        );
        assert_eq!(
            parse_tsr_url("http://www.thesimsresource.com:80/downloads/details/id/778/")
                .unwrap()
                .0,
            778
        );
        assert_eq!(
            parse_tsr_url("https://www.thesimsresource.com:443/itemId/779").unwrap().0,
            779
        );
    }

    #[test]
    fn accepts_apex_domain_uppercase_and_legacy_download_url() {
        assert_eq!(
            parse_tsr_url("HTTPS://THESIMSRESOURCE.COM/itemId/98765").unwrap().0,
            98765
        );
        assert_eq!(
            parse_tsr_url("https://thesimsresource.com/downloads/54321").unwrap().0,
            54321
        );
        let canonical = parse_tsr_url("https://thesimsresource.com/itemId/98765").unwrap().1;
        assert_eq!(canonical, "https://www.thesimsresource.com/downloads/details/id/98765");
    }

    #[test]
    fn rejects_non_tsr_and_malformed_urls() {
        for bad in [
            "https://example.com/id/123",
            "https://www.thesimsresource.com/",
            "https://evilthesimsresource.com/id/123",
            "https://thesimsresource.com.evil.example/id/123",
            "https://thesimsresource.com@evil.example/id/123",
            "https://www.thesimsresource.com:8443/id/123",
            "https://www.thesimsresource.com/downloads/details/id/abc",
            "https://www.thesimsresource.com/downloads/details/id/0",
            "https://www.thesimsresource.com/downloads/123abc",
            "https://example.com/?next=https://thesimsresource.com/id/123",
            "javascript:https://thesimsresource.com/id/123",
            "ftp://www.thesimsresource.com/id/123",
            "not a url",
        ] {
            assert!(parse_tsr_url(bad).is_none(), "should reject {bad}");
        }
    }

    #[test]
    fn enqueue_deduplicates_and_fills_missing_metadata() {
        let (_dir, path) = temp_inbox();
        let first = enqueue_at(
            &path,
            "https://www.thesimsresource.com/downloads/details/id/100/",
            None,
            None,
            None,
            None,
        )
        .unwrap();
        assert_eq!(first.status, "saved");
        assert!(first.added_at > 0);
        let second = enqueue_at(
            &path,
            "https://thesimsresource.com/itemId/100",
            Some("Titre".into()),
            Some("Créateur".into()),
            None,
            None,
        )
        .unwrap();
        assert_eq!(second.item_id, 100);
        assert_eq!(second.title.as_deref(), Some("Titre"));
        let items = list_inbox_at(&path).unwrap();
        assert_eq!(items.len(), 1);
        assert_eq!(items[0].title.as_deref(), Some("Titre"));
    }

    #[test]
    fn corrupted_inbox_is_preserved_and_reported() {
        let (_dir, path) = temp_inbox();
        fs::write(&path, b"{ this is not json").unwrap();
        let error = enqueue_at(&path, "https://thesimsresource.com/id/1", None, None, None, None)
            .unwrap_err();
        assert!(error.contains("illisible"), "unexpected error: {error}");
        assert_eq!(fs::read(&path).unwrap(), b"{ this is not json");
        assert!(list_inbox_at(&path).is_err());
    }

    #[test]
    fn concurrent_enqueue_does_not_lose_items() {
        let (_dir, path) = temp_inbox();
        let path = Arc::new(path);
        let mut handles = Vec::new();
        for id in 1..=8u64 {
            let path = Arc::clone(&path);
            handles.push(thread::spawn(move || {
                enqueue_at(
                    &path,
                    &format!("https://www.thesimsresource.com/downloads/details/id/{id}/"),
                    Some(format!("Item {id}")),
                    None,
                    None,
                    None,
                )
                .unwrap();
            }));
        }
        for handle in handles {
            handle.join().unwrap();
        }
        let items = list_inbox_at(&path).unwrap();
        assert_eq!(items.len(), 8);
        assert_eq!(items.iter().map(|i| i.item_id).collect::<HashSet<_>>().len(), 8);
    }

    #[test]
    fn mark_download_requires_existing_item_and_copies_file() {
        let (dir, path) = temp_inbox();
        let source_dir = dir.path().join("browser-downloads");
        fs::create_dir_all(&source_dir).unwrap();
        let source = source_dir.join("house.zip");
        fs::write(&source, b"PK\\x03\\x04zip-bytes").unwrap();

        let error = mark_download_at(&path, 55, source.to_str().unwrap()).unwrap_err();
        assert!(error.contains("introuvable"));
        assert!(!dir.path().join("Downloads").exists());

        enqueue_at(&path, "https://thesimsresource.com/id/55", None, None, None, None).unwrap();
        mark_download_at(&path, 55, source.to_str().unwrap()).unwrap();
        let items = list_inbox_at(&path).unwrap();
        assert_eq!(items[0].status, "downloaded");
        let copied = PathBuf::from(items[0].download_path.clone().unwrap());
        assert_eq!(fs::read(&copied).unwrap(), b"PK\\x03\\x04zip-bytes");
        assert!(copied.starts_with(dir.path().join("Downloads")));

        // A second copy with the same filename must not overwrite the first one.
        mark_download_at(&path, 55, source.to_str().unwrap()).unwrap();
        let second = list_inbox_at(&path).unwrap()[0].download_path.clone().unwrap();
        assert_ne!(PathBuf::from(&second), copied);
        assert!(copied.exists());
        assert_eq!(fs::read(&second).unwrap(), b"PK\\x03\\x04zip-bytes");
    }

    #[test]
    fn mark_download_rejects_html_disguised_as_zip() {
        let (dir, path) = temp_inbox();
        enqueue_at(&path, "https://thesimsresource.com/id/67", None, None, None, None).unwrap();
        let fake = dir.path().join("not-really.zip");
        fs::write(&fake, b"<!doctype html><title>Access denied</title>").unwrap();
        let error = mark_download_at(&path, 67, fake.to_str().unwrap()).unwrap_err();
        assert!(error.contains("ne correspond pas"));
        assert!(!dir.path().join("Downloads").exists());
    }

    #[test]
    fn mark_download_rejects_unsupported_empty_and_missing_files() {
        let (dir, path) = temp_inbox();
        enqueue_at(&path, "https://thesimsresource.com/id/66", None, None, None, None).unwrap();
        let script = dir.path().join("page.html");
        fs::write(&script, b"<html></html>").unwrap();
        assert!(mark_download_at(&path, 66, script.to_str().unwrap())
            .unwrap_err()
            .contains("Extension"));
        let empty = dir.path().join("empty.zip");
        fs::write(&empty, b"").unwrap();
        assert!(mark_download_at(&path, 66, empty.to_str().unwrap())
            .unwrap_err()
            .contains("vide"));
        assert!(mark_download_at(&path, 66, dir.path().join("missing.zip").to_str().unwrap())
            .unwrap_err()
            .contains("introuvable"));
        assert!(!dir.path().join("Downloads").exists());
    }

    #[test]
    fn remove_item_deletes_only_the_inbox_entry() {
        let (dir, path) = temp_inbox();
        enqueue_at(&path, "https://thesimsresource.com/id/70", None, None, None, None).unwrap();
        let download = dir.path().join("mod.zip");
        fs::write(&download, b"data").unwrap();
        mark_download_at(&path, 70, download.to_str().unwrap()).unwrap();
        let file_path = list_inbox_at(&path).unwrap()[0].download_path.clone().unwrap();
        let remaining = remove_item_at(&path, 70).unwrap();
        assert!(remaining.is_empty());
        assert!(PathBuf::from(file_path).exists());
        assert!(remove_item_at(&path, 70).unwrap_err().contains("introuvable"));
    }

    #[test]
    fn native_host_handles_malformed_json_and_continues() {
        let (_dir, path) = temp_inbox();
        let mut input = Cursor::new(Vec::new());
        let valid = frame(&json!({
            "type": "add_tsr_item",
            "url": "https://thesimsresource.com/downloads/details/id/321/",
            "title": "  Canapé  "
        }));
        input.get_mut().extend_from_slice(&valid);
        let broken = br#"{"type": "add_tsr_item", "#;
        input.get_mut().extend_from_slice(&(broken.len() as u32).to_le_bytes());
        input.get_mut().extend_from_slice(broken);
        input.get_mut().extend_from_slice(&frame(&json!({"type": "list_tsr_items"})));
        input.set_position(0);

        let mut output = Vec::new();
        run_native_host_io(&mut input, &mut output, &path).unwrap();
        let frames = decode_frames(&output);
        assert_eq!(frames.len(), 3);
        assert_eq!(frames[0]["ok"], true);
        assert_eq!(frames[0]["item"]["title"], "Canapé");
        assert_eq!(frames[1]["ok"], false);
        assert!(frames[1]["error"].as_str().unwrap().contains("JSON"));
        assert_eq!(frames[2]["ok"], true);
        assert_eq!(frames[2]["items"].as_array().unwrap().len(), 1);
    }

    #[test]
    fn native_host_reports_oversized_frames() {
        let (_dir, path) = temp_inbox();
        let mut input = Cursor::new(Vec::new());
        input.get_mut().extend_from_slice(&((MAX_NATIVE_MESSAGE_BYTES as u32) + 1).to_le_bytes());
        input.set_position(0);
        let mut output = Vec::new();
        run_native_host_io(&mut input, &mut output, &path).unwrap();
        let frames = decode_frames(&output);
        assert_eq!(frames.len(), 1);
        assert_eq!(frames[0]["ok"], false);
        assert!(frames[0]["error"].as_str().unwrap().contains("too large"));
    }

    #[test]
    fn native_host_rejects_invalid_messages() {
        let (dir, path) = temp_inbox();
        let cases = vec![
            (json!("not an object"), "objet"),
            (json!({"url": "https://thesimsresource.com/id/1"}), "Type"),
            (json!({"type": "unknown_kind"}), "non pris en charge"),
            (json!({"type": "add_tsr_item"}), "url"),
            (json!({"type": "add_tsr_item", "url": "https://example.com/id/1"}), "TSR"),
            (
                json!({"type": "add_tsr_item", "url": "https://thesimsresource.com/id/1", "title": 12}),
                "title",
            ),
            (
                json!({
                    "type": "add_tsr_item",
                    "url": "https://thesimsresource.com/id/1",
                    "thumbnail": "javascript:alert(1)"
                }),
                "thumbnail",
            ),
            (
                json!({"type": "add_tsr_item", "url": "https://thesimsresource.com/id/1", "title": "x".repeat(MAX_TITLE_LENGTH + 1)}),
                "trop long",
            ),
            (json!({"type": "download_completed", "filePath": "C:/a.zip"}), "itemId"),
            (
                json!({"type": "download_completed", "itemId": 0, "filePath": "C:/a.zip"}),
                "itemId",
            ),
            (
                json!({"type": "download_completed", "itemId": 5, "filePath": ""}),
                "filePath",
            ),
        ];
        for (message, expected) in cases {
            let response = process_native_message_with_inbox(&path, &message);
            assert_eq!(response["ok"], false, "message should fail: {message}");
            let error = response["error"].as_str().unwrap();
            assert!(
                error.contains(expected),
                "expected '{expected}' in '{error}' for {message}"
            );
        }
        let download_missing = process_native_message_with_inbox(
            &path,
            &json!({"type": "download_completed", "itemId": 9, "filePath": dir.path().join("x.zip").to_str().unwrap()}),
        );
        assert_eq!(download_missing["ok"], false);
    }

    #[test]
    fn native_host_round_trip_download_completed() {
        let (dir, path) = temp_inbox();
        let source = dir.path().join("cc.zip");
        fs::write(&source, b"payload").unwrap();
        let add = process_native_message_with_inbox(
            &path,
            &json!({"type": "add_tsr_item", "url": "https://thesimsresource.com/id/400"}),
        );
        assert_eq!(add["ok"], true);
        let done = process_native_message_with_inbox(
            &path,
            &json!({"type": "download_completed", "itemId": 400, "filePath": source.to_str().unwrap()}),
        );
        assert_eq!(done["ok"], true);
        let listed = process_native_message_with_inbox(&path, &json!({"type": "list_tsr_items"}));
        assert_eq!(listed["ok"], true);
        assert_eq!(listed["items"][0]["status"], "downloaded");
        assert_eq!(listed["items"][0]["itemId"], 400);
    }
}
