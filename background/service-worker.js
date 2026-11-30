// Unshitifier - background service worker (Manifest V3).
// Skeleton: no behavior yet. The core logic lands once the spec is defined.

chrome.runtime.onInstalled.addListener((details) => {
  console.log(`[Unshitifier] onInstalled: ${details.reason}`);
});
