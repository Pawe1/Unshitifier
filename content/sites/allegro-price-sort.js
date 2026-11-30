// Unshitifier - Allegro price-sort fixer.
//
// Allegro can render the offer list out of order on listing pages (category
// pages, product offer pages) while the sort shows a price order
// (`order=p` = "cena: od najniższej" ascending, `order=pd` = "cena: od
// najwyższej" descending). This fixer
// reorders the rendered offer rows so the visible list matches the selected
// price order, and keeps a MutationObserver running so the order re-applies
// on pagination, filtering, and framework re-renders.
//
// The current markup renders offers as `<article>` elements; in the main
// listing they sit wrapped in `<li>` rows that share one `<ul>` store. The
// fixer locates the shared store by walking up from the first offer until
// some ancestor has at least MIN_CARDS direct child rows each holding an
// offer, then reorders those rows by their offer price.

const OFFER_SELECTOR = "article";
const LEGACY_OFFER_SELECTOR = ".sw-search-results-card";
const PRICE_SELECTOR =
  "[data-autolog-search='listing_price'], .sw-price, p[aria-label*='aktualna cena']";

const MIN_ROWS = 4;
const MAX_STORE_DEPTH = 5;

const parsePrice = (raw) => {
  const s = (raw || "").replace(/[^\d.,]/g, "");
  if (s === "") {
    return null;
  }
  let normalized;
  if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
    // comma decimal - dots are thousands
    normalized = s.replace(/\./g, "").replace(",", ".");
  } else {
    // dots are thousands only when every group has exactly three digits
    const parts = s.split(".");
    const allThousands = parts.slice(1).every((part) => part.length === 3);
    normalized = allThousands ? s.replace(/\./g, "") : s;
  }
  const value = parseFloat(normalized);
  return Number.isFinite(value) ? value : null;
};

const isVisible = (el) => {
  const rect = el.getBoundingClientRect();
  return rect.width >= 50 && rect.height >= 50;
};

export const createAllegroPriceSort = (doc) => {
  let observer = null;
  let probe = null;
  let inFlight = false;

  // +1: "cena: od najniższej", -1: "cena: od najwyższej", 0: other (no-op)
  const sortDirection = () => {
    const order = new URL(doc.location.href).searchParams.get("order");
    if (order === "p") return 1;
    if (order === "pd") return -1;
    return 0;
  };

  // The page can host more than one offer list (main results grid plus
  // nested widgets). Walk up from the first visible offer and collect every
  // ancestor whose direct children form at least MIN_ROWS rows, each holding
  // an offer. The candidate with the most rows wins - that is the main
  // listing. Returns { store, rows } or null.
  const findStore = (offers) => {
    let best = null;
    let store = offers[0].parentElement;
    for (let depth = 0; depth < MAX_STORE_DEPTH && store; depth += 1) {
      const rows = Array.from(store.children).filter((child) =>
        offers.some((offer) => child.contains(offer))
      );
      if (rows.length >= MIN_ROWS && (!best || rows.length > best.rows.length)) {
        best = { store, rows };
      }
      store = store.parentElement;
    }
    return best;
  };

  const collectRows = () => {
    const offers = Array.from(
      doc.querySelectorAll(OFFER_SELECTOR + ", " + LEGACY_OFFER_SELECTOR)
    ).filter(isVisible);
    if (offers.length < MIN_ROWS) {
      return [];
    }
    const found = findStore(offers);
    return found ? [found] : [];
  };

  const priceOf = (row) => {
    const el = row.querySelector(PRICE_SELECTOR);
    if (!el) {
      return null;
    }
    // The current markup carries the value in aria-label
    // (e.g. "52,00 zł aktualna cena").
    return parsePrice(el.getAttribute("aria-label") || el.textContent || "");
  };

  const sortStore = ({ store, rows }) => {
    const dir = sortDirection();
    const indexed = rows.map((row, i) => ({ row, i, price: priceOf(row) }));
    const priced = indexed.filter((r) => r.price != null);
    const unpriced = indexed.filter((r) => r.price == null);
    priced.sort((a, b) => dir * (a.price - b.price) || a.i - b.i);
    const order = priced.concat(unpriced);

    if (order.every((r, k) => r.row === rows[k])) {
      return; // already in order
    }

    // Re-insert the rows into the same store. Node moves happen within one
    // watched element, and the observer callback re-checks the order, so the
    // pass is idempotent and never loops.
    for (const r of order) {
      r.row.remove();
    }
    let anchor = null;
    for (let i = order.length - 1; i >= 0; i--) {
      store.insertBefore(order[i].row, anchor);
      anchor = order[i].row;
    }
  };

  const apply = () => {
    if (inFlight) {
      return;
    }
    inFlight = true;
    try {
      for (const group of collectRows()) {
        sortStore(group);
      }
    } finally {
      inFlight = false;
    }
  };

  return {
    start() {
      if (observer) {
        return;
      }
      observer = new MutationObserver(() => {
        // apply() re-checks sortDirection(); when the user selects a
        // non-price order it becomes a cheap no-op.
        apply();
      });
      let attempts = 0;
      const begin = () => {
        if (probe) {
          clearTimeout(probe);
          probe = null;
        }
        const groups = collectRows();
        if (groups.length) {
          for (const { store } of groups) {
            observer.observe(store, { childList: true, subtree: true });
          }
          apply();
        } else if (++attempts < 25) {
          probe = setTimeout(begin, 400);
        }
      };
      begin();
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
