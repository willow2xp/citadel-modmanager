use crate::util::convert_json_to_vec;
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

    //Directly search with Search API
    // let url = "https://gamebanana.com/apiv11/Util/Search/Results";
    // let params = [
    //     ("_sSearchString", query),
    //     ("_sModelName", "Mod"),
    //     ("_idGameRow", DEADLOCK_GAME_ID),
    //     ("_nPage", npage),
    //     ("_nPerpage", "50"),
    // ];

    let url = reqwest::Url::parse_with_params(&url, &params).map_err(|e| e.to_string())?;
    let res = reqwest::get(url).await.map_err(|e| e.to_string())?;

    let json = res
        .json::<serde_json::Value>()
        .await
        .map_err(|e| e.to_string())?;

    Ok(json)
}

// manually paginate gamebanana api by requesting multiple times to fill nperpage
#[tauri::command]
pub async fn search_gamebanana_page(
    query: &str,
    page: usize,
    hide_nsfw: bool,
    nperpage: usize,
) -> Result<(Vec<(String, String, String, String, String)>, bool), String> {
    let start = page.saturating_sub(1) * nperpage;
    let end = start + nperpage;
    let mut mods = Vec::new();
    let mut npage = 1;

    while mods.len() <= end {
        let data = search_gamebanana_mods(query, &npage.to_string()).await?;
        let is_complete = data["_aMetadata"]["_bIsComplete"].as_bool().unwrap_or(true);
        let is_empty = data["_aRecords"].as_array().map_or(true, |a| a.is_empty());

        mods.extend(convert_json_to_vec(data, hide_nsfw));

        if is_complete || is_empty {
            break;
        }
        npage += 1;
    }

    let has_next = mods.len() > end;

    // don't take overflow
    let page_mods = mods.into_iter().skip(start).take(nperpage).collect();

    Ok((page_mods, has_next))
}
