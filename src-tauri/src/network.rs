use serde_json::Value;

const DEADLOCK_GAME_ID: &str = "20948";

#[tauri::command]
pub async fn search_gamebanana_mods(query: &str, npage: &str) -> Result<Value, String> {
    // search the subfeed of a game
    let url = format!("https://gamebanana.com/apiv11/Game/{DEADLOCK_GAME_ID}/Subfeed");
    let params = [
        ("_nPage", npage),
        ("_sSort", "default"),
        ("_sName", query),
        ("_csvModelInclusions", "Mod"),
    ];

    // Directly search with Search API
    // let url = "https://gamebanana.com/apiv11/Util/Search/Results";
    // let params = [
    //     ("_sSearchString", query),
    //     ("_sModelName", "Mod"),
    //     ("_idGameRow", DEADLOCK_GAME_ID),
    //     ("_nPage", npage),
    //     ("_nPerpage", "24"),
    //     ("_csvFields", "name"),
    // ];

    let url = reqwest::Url::parse_with_params(&url, &params).map_err(|e| e.to_string())?;
    let res = reqwest::get(url).await.map_err(|e| e.to_string())?;

    let json = res
        .json::<serde_json::Value>()
        .await
        .map_err(|e| e.to_string())?;

    Ok(json)
}
