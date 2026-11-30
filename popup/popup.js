// Unshitifier - popup UI: renders the grouped per-site toggle list.
import { GROUPS } from "../shared/rules.js";

const STATE_KEY = "us_state";

const readState = () =>
  new Promise((resolve) =>
    chrome.storage.local.get(STATE_KEY, (data) =>
      resolve((data && data[STATE_KEY]) || {})
    )
  );

const writeState = (next) =>
  new Promise((resolve) => chrome.storage.local.set({ [STATE_KEY]: next }, resolve));

const buildGroup = (group, state) => {
  const section = document.createElement("section");
  section.className = "group";

  const title = document.createElement("h2");
  title.textContent = group.name;
  section.appendChild(title);

  for (const toggle of group.toggles) {
    const row = document.createElement("label");
    row.className = "toggle";

    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = !!state[toggle.id];
    box.addEventListener("change", () => {
      state[toggle.id] = box.checked;
      writeState(state);
    });

    const texts = document.createElement("span");
    texts.className = "texts";

    const label = document.createElement("span");
    label.className = "label";
    label.textContent = toggle.label;

    const desc = document.createElement("span");
    desc.className = "desc";
    desc.textContent = toggle.description || "";

    texts.appendChild(label);
    texts.appendChild(desc);
    row.appendChild(box);
    row.appendChild(texts);
    section.appendChild(row);
  }
  return section;
};

document.addEventListener("DOMContentLoaded", async () => {
  const state = await readState();
  const root = document.getElementById("groups");
  for (const group of GROUPS) {
    root.appendChild(buildGroup(group, state));
  }
  document.getElementById("version").textContent =
    "v" + chrome.runtime.getManifest().version;
});
