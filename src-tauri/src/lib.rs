mod filesystem;
mod util;

use crate::filesystem::{check_config_exists, check_valid_deadlock_game_path};
use crate::util::{check_mods_enabled, try_disable_mods, try_enable_mods};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            check_config_exists,
            check_valid_deadlock_game_path,
            check_mods_enabled,
            try_disable_mods,
            try_enable_mods
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
