import type { AppState } from "./appState";
import { store, messageLog } from "./appState";
import { toggleMods } from "./mods";
import { getElement, toggleNsfw, setTheme, showPage } from "./util";
import { setupSettingsMenu } from "./settings";
import { setupSearchMenu } from "./search";
import { updateMessageLog, updateStatusBar } from "./statusbar";
import { setupFirstRun } from "./firstRun";

// on page load
document.addEventListener("DOMContentLoaded", async () => {
  const searchView = getElement("search-view");
  messageLog.id = "message-log";
  messageLog.classList.add("status-bar-item");

  const state: AppState = {
    modsViewLastPage: true,
    modsViewPageCounter: 1,
    modsViewLastSearch: "",
    modsViewHideNsfw: true,
  };

  toggleMods((await store.get("modsEnabled")) ?? true, true);
  toggleNsfw((await store.get("hideNsfw")) ?? true, state, false);
  setTheme((await store.get("theme")) ?? "light");
  showPage(searchView);

  setupFirstRun(state);
  setupSettingsMenu(state);
  setupSearchMenu(state);
  updateStatusBar();

  updateMessageLog("Welcome to Citadel Modmanager :)", "success");
});
