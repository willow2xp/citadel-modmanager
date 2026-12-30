import { invoke } from "@tauri-apps/api/core";
import { updateMessageLog, updateStatusBar } from "./statusbar";
import { store } from "./appState";
import { getElement } from "./util";

// toggle mods on and off in the game folder
export async function toggleMods(
  enable: boolean,
  button: boolean,
): Promise<void> {
  const toggleModsBtn = getElement<HTMLInputElement>("toggle-mods");

  if (button) {
    toggleModsBtn.checked = enable;
    return;
  }

  if (enable) {
    const res = await invoke<boolean>("try_enable_mods", {
      path: await store.get<string>("gamePath"),
    });

    if (!res) {
      updateMessageLog("Failed to enable mods.", "error");
    }

    await store.set("modsEnabled", true);
    updateMessageLog("Successfully enabled mods.", "success");
  } else {
    const res = await invoke<boolean>("try_disable_mods", {
      path: await store.get<string>("gamePath"),
    });

    if (!res) {
      updateMessageLog("Failed to disable mods.", "error");
    }

    await store.set("modsEnabled", false);
    updateMessageLog("Successfully disabled mods.", "success");
  }

  updateStatusBar();
}
