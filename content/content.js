// Unshitifier - content script (module).
// Reads the toggle states from storage and runs the per-site fixers whose
// group/toggle conditions match the current page.

import { GROUPS, matchesGroup } from "../shared/rules.js";
import { createAllegroPriceSort } from "./sites/allegro-price-sort.js";
import { createCeneoDefaultSort } from "./sites/ceneo-default-sort.js";

const FIXERS = {
  "allegro-price-sort": createAllegroPriceSort,
  "ceneo-default-sort": createCeneoDefaultSort,
};

const url = new URL(location.href);
const running = new Map();

const readState = () =>
  new Promise((resolve) =>
    chrome.storage.local.get("us_state", (data) =>
      resolve((data && data.us_state) || {})
    )
  );

const sync = async () => {
  const state = await readState();
  for (const group of GROUPS) {
    if (!matchesGroup(group, url)) continue;
    for (const toggle of group.toggles) {
      const wanted =
        !!state[toggle.id] && (!toggle.urlMatch || toggle.urlMatch(url));
      const factory = FIXERS[toggle.id];
      if (wanted && factory) {
        if (!running.has(toggle.id)) {
          running.set(toggle.id, factory(document));
        }
        running.get(toggle.id).start();
      } else if (running.has(toggle.id)) {
        running.get(toggle.id).stop();
        running.delete(toggle.id);
      }
    }
  }
};

sync();
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.us_state) {
    sync();
  }
});
