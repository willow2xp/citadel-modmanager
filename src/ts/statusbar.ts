import { invoke } from "@tauri-apps/api/core";
import { getElement } from "./util";
import { store } from "./appState";
import { messageLog } from "./appState";

export function updateMessageLog(msg: string, logLevel: string): void {
  const messageLog = getElement<HTMLParagraphElement>("message-log");
  messageLog.textContent = msg;
  messageLog.dataset.status = logLevel;
}

export async function updateStatusBar(): Promise<void> {
  const statusBar = getElement("status-bar");
  const gamePathValid = await statusBarGamePath();
  const modsEnabled = await statusBarModsEnabled();
  const nsfwHidden = await statusBarNsfwHidden();

  statusBar.replaceChildren(gamePathValid, modsEnabled, nsfwHidden, messageLog);
}

async function statusBarGamePath(): Promise<HTMLElement> {
  const exists = await invoke<boolean>("check_valid_deadlock_game_path", {
    path: (await store.get("gamePath")) as string,
  });

  await store.set("validGamePath", exists);
  return createStatusBarItem(
    "status-bar-game-path",
    "status-bar-item",
    exists,
    false,
    "Invalid game path!",
    "Valid game path!",
    "",
    true,
  );
}

async function statusBarNsfwHidden(): Promise<HTMLElement> {
  return createStatusBarItem(
    "status-bar-nsfw-hidden",
    "status-bar-item",
    (await store.get("hideNsfw")) as boolean,
    false,
    "NSFW is not hidden",
    "NSFW is hidden",
    "",
    true,
  );
}

async function statusBarModsEnabled(): Promise<HTMLElement> {
  if (!(await store.get("validGamePath")) as boolean) {
    return createStatusBarItem(
      "status-bar-mods-enabled",
      "status-bar-item",
      false,
      true,
      "",
      "",
      "Unknown mod status!",
      true,
    );
  }

  const exists = await invoke<boolean>("check_mods_enabled", {
    path: (await store.get("gamePath")) as string,
  });

  await store.set("modsEnabled", exists);
  return createStatusBarItem(
    "status-bar-mods-enabled",
    "status-bar-item",
    exists,
    false,
    "Mods are not enabled!",
    "Mods are enabled!",
    "",
    true,
  );
}

function createStatusBarItem(
  id: string,
  clas: string,
  exists: boolean,
  warn: boolean,
  errorMsg: string,
  successMsg: string,
  warnMsg: string,
  icon: boolean,
): HTMLElement {
  const p = document.createElement("p");
  const img = document.createElement("img");

  // img setup
  img.width = 16;
  img.height = 16;

  // p setup
  p.id = id;
  p.classList.add(clas);

  if (warn) {
    p.dataset.status = "warning";
    p.textContent = warnMsg;

    img.src = "/icons/warn.svg";
    img.alt = "warn";
  } else if (exists) {
    // p options
    p.dataset.status = "success";
    p.textContent = successMsg;

    // img options
    img.src = "/icons/check.svg";
    img.alt = "success";
  } else {
    // p options
    p.dataset.status = "error";
    p.textContent = errorMsg;

    // img options
    img.src = "/icons/error.svg";
    img.alt = "error";
  }

  // append
  if (icon) {
    p.prepend(img);
  }
  return p;
}
