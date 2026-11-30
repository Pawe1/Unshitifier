// Unshitifier - popup entry point.
// Skeleton: shows the current version only.

document.addEventListener("DOMContentLoaded", () => {
  const versionEl = document.getElementById("version");
  if (versionEl) {
    versionEl.textContent = `v${chrome.runtime.getManifest().version}`;
  }
});
