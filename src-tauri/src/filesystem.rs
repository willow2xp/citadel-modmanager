use crate::util::expand_home;
use std::fs;

#[tauri::command]
pub fn check_path_exists(path: &str) -> bool {
    let check_me = match expand_home(path) {
        Some(s) => &s.clone(),
        None => path,
    };

    match fs::exists(&check_me) {
        Ok(b) => b,
        Err(_) => false,
    }
}

// just check for gameinfo.gi
// if a use goes through the effort to fake a deadlock game path that's on them
#[tauri::command]
pub fn check_valid_deadlock_game_path(path: &str) -> bool {
    if !check_path_exists(&format!("{}/game/citadel/gameinfo.gi", path)) {
        return false;
    };

    true
}
