// Unshitifier - Allegro price-sort fixer.
//
// Allegro can render the offer list out of order on category pages where a
// price order is already selected (order=w ascending, order=d descending).
// This fixer reorders the offer cards inside their shared container so the
// visible list matches the requested price order.
//
// How it works:
// - the results container is located by finding the common parent of several
//   offer cards
// - cards are moved (re-inserted) inside that container in price order; other
//   nodes are left in place
// - a MutationObserver re-applies the order whenever the page mutates the
//   list (pagination, filters, framework re-renders)
//
// `stop()` only detaches the observer and probes; the current view keeps the
// fixed order until the next navigation re-renders the list normally.

const CARD_SELECTOR = ".sw-search-results-card";
const PRICE_SELECTOR = "[data-autolog-search='listing_price'], .sw-price";

// Parse "1 234,56" / "129,99" / "129.99" / "1.234" into a number.
// Returns null when nothing price-like is found.
const parsePrice = (raw) => {
  const s = (raw || "").replace(/[^\d.,]/g, "");
  if (s === "") {
    return null;
  }
  let normalized;
  if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
    // comma is the decimal separator; dots (if any) are thousands
    normalized = s.replace(/\./g, "").replace(",", ".");
  } else {
    // dots are thousands separators only when every group after the first
    // has exactly three digits; otherwise they are decimal points
    const parts = s.split(".");
    const allThousands = parts.slice(1).every((p) => p.length === 3);
    normalized = allThousands ? s.replace(/\./g, "") : s;
  }
  const value = parseFloat(normalized);
  return Number.isFinite(value) ? value : null;
};

export const createAllegroPriceSort = (doc) => {
  let observer = null;
  let probe = null;
  let store = null;
  let sortedOnce = false;

  const priceSortDirection = () => {
    const order = new URL(doc.location.href).searchParams.get("order");
    if (order === "w") return 1;
    if (order === "d") return -1;
    return 0;
  };

  const findStore = () => {
    const cards = doc.querySelectorAll(CARD_SELECTOR);
    if (cards.length < 4) return null;
    const parent = cards[0].parentElement;
    if (!parent) return null;
    for (const card of cards) {
      if (card.parentElement !== parent) return null;
    }
    return parent;
  };

  const sortStore = () => {
    if (!store) return;
    const dir = priceSortDirection();
    if (dir === 0) return;

    const cards = Array.from(store.children).filter((el) =>
      el.matches(CARD_SELECTOR)
    );
    if (cards.length < 4) return;

    const priceOf = (card) => {
      const el = card.querySelector(PRICE_SELECTOR);
      return el ? parsePrice(el.textContent) : null;
    };

    const rows = cards.map((card, index) => ({
      card,
      index,
      price: priceOf(card),
    }));
    const priced = rows.filter((r) => r.price !== null);
    const unpriced = rows.filter((r) => r.price === null);
    priced.sort((a, b) => dir * (a.price - b.price) || a.index - b.index);
    const ordered = priced.concat(unpriced);

    if (ordered.every((r, i) => r.card === cards[i])) return; // already in order

    // Anchor: the first non-card node after the card block, so the re-inserted
    // cards stay inside their original region of the layout.
    let anchor = null;
    let seenCard = false;
    for (const child of Array.from(store.children)) {
      if (child.matches(CARD_SELECTOR)) {
        seenCard = true;
      } else if (seenCard) {
        anchor = child;
        break;
      }
    }

    for (const row of ordered) {
      store.insertBefore(row.card, anchor);
    }

    if (!sortedOnce) {
      sortedOnce = true;
      console.log(
        "[Unshitifier] Allegro: price order applied (" +
          (dir > 0 ? "asc" : "desc") +
          ", " +
          ordered.length +
          " cards)"
      );
    }
  };

  return {
    start() {
      if (observer) return;
      let attempts = 0;
      const tryStart = () => {
        probe = null;
        const found = findStore();
        if (found) {
          store = found;
          observer = new MutationObserver(() => sortStore());
          observer.observe(found, { childList: true, subtree: true });
          sortStore();
        } else if (attempts < 20) {
          attempts += 1;
          probe = setTimeout(tryStart, 400);
        }
      };
      tryStart();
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
      store = null;
      sortedOnce = false;
    },
  };
};
