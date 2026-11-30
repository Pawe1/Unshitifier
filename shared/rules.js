// Unshitifier - central registry of per-site fix toggles.
// The popup renders groups/toggles from this file; the content script uses
// the match helpers to decide which fixers may run on the current page.

export const GROUPS = [
  {
    name: "Allegro",
    hosts: ["allegro.pl"],
    toggles: [
      {
        id: "allegro-price-sort",
        label: "Napraw sortowanie",
        description: "Wymusza kolejność zgodną z ceną (od najniższej / najwyższej)",
        // active on any listing (category, product offers, ...) with a price order selected
        urlMatch: (url) => {
          const order = url.searchParams.get("order");
          return order === "p" || order === "pd";
        },
      },
    ],
  },
  {
    name: "Ceneo",
    hosts: ["ceneo.pl"],
    toggles: [
      {
        id: "ceneo-default-sort",
        label: "Domyślnie od najtańszych",
        description: "Sortowanie ceny: od najniższej",
      },
    ],
  },
];

export function matchesGroup(group, url) {
  return group.hosts.some(
    (h) => url.hostname === h || url.hostname.endsWith("." + h)
  );
}

export function toggleApplies(group, toggle, url) {
  if (!matchesGroup(group, url)) {
    return false;
  }
  return !toggle.urlMatch || toggle.urlMatch(url);
}

// Ids of all toggles that are switched on in `state` and apply to `url`.
export function activeToggleIds(url, state) {
  const ids = [];
  for (const group of GROUPS) {
    for (const toggle of group.toggles) {
      if ((state || {})[toggle.id] && toggleApplies(group, toggle, url)) {
        ids.push(toggle.id);
      }
    }
  }
  return ids;
}
