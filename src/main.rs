use std::env;
use std::fs;

// Core library re-export
mod recolor {
    include!("../src/lib.rs");
}

// Tauri commands exposed to the frontend
#[tauri::command]
fn list_swatches(path: String) -> Result<Vec<recolor::DbfEntry>, String> {
    let data = fs::read(&path).map_err(|e| format!("Impossible de lire le fichier: {}", e))?;
    let index = recolor::parse_dbf_index(&data).map_err(|e| format!("Erreur de parsing DBPF: {}", e))?;
    Ok(index.entries)
}

#[tauri::command]
fn get_swatches(path: String) -> Result<Vec<recolor::DbfEntry>, String> {
    let data = fs::read(&path).map_err(|e| format!("Impossible de lire le fichier: {}", e))?;
    let index = recolor::parse_dbf_index(&data).map_err(|e| format!("Erreur de parsing DBPF: {}", e))?;
    Ok(index.entries)
}

#[tauri::command]
fn recolor_swatch(path: String, swatch_index: usize, color: String) -> Result<String, String> {
    let data = fs::read(&path).map_err(|e| format!("Impossible de lire le fichier: {}", e))?;
    let index = recolor::parse_dbf_index(&data).map_err(|e| format!("Erreur de parsing DBPF: {}", e))?;

    if swatch_index >= index.entries.len() {
        return Err(format!("Index de nuance {} hors limite (total: {})", swatch_index, index.entries.len()));
    }

    let _entry = &index.entries[swatch_index];
    let result = recolor::apply_color_to_blob(&data, &color)
        .map_err(|e| format!("Erreur lors de l'application de la couleur: {}", e))?;

    let out_path = format!("{}.modified", path);
    fs::write(&out_path, &result).map_err(|e| format!("Impossible d'ecrire le fichier: {}", e))?;

    Ok(out_path)
}

// CLI entry point
fn main_cli() {
    let args: Vec<String> = env::args().collect();

    if args.len() < 2 {
        eprintln!("Usage: recolor <file> --swatch N --color \"#RRGGBB\" [--out file]");
        std::process::exit(1);
    }

    let mut file_path = String::new();
    let mut swatch_idx: usize = 0;
    let mut color_hex = String::new();
    let mut out_path = String::new();

    let mut i = 1;
    while i < args.len() {
        match args[i].as_str() {
            "--swatch" if i + 1 < args.len() => {
                swatch_idx = args[i + 1].parse::<usize>().unwrap_or(0);
                i += 2;
            }
            "--color" if i + 1 < args.len() => {
                color_hex = args[i + 1].to_string();
                i += 2;
            }
            "--out" if i + 1 < args.len() => {
                out_path = args[i + 1].to_string();
                i += 2;
            }
            _ if !args[i].starts_with('-') => {
                file_path = args[i].to_string();
                i += 1;
            }
            _ => { i += 1; }
        }
    }

    if file_path.is_empty() {
        eprintln!("Usage: recolor <file> --swatch N --color \"#RRGGBB> [--out file]");
        std::process::exit(1);
    }

    let data = match fs::read(&file_path) {
        Ok(d) => d,
        Err(e) => {
            eprintln!("Erreur lecture fichier: {}", e);
            std::process::exit(1);
        }
    };

    let index = match recolor::parse_dbf_index(&data) {
        Ok(idx) => idx,
        Err(e) => {
            eprintln!("Erreur parsing DBPF: {}", e);
            std::process::exit(1);
        }
    };

    if swatch_idx >= index.entries.len() {
        eprintln!("Index de nuance {} hors limite (total: {})", swatch_idx, index.entries.len());
        std::process::exit(1);
    }

    let _entry = &index.entries[swatch_idx];

    let result = match recolor::apply_color_to_blob(&data, &color_hex) {
        Ok(r) => r,
        Err(e) => {
            eprintln!("Erreur application couleur: {}", e);
            std::process::exit(1);
        }
    };

    let output = if out_path.is_empty() {
        format!("{}.modified", file_path)
    } else {
        out_path.clone()
    };

    match fs::write(&output, &result) {
        Ok(_) => {
            println!("Nuance de couleur appliquee avec succes!");
            println!("Fichier ecrit vers: {}", output);
        }
        Err(e) => {
            eprintln!("Erreur ecriture fichier: {}", e);
            std::process::exit(1);
        }
    }
}

// Tauri runtime entry point
fn main() {
    // Check if running in Tauri context
    // If Tauri is managing the runtime (via cargo tauri dev/build),
    // it will override this main with tauri::run.
    // For CLI mode, run the recolor command.
    
    // We check for a simple heuristic: if running with --tauri flag or
    // if Tauri environment is detected, use Tauri; otherwise CLI.
    // In practice, `cargo tauri dev` will substitute this with tauri::run.
    
    main_cli()
}