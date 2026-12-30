import { updateMessageLog } from "./statusbar";
import type { AppState } from "./appState";
import { getElement, cloneTemplate } from "./util";
import { showSearchResults } from "./search";

export function modsViewChangePage(state: AppState, step: number) {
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

export function handleModCardClick(name: string, url: string) {
  updateMessageLog(`Downloading: ${name} @ ${url}`, "success");
}

export function renderModCards(arr: String[][]): void {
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
