// Recolorer — port Rust de la logique DBPF / recoloring du projet CC-Swiper.
// Ce module reproduit fidèlement les fonctions de `assets/app.js` :
// - lecture de l'index DBPF (`readIndex`)
// - extraction des ressources (décompression deflate)
// - détection des swatches de couleurs Sims 4 (`0x00B2D882`)
// - application d'une couleur (tint image via le crate `image`, sinon
//   remplacement des triplets RGB)
// - reconstruction d'un package DBPF modifié (`buildModifiedPackage`)

use std::collections::HashMap;
use std::io::Read;

// ---------------------------------------------------------------------------
// Constantes (mêmes que dans app.js)
// ---------------------------------------------------------------------------

/// Type de ressource "swatch de couleur" des Sims 4
pub const TYPE_COLOR_SWATCH: u32 = 0x00B2D882;

const DBPF_MAGIC: &[u8; 4] = b"DBPF";
const COMPRESSION_DEFLATE: u16 = 0x5A42;

// ---------------------------------------------------------------------------
// Structures
// ---------------------------------------------------------------------------

/// Une entrée d'index DBPF
#[derive(Debug, Clone)]
pub struct DbfEntry {
    pub rtype: u32,
    pub group: u32,
    pub hi: u32,
    pub lo: u32,
    pub offset: u32,
    pub compressed_size: u32,
    pub uncompressed_size: u32,
    pub compression: u16,
    pub committed: u16,
    pub extended: bool,
}

/// Index DBPF complet (flags + constantes + entrées)
#[derive(Debug, Clone)]
pub struct DbfIndex {
    pub flags: u32,
    pub constants: HashMap<String, u32>,
    pub entries: Vec<DbfEntry>,
}

/// Swatch de couleur détectée dans un package
#[derive(Debug, Clone)]
pub struct Swatch {
    pub resource_id: String,
    pub rtype: u32,
    pub group: u32,
    pub instance: String,
    pub blob: Vec<u8>,
    pub original_color: Option<String>,
    pub current_color: Option<String>,
}

// ---------------------------------------------------------------------------
// Helpers hex
// ---------------------------------------------------------------------------

pub fn hex32(n: u32) -> String {
    format!("{:08X}", n)
}

pub fn instance_hex(hi: u32, lo: u32) -> String {
    format!("{}{}", hex32(hi), hex32(lo))
}

pub fn resource_id(rtype: u32, group: u32, instance: &str) -> String {
    format!("{}-{}-{}", hex32(rtype), hex32(group), instance)
}

// ---------------------------------------------------------------------------
// Lecture de l'index DBPF (port de readIndex)
// ---------------------------------------------------------------------------

fn read_u32_le(b: &[u8], off: usize) -> u32 {
    u32::from_le_bytes([b[off], b[off + 1], b[off + 2], b[off + 3]])
}

fn read_u16_le(b: &[u8], off: usize) -> u16 {
    u16::from_le_bytes([b[off], b[off + 1]])
}

fn bounds_check(buf: &[u8], p: usize, n: usize, msg: &str) -> Result<(), String> {
    if p.checked_add(n).map(|e| e > buf.len()).unwrap_or(true) {
        return Err(msg.to_string());
    }
    Ok(())
}

pub fn parse_dbf_index(data: &[u8]) -> Result<DbfIndex, String> {
    if data.len() < 96 {
        return Err("En-tête DBPF incomplet".to_string());
    }
    if data[0..4] != *DBPF_MAGIC {
        return Err("Ce fichier ne semble pas être un package DBPF valide".to_string());
    }
    let count = read_u32_le(data, 0x24);
    let short_offset = read_u32_le(data, 0x28);
    let index_size = read_u32_le(data, 0x2c);
    let mut index_offset = short_offset as usize;
    if index_offset == 0 {
        if data.len() < 48 {
            return Err("Index trop volumineux pour ce navigateur".to_string());
        }
        let long = u64::from_le_bytes([
            data[0x40], data[0x41], data[0x42], data[0x43],
            data[0x44], data[0x45], data[0x46], data[0x47],
        ]);
        if long > u64::from(u32::MAX) {
            return Err("Index trop volumineux pour ce navigateur".to_string());
        }
        index_offset = long as usize;
    }
    if count == 0 || index_size == 0 || index_offset < 96
        || index_offset.checked_add(index_size as usize).map(|e| e > data.len()).unwrap_or(true)
    {
        return Err("Index DBPF incohérent".to_string());
    }

    let index_buf = &data[index_offset..index_offset + index_size as usize];
    if index_buf.len() < 4 {
        return Err("Index vide".to_string());
    }
    let flags = read_u32_le(index_buf, 0);
    let mut p = 4usize;
    let mut constants: HashMap<String, u32> = HashMap::new();
    for (bit, name) in [(1u32, "type"), (2u32, "group"), (4u32, "hi")] {
        if flags & bit != 0 {
            bounds_check(index_buf, p, 4, "Index tronqué")?;
            constants.insert(name.to_string(), read_u32_le(index_buf, p));
            p += 4;
        }
    }

    let mut entries = Vec::with_capacity(count as usize);
    for _ in 0..count {
        let mut e = DbfEntry {
            rtype: 0,
            group: 0,
            hi: 0,
            lo: 0,
            offset: 0,
            compressed_size: 0,
            uncompressed_size: 0,
            compression: 0,
            committed: 0,
            extended: false,
        };
        for (_, name) in [(1u32, "type"), (2u32, "group"), (4u32, "hi")] {
            if let Some(&v) = constants.get(name) {
                match name {
                    "type" => e.rtype = v,
                    "group" => e.group = v,
                    _ => e.hi = v,
                }
            } else {
                bounds_check(index_buf, p, 4, "Entrées d'index tronquées")?;
                let v = read_u32_le(index_buf, p);
                p += 4;
                match name {
                    "type" => e.rtype = v,
                    "group" => e.group = v,
                    _ => e.hi = v,
                }
            }
        }
        bounds_check(index_buf, p, 16, "Entrée DBPF tronquée")?;
        e.lo = read_u32_le(index_buf, p);
        p += 4;
        e.offset = read_u32_le(index_buf, p);
        p += 4;
        let compressed = read_u32_le(index_buf, p);
        p += 4;
        e.compressed_size = compressed & 0x7FFF_FFFF;
        e.extended = (compressed & 0x8000_0000) != 0;
        e.uncompressed_size = read_u32_le(index_buf, p);
        p += 4;
        if e.extended {
            bounds_check(index_buf, p, 4, "Métadonnées de compression tronquées")?;
            e.compression = read_u16_le(index_buf, p);
            e.committed = read_u16_le(index_buf, p + 2);
            p += 4;
        }
        entries.push(e);
    }

    Ok(DbfIndex {
        flags,
        constants,
        entries,
    })
}

// ---------------------------------------------------------------------------
// Extraction des ressources
// ---------------------------------------------------------------------------

/// Retourne les octets bruts d'une ressource (sans décompression).
pub fn raw_resource_bytes(data: &[u8], entry: &DbfEntry) -> Result<Vec<u8>, String> {
    let start = entry.offset as usize;
    let end = start
        .checked_add(entry.compressed_size as usize)
        .ok_or_else(|| "Entrée DBPF hors limites".to_string())?;
    if end > data.len() {
        return Err("Entrée DBPF hors limites".to_string());
    }
    Ok(data[start..end].to_vec())
}

/// Décompresse une ressource selon son code de compression (0 = aucune,
/// 0x5A42 = deflate/zlib, comme `DecompressionStream('deflate')` en JS).
pub fn extract_resource_bytes(data: &[u8], entry: &DbfEntry) -> Result<Vec<u8>, String> {
    let raw = raw_resource_bytes(data, entry)?;
    if entry.compression == 0 {
        return Ok(raw);
    }
    if entry.compression != COMPRESSION_DEFLATE {
        return Err(format!(
            "Compression non prise en charge : 0x{:04X}",
            entry.compression
        ));
    }
    // 'deflate' (DecompressionStream) attend un flux zlib (RFC 1950) ;
    // on retombe sur le raw deflate si le flux est nu.
    let mut out = Vec::new();
    let mut decoder = flate2::read::ZlibDecoder::new(&raw[..]);
    if decoder.read_to_end(&mut out).is_err() {
        out.clear();
        let mut decoder = flate2::read::DeflateDecoder::new(&raw[..]);
        if decoder.read_to_end(&mut out).is_err() {
            return Err("Décompression échouée".to_string());
        }
    }
    Ok(out)
}

// ---------------------------------------------------------------------------
// Détection des swatches de couleurs
// ---------------------------------------------------------------------------

pub fn detect_color_from_bytes(bytes: &[u8]) -> Option<String> {
    if bytes.len() < 4 {
        return None;
    }
    // Look for the first meaningful non-black/non-white RGB triplet
    let limit = std::cmp::min(bytes.len() - 3, 128);
    for offset in 0..limit {
        let r = bytes[offset];
        let g = bytes[offset + 1];
        let b = bytes[offset + 2];
        // Skip black, white, and common null padding
        if (r == 0 && g == 0 && b == 0) || (r == 255 && g == 255 && b == 255) {
            continue;
        }
        if r > 240 && g > 240 && b > 240 {
            continue; // near-white
        }
        if r < 15 && g < 15 && b < 15 {
            continue; // near-black
        }
        return Some(format!("#{:02X}{:02X}{:02X}", r, g, b));
    }
    None
}

pub fn extract_color_swatches(data: &[u8]) -> Result<Vec<Swatch>, String> {
    let index = parse_dbf_index(data)?;
    let mut swatches = Vec::new();

    for entry in &index.entries {
        if entry.rtype == TYPE_COLOR_SWATCH && entry.compressed_size > 0 {
            let blob = extract_resource_bytes(data, entry)?;
            let color = detect_color_from_bytes(&blob);
            let instance = instance_hex(entry.hi, entry.lo);
            swatches.push(Swatch {
                resource_id: resource_id(entry.rtype, entry.group, &instance),
                rtype: entry.rtype,
                group: entry.group,
                instance,
                blob,
                original_color: color.clone(),
                current_color: color,
            });
        }
    }

    Ok(swatches)
}

// ---------------------------------------------------------------------------
// Application d'une couleur
// ---------------------------------------------------------------------------

pub fn mime_from_bytes(bytes: &[u8]) -> &'static str {
    if bytes.len() >= 3 && bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF {
        "image/jpeg"
    } else if bytes.len() >= 8
        && bytes[0] == 0x89
        && bytes[1] == 0x50
        && bytes[2] == 0x4E
        && bytes[3] == 0x47
    {
        "image/png"
    } else if bytes.len() >= 6 && &bytes[0..3] == b"GIF" {
        "image/gif"
    } else if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" {
        "image/webp"
    } else {
        "application/octet-stream"
    }
}

/// Port de `applyColorTintToImage` : multiplie chaque canal RGB par le
/// facteur r/g/b et ré-encodage en PNG.
pub fn apply_color_tint_to_image(blob: &[u8], r: u8, g: u8, b: u8) -> Vec<u8> {
    let img = match image::load_from_memory(blob) {
        Ok(i) => i,
        Err(_) => return blob.to_vec(),
    };
    let rgba = img.to_rgba8();
    let (width, height) = rgba.dimensions();

    let mut out = image::RgbaImage::new(width, height);
    for y in 0..height {
        for x in 0..width {
            let pixel = rgba.get_pixel(x, y);
            let nr = ((pixel[0] as u32 * r as u32 / 255).min(255)) as u8;
            let ng = ((pixel[1] as u32 * g as u32 / 255).min(255)) as u8;
            let nb = ((pixel[2] as u32 * b as u32 / 255).min(255)) as u8;
            out.put_pixel(x, y, image::Rgba([nr, ng, nb, pixel[3]]));
        }
    }

    let mut cursor = std::io::Cursor::new(Vec::new());
    let dyn_img = image::DynamicImage::ImageRgba8(out);
    match dyn_img.write_to(&mut cursor, image::ImageFormat::Png) {
        Ok(_) => cursor.into_inner(),
        Err(_) => blob.to_vec(),
    }
}

/// Port de `modifyColorBytes` : remplace toutes les triplets RGB
/// significatifs (non noir/blanc) par la nouvelle couleur.
pub fn modify_color_bytes(blob: &[u8], r: u8, g: u8, b: u8) -> Vec<u8> {
    let mut modified = blob.to_vec();
    let mut replaced = false;
    // for (let i = 0; i < modified.length - 2; i++)
    let limit = modified.len().saturating_sub(2);
    for i in 0..limit {
        let cr = modified[i];
        let cg = modified[i + 1];
        let cb = modified[i + 2];
        if (cr == 0 && cg == 0 && cb == 0) || (cr == 255 && cg == 255 && cb == 255) {
            continue;
        }
        if cr > 240 && cg > 240 && cb > 240 {
            continue; // near-white
        }
        if cr < 15 && cg < 15 && cb < 15 {
            continue; // near-black
        }
        modified[i] = r;
        modified[i + 1] = g;
        modified[i + 2] = b;
        replaced = true;
    }
    if !replaced && modified.len() >= 3 {
        modified[0] = r;
        modified[1] = g;
        modified[2] = b;
    }
    modified
}

/// Applique une couleur (hex `#RRGGBB`) au blob d'un swatch.
pub fn apply_color_to_blob(blob: &[u8], color_hex: &str) -> Result<Vec<u8>, String> {
    let rgb = parse_hex_color(color_hex)?;
    if mime_from_bytes(blob).starts_with("image/") {
        Ok(apply_color_tint_to_image(blob, rgb.0, rgb.1, rgb.2))
    } else {
        Ok(modify_color_bytes(blob, rgb.0, rgb.1, rgb.2))
    }
}

pub fn parse_hex_color(color_hex: &str) -> Result<(u8, u8, u8), String> {
    let hex = color_hex.trim_start_matches('#');
    if hex.len() != 6 {
        return Err(format!("Couleur invalide (attendu #RRGGBB) : {}", color_hex));
    }
    let r = u8::from_str_radix(&hex[0..2], 16)
        .map_err(|_| format!("Couleur invalide (rouge) : {}", color_hex))?;
    let g = u8::from_str_radix(&hex[2..4], 16)
        .map_err(|_| format!("Couleur invalide (vert) : {}", color_hex))?;
    let b = u8::from_str_radix(&hex[4..6], 16)
        .map_err(|_| format!("Couleur invalide (bleu) : {}", color_hex))?;
    Ok((r, g, b))
}

// ---------------------------------------------------------------------------
// Reconstruction du package modifié (port de buildModifiedPackage)
// ---------------------------------------------------------------------------

/// Construit un nouveau package DBPF où les ressources dont l'identifiant
/// est présent dans `modified` (map identifiant -> nouveaux octets) sont
/// remplacées.
pub fn build_modified_package(
    original_data: &[u8],
    modified: &HashMap<String, Vec<u8>>,
) -> Result<Vec<u8>, String> {
    let index = parse_dbf_index(original_data)?;
    let count = index.entries.len() as u32;

    // Construit la liste des ressources (entrée + données + is_modified)
    let mut resources: Vec<(DbfEntry, Vec<u8>, bool)> = Vec::new();
    for entry in &index.entries {
        let instance = instance_hex(entry.hi, entry.lo);
        let rid = resource_id(entry.rtype, entry.group, &instance);
        if let Some(data) = modified.get(&rid) {
            resources.push((entry.clone(), data.clone(), true));
        } else {
            // Données brutes conservées telles quelles (compression conservée)
            let raw = raw_resource_bytes(original_data, entry)?;
            resources.push((entry.clone(), raw, false));
        }
    }

    // Construit le payload d'index (flags + entrées)
    let mut index_payload: Vec<u8> = Vec::new();
    index_payload.extend_from_slice(&index.flags.to_le_bytes());
    let mut data_cursor: u32 = 96; // header de 96 octets
    let mut parts: Vec<Vec<u8>> = Vec::new();

    for (entry, data, is_modified) in &resources {
        // Type, group, hi (skip si constante)
        for (_, name) in [(1u32, "type"), (2u32, "group"), (4u32, "hi")] {
            if !index.constants.contains_key(name) {
                let val = match name {
                    "type" => entry.rtype,
                    "group" => entry.group,
                    _ => entry.hi,
                };
                index_payload.extend_from_slice(&val.to_le_bytes());
            }
        }
        // lo
        index_payload.extend_from_slice(&entry.lo.to_le_bytes());
        // offset
        index_payload.extend_from_slice(&data_cursor.to_le_bytes());
        let data_len = data.len() as u32;
        // Pour les ressources modifiées : non compressées
        // Pour les non modifiées : conserver les drapeaux de compression
        let comp_flag: u32 = if *is_modified {
            0
        } else if entry.extended {
            0x8000_0000
        } else {
            0
        };
        // compressed size + extended flag
        index_payload.extend_from_slice(&(data_len | comp_flag).to_le_bytes());
        // uncompressed size
        index_payload.extend_from_slice(&data_len.to_le_bytes());
        // métadonnées de compression uniquement si extended et non modifiée
        if entry.extended && !*is_modified {
            index_payload.extend_from_slice(&entry.compression.to_le_bytes());
            index_payload.extend_from_slice(&entry.committed.to_le_bytes());
        }

        parts.push(data.clone());
        data_cursor = data_cursor.wrapping_add(data_len);
    }

    // Header : count, short offset (0x60 = 96), taille de l'index
    let mut header = original_data[0..96].to_vec();
    header[0x24..0x28].copy_from_slice(&count.to_le_bytes());
    header[0x28..0x2c].copy_from_slice(&96u32.to_le_bytes());
    header[0x2c..0x30].copy_from_slice(&(index_payload.len() as u32).to_le_bytes());

    // Concatène header + index + ressources
    let total_size = header.len() + index_payload.len()
        + parts.iter().map(|p| p.len()).sum::<usize>();
    let mut result = Vec::with_capacity(total_size);
    result.extend_from_slice(&header);
    result.extend_from_slice(&index_payload);
    for part in &parts {
        result.extend_from_slice(part);
    }

    Ok(result)
}

// ---------------------------------------------------------------------------
// Tests unitaires
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hex32_formats() {
        assert_eq!(hex32(0xAB), "000000AB");
        assert_eq!(instance_hex(1, 2), "0000000100000002");
    }

    #[test]
    fn resource_id_builds() {
        assert_eq!(resource_id(0x00B2D882, 0x1234, "AABBCCDD"), "00B2D882-00001234-AABBCCDD");
    }

    #[test]
    fn detect_color_finds_first_meaningful_triplet() {
        let bytes = [10u8, 20, 30, 1, 2, 3];
        assert_eq!(detect_color_from_bytes(&bytes), Some("#0A141E".to_string()));
    }

    #[test]
    fn detect_color_skips_black_and_white() {
        let bytes = [0u8, 0, 0, 0];
        assert_eq!(detect_color_from_bytes(&bytes), None);
    }

    #[test]
    fn modify_color_bytes_replaces_all_significant_triplets() {
        // fenêtres noir ignorées, (16,32,48) significative → remplacée
        let bytes = [16u8, 32, 48, 0, 0, 0, 0, 0, 0];
        let out = modify_color_bytes(&bytes, 9, 8, 7);
        assert_eq!(&out[..3], &[9, 8, 7]);
        // les fenêtres noires restent inchangées
        assert_eq!(&out[3..], &[0, 0, 0, 0, 0, 0]);
    }

    #[test]
    fn parse_hex_color_valid() {
        assert_eq!(parse_hex_color("#FF0000").unwrap(), (255, 0, 0));
        assert!(parse_hex_color("FF00").is_err());
    }

    #[test]
    fn parse_hex_color_invalid() {
        assert!(parse_hex_color("zzzzzz").is_err());
    }

    #[test]
    fn mime_detection() {
        assert_eq!(mime_from_bytes(&[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), "image/png");
        assert_eq!(mime_from_bytes(&[0, 0, 0]), "application/octet-stream");
    }
}
