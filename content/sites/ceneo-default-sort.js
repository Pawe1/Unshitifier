// Unshitifier - Ceneo default sort fixer.
//
// Ceneo product pages open with the "ofert: najlepszych" (promoted/offered)
// order by default. This fixer selects "ceny: najniższej" as the sort so the
// offer list is cheapest-first without the user spending the clicks.
//
// It is not DOM surgery - it drives the site's own sort dropdown: if the
// active menu item is not the target, the dropdown button is clicked to open
// the menu, and the target item is clicked, which redirects the page to the
// sorted URL. On the reloaded page the active item already matches, so the
// fixer does nothing - no loop.

const TARGET_LABEL = "ceny: najniższej";
const SORT_BUTTON_SELECTOR =
  'button.filter-button[data-new-icon="sort-2"], button.filter-button[data-toggle="dropdown"]';
const MENU_SELECTOR = ".dropdown-menu";
const ITEM_SELECTOR = ".dropdown-menu__item";
const ITEM_ACTIVE = ".dropdown-menu__item--active";

const trim = (el) => (el ? (el.textContent || "").replace(/\s+/g, " ").trim() : "");

export const createCeneoDefaultSort = (doc) => {
  let observer = null;
  let probe = null;
  let acting = false;

  const sortButton = () => doc.querySelector(SORT_BUTTON_SELECTOR);

  const menuOf = (btn) => {
    if (!btn) return null;
    return (
      btn.parentElement && btn.parentElement.querySelector(MENU_SELECTOR)
    );
  };

  // true when the page already shows the target order (or has no sort at all)
  const upToDate = () => {
    const btn = sortButton();
    if (!btn) return true; // no sort control on this page - nothing to do
    const menu = menuOf(btn);
    if (!menu) return true;
    const active = menu.querySelector(ITEM_ACTIVE);
    return !active || trim(active) === TARGET_LABEL;
  };

  const findTargetItem = (menu) => {
    for (const item of menu.querySelectorAll(ITEM_SELECTOR)) {
      if (trim(item) === TARGET_LABEL) {
        return item;
      }
    }
    return null;
  };

  const apply = () => {
    if (acting || !doc.body || upToDate()) {
      return;
    }
    const btn = sortButton();
    const menu = menuOf(btn);
    const target = menu && findTargetItem(menu);
    if (!btn || !target) {
      return;
    }
    acting = true;
    try {
      btn.click(); // make sure the dropdown is open
      setTimeout(() => {
        try {
          target.click(); // navigates to the sorted URL
        } finally {
          acting = false;
        }
      }, 60);
    } catch {
      acting = false;
    }
  };

  return {
    start() {
      if (observer) return;
      // Re-check on DOM churn (ajax snippets, framework re-renders).
      observer = new MutationObserver(() => apply());
      observer.observe(doc.body, { childList: true, subtree: true });
      // The sort control can appear late while the page hydrates.
      let attempts = 0;
      const tick = () => {
        if (probe) {
          clearTimeout(probe);
          probe = null;
        }
        if (doc.body) {
          apply();
          return;
        }
        if (++attempts < 25) {
          probe = setTimeout(tick, 400);
        }
      };
      tick();
    },
    stop() {
      if (probe) {
        clearTimeout(probe);
        probe = null;
      }
      if (observer) {
        observer.disconnect();
        observer = null;
      }
    },
  };
};
