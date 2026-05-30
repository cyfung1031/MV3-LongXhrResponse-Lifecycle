(function () {
  "use strict";

  const api = globalThis.browser ?? globalThis.chrome;

  function injectPageScript() {
    const script = document.createElement("script");
    script.src = api.runtime.getURL("page-script.js");
    script.onload = () => script.remove();
    (document.head || document.documentElement).append(script);
  }

  if (!globalThis.__networkTestBridgeInstalled) {
    globalThis.__networkTestBridgeInstalled = true;

    window.addEventListener("message", (event) => {
      if (event.source !== window || event.data?.type !== "NETWORK_TEST_RUN") {
        return;
      }

      api.runtime.sendMessage({
        type: "NETWORK_TEST_RUN",
        delaySeconds: event.data.delaySeconds,
        timeoutSeconds: event.data.timeoutSeconds,
        url: event.data.url,
      });
    });

    api.runtime.onMessage.addListener((message) => {
      if (
        message?.type !== "NETWORK_TEST_LOG" &&
        message?.type !== "NETWORK_TEST_RESULT"
      ) {
        return;
      }

      window.postMessage(message, "*");
    });
  }

  injectPageScript();
})();
