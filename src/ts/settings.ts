import { invoke } from "@tauri-apps/api/core";
import type { AppState } from "./appState";
import {
  getElement,
  setTheme,
  toggleNsfw,
  createPathInput,
  showSavedPath,
  showPage,
} from "./util";
import { store } from "./appState";
import { updateMessageLog } from "./statusbar";
import { toggleMods } from "./mods";

// setup settings menu
export async function setupSettingsMenu(state: AppState): Promise<void> {
  const toggleModsBtn = getElement<HTMLInputElement>("toggle-mods");

  // check the store for info, then just check the game files to see if mods are enabled.
  const mods_enabled_store_res = (await store.get("modsEnabled")) as boolean;
  if (mods_enabled_store_res === undefined) {
    toggleModsBtn.checked = await invoke<boolean>("check_mods_enabled", {
      path: (await store.get("gamePath")) as string,
    });
  } else {
    toggleModsBtn.checked = mods_enabled_store_res;
  }

  toggleModsBtn.addEventListener("change", async () => {
    const wanted = toggleModsBtn.checked;
    toggleModsBtn.disabled = false;

    if (!(await store.get<boolean>("validGamePath"))) {
      toggleModsBtn.checked = !wanted;
      toggleModsBtn.disabled = false;
      updateMessageLog(
        "Invalid game path, refusing to toggle mods.",
        "warning",
      );
      return;
    }

    toggleModsBtn.checked = wanted;
    toggleModsBtn.disabled = false;
    toggleMods(toggleModsBtn.checked, false);
  });

  // themes
  const themeChoice = getElement<HTMLInputElement>("toggle-theme");
  if ((await store.get("theme")) === "dark") {
    themeChoice.checked = true;
  }

  themeChoice.addEventListener("change", () => {
    if (themeChoice.checked) {
      setTheme("dark");
    } else {
      setTheme("light");
    }
  });

  // NSFW
  const hideNsfwBtn = getElement<HTMLInputElement>("toggle-nsfw");

  hideNsfwBtn.checked = (await store.get("hideNsfw")) as boolean;
  hideNsfwBtn.addEventListener("change", async () => {
    toggleNsfw(hideNsfwBtn.checked, state, true);
  });

  // Clear cache
  const clearCacheBtn = getElement<HTMLButtonElement>("clear-cache");
  clearCacheBtn.addEventListener("click", () => {
    localStorage.clear();
    updateMessageLog("Cleared cache.", "success");
  });

  // game path selecter
  const pathInput = createPathInput(
    "Deadlock game path",
    "settings-view-game-path-input",
  );

  const settingsView = getElement("settings-view");
  getElement("settings-view-game-input").append(pathInput);
  getElement("settings").addEventListener("click", () => {
    showSavedPath(pathInput.querySelector<HTMLInputElement>("input")!);
    showPage(settingsView);
  });
}
