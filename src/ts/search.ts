import { invoke } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";

import type { AppState } from "./appState";
import { getElement, cloneTemplate, showPage } from "./util";
import { updateMessageLog } from "./statusbar";
import {
  renderModCards,
  modsViewChangePage,
  handleModCardClick,
} from "./modsView";

const CACHE_TLL_MS = 60 * 60 * 1000;

export async function showSearchResults(state: AppState): Promise<void> {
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

export function setupSearchMenu(state: AppState): void {
  getElement("search-mods").addEventListener("click", () => {
    const searchView = getElement("search-view");
    showPage(searchView);
  });

  const searchForm = getElement("search-form") as HTMLFormElement;
  searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const searchInput = getElement<HTMLInputElement>("search-input");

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

    // get the main card
    const card = target.closest(".mod-card");
    if (!card) return;

    // get the div
    const div = card.querySelector("div");
    if (!div) return;

    // get the name
    const h3 = card.querySelector("h3");
    if (!h3) return;

    // get the url
    const a = div.querySelector("a");
    if (!a) return;

    handleModCardClick(h3.textContent, a.href);
  });
}
