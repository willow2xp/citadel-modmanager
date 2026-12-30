// this file is for "unavoidable" global vars (i could put them in AppState but this is easier for now.)
//
import { LazyStore } from "@tauri-apps/plugin-store";

// store
export const store = new LazyStore("settings.json");

// message log
export const messageLog = document.createElement("p") as HTMLParagraphElement;
messageLog.id = "message-log";
messageLog.classList.add(".message-bar-item");

export type AppState = {
  modsViewPageCounter: number;
  modsViewLastPage: boolean;
  modsViewLastSearch: String;
  modsViewHideNsfw: boolean;
};
