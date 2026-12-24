import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { LazyStore } from "@tauri-apps/plugin-store";

// helper functions i found online for typescript, idk if its good practice
function getElement<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`missing element: #${id}`);
  return element as T;
}
function cloneTemplate(id: string): HTMLElement {
  const template = getElement<HTMLTemplateElement>(id);
  return template.content.firstElementChild!.cloneNode(true) as HTMLElement;
}

// global variables
const store = new LazyStore("settings.json");
const firstRunModal = getElement<HTMLDialogElement>("first-run-modal");
const searchView = getElement("search-view");
const settingsView = getElement("settings-view");
const sidebar = getElement("sidebar");
const themeChoice = getElement<HTMLInputElement>("toggle-theme");
const statusBar = getElement("status-bar");
const toggleModsBtn = getElement<HTMLInputElement>("toggle-mods");
const messageLog = document.createElement("p") as HTMLParagraphElement;
messageLog.id = "message-log";
messageLog.classList.add("status-bar-item");

function updateMessageLog(msg: string, logLevel: string): void {
  messageLog.textContent = msg;
  messageLog.dataset.status = logLevel;
}

// set the theme in localstorage and document
async function setTheme(theme: string): Promise<void> {
  document.documentElement.dataset.theme = theme;
  themeChoice.value = theme;
  await store.set("theme", theme);
}

// hide other pages and show a page
function showPage(page: HTMLElement): void {
  searchView.hidden = true;
  settingsView.hidden = true;

  page.hidden = false;
  sidebar.classList.remove("open");
  page.focus();
}

// set an inputs value to the game path
async function showSavedPath(input: HTMLInputElement): Promise<void> {
  input.value = (await store.get<string>("gamePath")) as string;
}

// write the game path to the store
async function saveGamePath(path: string): Promise<void> {
  if (!path) return;

  // if we are in the first run, we will just not let them submit it
  if (
    !(await invoke<boolean>("check_valid_deadlock_game_path", {
      path: path,
    })) &&
    firstRunModal.open
  ) {
    const p = firstRunModal.querySelector("p")! as HTMLElement;
    p.textContent = "Invalid game path.";
    return;
  }

  // if we aren't in the first run, let them submit it and let the status bar tell them
  await store.set("gamePath", path);
  updateStatusBar();
  firstRunModal.close();
}

// this function takes a placeholder string, and an id for an input field
// takes the game path input template and appends a listener and id to it and returns the template
function createPathInput(placeholder: string, id: string): HTMLElement {
  const element = cloneTemplate("path-input-template");
  const input = element.querySelector<HTMLInputElement>("input")!;
  const button = element.querySelector<HTMLButtonElement>("button")!;

  input.id = id;
  input.placeholder = placeholder;
  showSavedPath(input);

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") saveGamePath(input.value);
  });

  button.addEventListener("click", async () => {
    const selected = await open({ multiple: false, directory: true });
    if (!selected) return;

    input.value = selected;
    saveGamePath(selected);
  });

  return element;
}

// check if this is the first run, if it is we set the game path and create the app dirs
async function setupFirstRun(): Promise<void> {
  if (await store.get("gamePath")) return;

  const pathInput = createPathInput("Deadlock game path", "first-run-input");
  getElement("first-run-path-input").append(pathInput);
  firstRunModal.showModal();
}

// toggle mods on and off in the game folder
async function toggleMods(): Promise<void> {
  const enabled = toggleModsBtn.checked;

  // button is on
  if (enabled) {
    const res = await invoke<boolean>("try_enable_mods", {
      path: await store.get<string>("gamePath"),
    });
    await store.set("modsEnabled", res);

    if (!res) {
      toggleModsBtn.checked = false;
      updateMessageLog("Failed to enable mods", "error");
    }
  } else {
    const res = invoke<boolean>("try_disable_mods", {
      path: await store.get<string>("gamePath"),
    });
    await store.set("modsEnabled", res);

    if (!res) {
      toggleModsBtn.checked = true;
      updateMessageLog("Failed to disable mods", "error");
    }
  }
  updateStatusBar();
}

// setup settings menu
async function setupSettingsMenu(): Promise<void> {
  // mods enabled
  if ((await store.get("modsEnabled")) as boolean) {
    toggleModsBtn.checked = true;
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
    toggleMods();
  });

  // themes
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

  // game path selecter
  const pathInput = createPathInput(
    "Deadlock game path",
    "settings-view-game-path-input",
  );

  getElement("settings-view-game-input").append(pathInput);
  getElement("settings").addEventListener("click", () => {
    showSavedPath(pathInput.querySelector<HTMLInputElement>("input")!);
    showPage(settingsView);
  });
}

// TODO use actual mods not cats
function tempFillCards(): void {
  const modCardView = getElement("mod-card-view");

  for (let i = 0; i < 100; i++) {
    const element = cloneTemplate("mod-card-template");

    element.querySelector("img")!.src =
      "https://media.istockphoto.com/id/2226755176/photo/black-cat-chilling-on-a-gray-sofa-and-looking-curious-at-camera-horizontal-image-with.jpg?s=612x612&w=0&k=20&c=LUgHU2w4uyhCcZSZnS5l0oPWUj26oP8iKf5ANhK6nZo=";
    element.querySelector("h3")!.textContent = `Cat mod #${i}`;
    element.querySelector("p")!.textContent =
      `This is cat mod #${i}, a great mod for cats and stuff.`;

    modCardView.append(element);
  }
}

// setup the search menu
function setupSearchMenu(): void {
  getElement("search-mods").addEventListener("click", () => {
    showPage(searchView);
  });

  getElement("search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    tempFillCards();
  });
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

async function updateStatusBar(): Promise<void> {
  const gamePathValid = await statusBarGamePath();
  const modsEnabled = await statusBarModsEnabled();

  statusBar.replaceChildren(gamePathValid, modsEnabled, messageLog);
}

// on page load
document.addEventListener("DOMContentLoaded", async () => {
  setTheme((await store.get("theme")) ?? "light");
  showPage(searchView);

  setupFirstRun();
  setupSettingsMenu();
  setupSearchMenu();
  updateStatusBar();

  updateMessageLog("Welcome to Citadel Modmanager :)", "success");
});
