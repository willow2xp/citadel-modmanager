use crate::util::expand_home;
use std::fs;

// #[tauri::command]
// pub fn create_proj_dirs() -> Result<(), String> {
//     const PROJ_DIRS: [&str; 2] = [
//         "$HOME/.local/share/citadel_modmanager",
//         "$HOME/.config/citadel_modmanager",
//     ];

//     for path in PROJ_DIRS {
//         let create_me = match expand_home(path) {
//             Some(s) => &s.clone(),
//             None => path,
//         };

//         match fs::create_dir_all(create_me) {
//             Ok(_) => {}
//             Err(e) => {
//                 return Err(e.to_string());
//             }
//         }
//     }
//     Ok(())
// }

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

// simple config file check
#[tauri::command]
pub fn check_config_exists() -> bool {
    let mut found = false;
    const CONFIG_LOCATIONS: [&str; 3] = [
        "$HOME/.config/citadel_modmanager/config.toml",
        "$HOME/.citadel_modmanager/config.toml",
        "/etc/citadel_modmanager/config.toml",
    ];

    for path in CONFIG_LOCATIONS {
        found = check_path_exists(path);

        if found {
            return found;
        };
    }

    found
}
