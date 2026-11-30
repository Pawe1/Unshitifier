# Unshitifier

A personal Chrome extension built on Manifest V3.

## Status

Skeleton build. The intended behavior is not documented yet — this README will
grow with the spec.

## Development

Load as an unpacked extension:

1. Open `chrome://extensions`.
2. Toggle **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.

## Structure

| Path | Purpose |
|------|---------|
| `manifest.json` | Extension manifest (MV3) |
| `background/service-worker.js` | Background service worker |
| `popup/` | Toolbar popup (HTML/CSS/JS) |
| `icons/` | Toolbar and store icons |

## License

Apache License 2.0 — see [LICENSE](LICENSE).
