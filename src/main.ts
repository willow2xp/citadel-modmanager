import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { LazyStore } from "@tauri-apps/plugin-store";
import { openUrl } from "@tauri-apps/plugin-opener";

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

// app state
type AppState = {
  modsViewPageCounter: number;
  modsViewLastPage: boolean;
  modsViewLastSearch: String;
  modsViewHideNsfw: boolean;
};

// just using global variables for the elements, it's easier and saves a lot of re-typing things
const CACHE_TLL_MS = 60 * 60 * 1000;
const store = new LazyStore("settings.json");
const firstRunModal = getElement<HTMLDialogElement>("first-run-modal");
const searchView = getElement("search-view");
const searchInput = getElement<HTMLInputElement>("search-input");
const settingsView = getElement("settings-view");
const sidebar = getElement("sidebar");
const themeChoice = getElement<HTMLInputElement>("toggle-theme");
const statusBar = getElement("status-bar");
const toggleModsBtn = getElement<HTMLInputElement>("toggle-mods");
const hideNsfwBtn = getElement<HTMLInputElement>("toggle-nsfw");
const clearCacheBtn = getElement<HTMLButtonElement>("clear-cache");
const messageLog = document.createElement("p") as HTMLParagraphElement;
messageLog.id = "message-log";
messageLog.classList.add("status-bar-item");

function updateMessageLog(msg: string, logLevel: string): void {
  messageLog.textContent = msg;
  messageLog.dataset.status = logLevel;
}

async function toggleNsfw(
  hide: boolean,
  state: AppState,
  update: boolean,
): Promise<void> {
  hideNsfwBtn.checked = hide;
  await store.set("hideNsfw", hide);
  state.modsViewHideNsfw = hide;
  updateStatusBar();
  if (update) showSearchResults(state);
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
async function setupFirstRun(state: AppState): Promise<void> {
  if (await store.get("gamePath")) return;

  // default hide NSFW
  toggleNsfw(true, state, false);

  const pathInput = createPathInput("Deadlock game path", "first-run-input");
  getElement("first-run-path-input").append(pathInput);
  firstRunModal.showModal();
}

// toggle mods on and off in the game folder

async function toggleMods(enable: boolean, button: boolean): Promise<void> {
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

// setup settings menu
async function setupSettingsMenu(state: AppState): Promise<void> {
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
  hideNsfwBtn.checked = (await store.get("hideNsfw")) as boolean;

  hideNsfwBtn.addEventListener("change", async () => {
    toggleNsfw(hideNsfwBtn.checked, state, true);
  });

  // Clear cache
  clearCacheBtn.addEventListener("click", () => {
    localStorage.clear();
    updateMessageLog("Cleared cache.", "success");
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

async function showSearchResults(state: AppState): Promise<void> {
  // localStorage.clear();
  type SearchResult = [String[][], boolean];
  type CacheEntry = [number, SearchResult];

  // full key with date
  const key = `search:${state.modsViewLastSearch}+${state.modsViewPageCounter}+${state.modsViewHideNsfw}`;

  state.modsViewLastPage = true;

  // read the cache with our key using black magic
  const cached = localStorage.getItem(key);
  const entry: CacheEntry | null = cached ? JSON.parse(cached) : null;
  const isFresh = entry !== null && Date.now() - entry[0] < CACHE_TLL_MS;
  let result: SearchResult | null = isFresh ? entry[1] : null;

  // if no cache, result is a new search
  if (!result) {
    updateMessageLog("Cache miss!", "warning");
    result = await invoke<SearchResult>("search_gamebanana_page", {
      query: state.modsViewLastSearch,
      page: state.modsViewPageCounter,
      hideNsfw: state.modsViewHideNsfw,
      nperpage: 24,
    }).catch(() => null);
  } else {
    updateMessageLog("Cache hit!", "success");
  }

  if (result && result[0].length > 0) {
    localStorage.setItem(key, JSON.stringify([Date.now(), result]));
  }

  // if result is still empty, we failed to find anything
  if (!result || result[0].length === 0) {
    const modCardView = getElement("mod-card-view");
    const noResults = cloneTemplate("no-results-template");
    modCardView.replaceChildren(noResults);
    return;
  }

  const [mods, hasNext] = result;
  console.log(mods);
  state.modsViewLastPage = !hasNext;
  renderModCards(mods);
}

function renderModCards(arr: String[][]): void {
  const modCardView = getElement("mod-card-view");
  modCardView.replaceChildren();
  for (let i = 0; i < arr.length; i++) {
    // div and element
    const element = cloneTemplate("mod-card-template");
    const div = element.querySelector("div")!;

    // create elements
    const dateAdded = document.createElement("p") as HTMLParagraphElement;
    const views = document.createElement("p") as HTMLParagraphElement;
    const url = document.createElement("a");
    const date = new Date(Number(arr[i][1]) * 1000);

    // title
    element.querySelector("h3")!.textContent = arr[i][0] as string;

    // date
    dateAdded.textContent = date.toLocaleDateString("en-US");

    // views
    views.textContent = "Views: " + arr[i][2];

    // url
    url.textContent = "View on gamebanana";
    url.title = arr[i][3] as string;
    url.href = arr[i][3] as string;

    // img
    element.querySelector("img")!.src = arr[i][4] as string;

    // append
    div.append(views, dateAdded, url);
    element.append(div);
    modCardView.append(element);
  }
}

function modsViewChangePage(state: AppState, step: number) {
  // if positive step
  if (step > 0 && state.modsViewLastPage) {
    updateMessageLog("Already on last page", "warning");
    return;
  }

  // if negative step
  if (step < 0 && state.modsViewPageCounter <= 1) {
    updateMessageLog("Already on first page", "warning");
    return;
  }

  state.modsViewPageCounter += step;
  getElement("mod-card-view").scrollTo({ top: 0, left: 0, behavior: "smooth" });
  showSearchResults(state);
}

// setup the search menu
function setupSearchMenu(state: AppState): void {
  getElement("search-mods").addEventListener("click", () => {
    showPage(searchView);
  });

  const searchForm = getElement("search-form") as HTMLFormElement;
  searchForm.addEventListener("submit", (e) => {
    e.preventDefault();

    // disable the button for the form
    const btn = searchForm.querySelector("button") as HTMLButtonElement;
    btn.disabled = true;

    state.modsViewLastSearch = searchInput.value;
    state.modsViewPageCounter = 1;
    showSearchResults(state);

    setTimeout(() => {
      btn.disabled = false;
    }, 500);
  });

  const nextPageButton = getElement("next-page-button") as HTMLButtonElement;
  const prevPageButton = getElement("prev-page-button") as HTMLButtonElement;
  const modCardView = getElement("mod-card-view") as HTMLElement;
  nextPageButton.addEventListener("click", () => {
    modsViewChangePage(state, 1);
  });

  prevPageButton.addEventListener("click", () => {
    modsViewChangePage(state, -1);
  });

  modCardView.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    const link = target?.closest("a");

    if (link) {
      e.preventDefault();
      openUrl(link.href);
      return;
    }

    const card = target.closest(".mod-card");
    if (!card) return;

    const h3 = card.querySelector("h3");
    if (!h3) return;

    updateMessageLog("Downloading mod: " + h3?.textContent, "success");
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

async function updateStatusBar(): Promise<void> {
  const gamePathValid = await statusBarGamePath();
  const modsEnabled = await statusBarModsEnabled();
  const nsfwHidden = await statusBarNsfwHidden();

  statusBar.replaceChildren(gamePathValid, modsEnabled, nsfwHidden, messageLog);
}

// on page load
document.addEventListener("DOMContentLoaded", async () => {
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
