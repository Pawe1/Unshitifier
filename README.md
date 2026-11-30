# Unshitifier

A personal Manifest V3 Chrome extension that fixes annoying site behavior.
Toggles are grouped per site in the toolbar popup and apply only on the
matching pages.

## Current fixes

| Group | Toggle | Where it works | What it does |
|-------|--------|----------------|--------------|
| Allegro | Napraw sortowanie | `allegro.pl/kategoria/*` with a price order (`order=p`/`order=pd`) in the URL | Reorders the rendered offer cards to match the selected price order |
| Ceneo | Domyślnie od najtańszych | `ceneo.pl` pages with the sort dropdown | Selects the "ceny: najniższej" sort on page load |

Live tabs react to toggle changes immediately; pages opened before enabling a
toggle need a reload.

## Development

Load as an unpacked extension:

1. Open `chrome://extensions`.
2. Toggle **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.

## Structure

| Path | Purpose |
|------|---------|
| `manifest.json` | Extension manifest (MV3), content script registration |
| `shared/rules.js` | Per-site groups/toggles registry, shared by popup and content script |
| `content/content.js` | Content script: starts/stops fixers based on toggles and URL |
| `content/sites/` | Per-site fixers (currently: `allegro-price-sort`) |
| `popup/` | Toolbar popup rendering the grouped toggle list |
| `background/` | Service worker (placeholder) |
| `icons/` | Toolbar/store icons |

## License

Apache License 2.0 - see [LICENSE](LICENSE).
