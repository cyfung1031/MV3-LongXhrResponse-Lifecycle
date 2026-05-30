(function () {
  "use strict";

  const api = globalThis.browser ?? globalThis.chrome;

  function ensurePort() {
    if (globalThis.__networkTestBridgePort) {
      return globalThis.__networkTestBridgePort;
    }

    const port = api.runtime.connect({ name: "network-test" });
    globalThis.__networkTestBridgePort = port;

    port.onMessage.addListener((message) => {
      if (
        message?.type !== "NETWORK_TEST_LOG" &&
        message?.type !== "NETWORK_TEST_RESULT"
      ) {
        return;
      }

      window.postMessage(message, "*");
    });

    port.onDisconnect.addListener(() => {
      if (globalThis.__networkTestBridgePort === port) {
        globalThis.__networkTestBridgePort = null;
      }
    });

    return port;
  }

  function injectPageScript() {
    const script = document.createElement("script");
    script.src = api.runtime.getURL("page-script.js");
    script.onload = () => script.remove();
    (document.head || document.documentElement).append(script);
  }

  function sendRunRequest(data) {
    try {
      ensurePort().postMessage({
        type: "NETWORK_TEST_RUN",
        delaySeconds: data.delaySeconds,
        timeoutSeconds: data.timeoutSeconds,
        url: data.url,
      });
    } catch (error) {
      console.error("[Network test] Failed to send port message:", error);
    }
  }

  if (!globalThis.__networkTestBridgeInstalled) {
    globalThis.__networkTestBridgeInstalled = true;

    window.addEventListener("message", (event) => {
      if (event.source !== window || event.data?.type !== "NETWORK_TEST_RUN") {
        return;
      }

      sendRunRequest(event.data);
    });
  }

  ensurePort();
  injectPageScript();
})();
