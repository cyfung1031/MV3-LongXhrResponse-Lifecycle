# MV3 Background Network Test

This extension injects a page script into the active tab when the extension
action is clicked. The page script logs to the page console, asks a
content-script bridge to contact the extension background over a runtime Port,
and the background performs the delayed network request.

Chrome and Firefox need different MV3 background manifest keys:

- Chrome: `background.service_worker`
- Firefox: `background.scripts`

Build the browser-specific extension directory:

```sh
sh scripts/build.sh chrome
sh scripts/build.sh firefox
```

Load `dist/chrome` in Chrome or `dist/firefox` in Firefox as a temporary,
unpacked extension.

Click the extension action on any normal web page. Open that page's DevTools
console to see logs from the page script while the request itself is performed
by the extension background.

Chrome's MV3 background is a service worker, so the background implementation
uses `fetch` with `AbortController` for the 40 second application-level timeout.
