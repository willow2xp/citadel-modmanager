use homedir::my_home;
use std::fs;
use std::io;

// search paths string snippet
const SEARCH_PATHS: &str = r#"SearchPaths
    {
        Game_UILanguage		citadel_*LANGUAGE*
        Game_LowViolence	citadel_lv
        Mod					citadel
        Write				citadel
        Game				citadel/addons
        Game				citadel
        Mod					core
        Write				core
        Game				core
        AddonRoot			citadel_addons
        OfficialAddonRoot	citadel_community_addons
    }"#;

// addon config snippet
const ADDON_CONFIG: &str = r#"
	AddonConfig
	{
		"UseOfficialAddons" "1"
	}"#;

// read gameinfo.gi to see if mods are enabled or not
#[tauri::command]
pub fn check_mods_enabled(path: &str) -> bool {
    let gameinfo_gi_file = format!("{path}/game/citadel/gameinfo.gi");
    let Ok(gameinfo_gi_text) = fs::read_to_string(&gameinfo_gi_file) else {
        return false;
    };

    // if the text has this, we already have mods enabled
    if gameinfo_gi_text.contains("citadel/addons") {
        true
    } else {
        false
    }
}
// simple expand home
pub fn expand_home(str: &str) -> Option<String> {
    if let Ok(Some(home_path)) = my_home() {
        let home_str: String = home_path.to_string_lossy().into_owned();
        return Some(str.replace("$HOME", &home_str));
    }
    None
}

// replace gameinfo.gi with gameinfo.gi.bak to disable mods
pub fn disable_mods(game_path: &str) -> io::Result<bool> {
    let gameinfo_gi_file = format!("{game_path}/game/citadel/gameinfo.gi");
    let gameinfo_gi_bak_file = format!("{game_path}/game/citadel/gameinfo.gi.bak");

    if !check_mods_enabled(game_path) {
        return Ok(true);
    }

    match std::fs::exists(&gameinfo_gi_bak_file) {
        Ok(_) => {
            std::fs::copy(&gameinfo_gi_bak_file, &gameinfo_gi_file)?;
            Ok(true)
        }
        Err(e) => Err(e),
    }
}

// enable mods in the deadlock gameinfo.gi
fn enable_mods(game_path: &str) -> io::Result<bool> {
    // get the vdf text from gameinfo.gi
    let gameinfo_gi_file = format!("{game_path}/game/citadel/gameinfo.gi");
    let mut gameinfo_gi_text = fs::read_to_string(&gameinfo_gi_file)?;

    // check if mods are already enabled
    if check_mods_enabled(game_path) {
        return Ok(true);
    }

    // make error a variable for cleaner code
    let invaid_data_error = || io::Error::from(io::ErrorKind::InvalidData);

    // magic parsing stuff i found online
    if let Some(start) = gameinfo_gi_text.find("SearchPaths") {
        let end = start
            + gameinfo_gi_text[start..]
                .find('}')
                .ok_or_else(invaid_data_error)?
            + 1;
        gameinfo_gi_text.replace_range(start..end, SEARCH_PATHS);
    } else {
        let start = gameinfo_gi_text
            .find("FileSystem")
            .ok_or_else(invaid_data_error)?;
        let open = start
            + gameinfo_gi_text[start..]
                .find('{')
                .ok_or_else(invaid_data_error)?
            + 1;
        gameinfo_gi_text.insert_str(open, &format!("\n\t\t{SEARCH_PATHS}"));
    }
    // same thing
    let start = gameinfo_gi_text
        .find("OfficialAddonRoot")
        .ok_or_else(invaid_data_error)?;
    let (end, _) = gameinfo_gi_text[start..]
        .match_indices('}')
        .nth(1)
        .ok_or_else(invaid_data_error)?;
    gameinfo_gi_text.insert_str(start + end + 1, ADDON_CONFIG);

    // rewrite the file, and make a backup
    fs::create_dir_all(format!("{game_path}/game/citadel/addons"))?;
    fs::copy(&gameinfo_gi_file, format!("{gameinfo_gi_file}.bak"))?;
    fs::write(&gameinfo_gi_file, gameinfo_gi_text)?;
    Ok(true)
}

#[tauri::command]
pub fn try_enable_mods(path: &str) -> bool {
    enable_mods(path).is_ok()
}

#[tauri::command]
pub fn try_disable_mods(path: &str) -> bool {
    disable_mods(path).is_ok()
}

// #[tauri::command]
// pub fn is_first_run() -> bool {
//     let mut first_run_count: usize = 0;

//     const PROJ_DIRS: [&str; 2] = [
//         "$HOME/.local/share/citadel_modmanager",
//         "$HOME/.config/citadel_modmanager",
//     ];

//     for path in PROJ_DIRS {
//         let check_me = match expand_home(path) {
//             Some(s) => &s.clone(),
//             None => path,
//         };

//         // inc num of matches
//         match fs::exists(&check_me) {
//             Ok(b) => {
//                 if b {
//                     first_run_count += 1
//                 }
//             }
//             Err(_) => {}
//         };
//     }

//     // check matches
//     if first_run_count == PROJ_DIRS.len() {
//         return false;
//     }
//     true
// }
