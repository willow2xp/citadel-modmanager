import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";

import type { AppState } from "./appState";
import { updateStatusBar } from "./statusbar";
import { showSearchResults } from "./search";
import { store } from "./appState";

// helper functions i found online for typescript, idk if its good practice
export function getElement<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`missing element: #${id}`);
  return element as T;
}

export function cloneTemplate(id: string): HTMLElement {
  const template = getElement<HTMLTemplateElement>(id);
  return template.content.firstElementChild!.cloneNode(true) as HTMLElement;
}

// hide other pages and show a page
export function showPage(page: HTMLElement): void {
  const searchView = getElement("search-view");
  const settingsView = getElement("settings-view");
  const sidebar = getElement("sidebar");

  searchView.hidden = true;
  settingsView.hidden = true;

  page.hidden = false;
  sidebar.classList.remove("open");
  page.focus();
}

export async function toggleNsfw(
  hide: boolean,
  state: AppState,
  update: boolean,
): Promise<void> {
  const hideNsfwBtn = getElement<HTMLInputElement>("toggle-nsfw");
  hideNsfwBtn.checked = hide;
  await store.set("hideNsfw", hide);
  state.modsViewHideNsfw = hide;
  updateStatusBar();
  if (update) showSearchResults(state);
}

// set the theme in localstorage and document
export async function setTheme(theme: string): Promise<void> {
  const themeChoice = getElement<HTMLInputElement>("toggle-theme");
  document.documentElement.dataset.theme = theme;
  themeChoice.value = theme;
  await store.set("theme", theme);
}

// write the game path to the store
export async function saveGamePath(path: string): Promise<void> {
  if (!path) return;

  const firstRunModal = getElement<HTMLDialogElement>("first-run-modal");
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

// set an inputs value to the game path
export async function showSavedPath(input: HTMLInputElement): Promise<void> {
  input.value = (await store.get<string>("gamePath")) as string;
}

// this function takes a placeholder string, and an id for an input field
// takes the game path input template and appends a listener and id to it and returns the template
export function createPathInput(placeholder: string, id: string): HTMLElement {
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
