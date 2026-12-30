import type { AppState } from "./appState";
import { toggleNsfw, getElement, createPathInput } from "./util";
import { store } from "./appState";

// check if this is the first run, if it is we set the game path and create the app dirs
export async function setupFirstRun(state: AppState): Promise<void> {
  if (await store.get("gamePath")) return;

  const firstRunModal = getElement<HTMLDialogElement>("first-run-modal");

  // default hide NSFW
  toggleNsfw(true, state, false);

  const pathInput = createPathInput("Deadlock game path", "first-run-input");
  getElement("first-run-path-input").append(pathInput);
  firstRunModal.showModal();
}
