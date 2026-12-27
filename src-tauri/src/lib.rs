mod filesystem;
mod network;
mod util;

use crate::filesystem::check_valid_deadlock_game_path;
use crate::network::search_gamebanana_mods;
use crate::util::{check_mods_enabled, convert_json_to_vec, try_disable_mods, try_enable_mods};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            check_valid_deadlock_game_path,
            check_mods_enabled,
            try_disable_mods,
            try_enable_mods,
            search_gamebanana_mods,
            convert_json_to_vec
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
