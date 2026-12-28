# CC-Swiper Companion — TSR

Companion extension for Chrome and Firefox. It captures a TSR item URL when copied from a TSR page, adds a context-menu action, and sends the canonical item URL and available page metadata to the CC-Swiper native host.

## Important distinction

This first integration adds a **catalogue/inbox entry** to CC-Swiper. It does not claim that a TSR archive has been downloaded. Downloading still follows TSR's normal page, authentication, waiting, CAPTCHA and entitlement flow. The extension does not bypass VIP access, CAPTCHA, waiting periods, or access controls.

## Development install

1. Open `chrome://extensions` or `about:debugging#/runtime/this-firefox`.
2. Enable developer mode / load temporary add-on.
3. Load this directory's `manifest.json`.
4. Build CC-Swiper with the native host mode enabled.
5. Register the native host manifest using the browser's Native Messaging documentation.
6. Replace the placeholder executable path and browser extension ID in the host manifest.

Chrome: https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging
Firefox: https://developer.mozilla.org/docs/Mozilla/Add-ons/WebExtensions/Native_messaging

## Current behavior

- Copy a TSR item URL from within a TSR page: the content script sees the page's copy event and forwards the URL plus available metadata.
- Right-click a TSR page or item link and choose **Enregistrer dans CC-Swiper**.
- Open the extension popup on a TSR item page and press **Ajouter cette création**.
- CC-Swiper stores one entry per TSR item ID and deduplicates repeated URLs.

For URLs copied from the browser address bar or another application, enable CC-Swiper's desktop clipboard monitor. The extension cannot silently read the system clipboard continuously; the desktop monitor is the reliable opt-in mechanism for that workflow.

## Permissions

- `contextMenus`: add a TSR context-menu action.
- `storage`: reserved for extension preferences/queue state.
- `nativeMessaging`: send item metadata to the local CC-Swiper host.
- `activeTab`: read the active tab only after the user opens the popup.
- TSR host access: run the content script on TSR pages only.
