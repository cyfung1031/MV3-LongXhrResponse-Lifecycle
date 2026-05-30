"use strict";

const api = globalThis.browser ?? globalThis.chrome;

const DEFAULT_DELAY_SECONDS = 35;
const DEFAULT_TIMEOUT_SECONDS = 40;

function executeScript(details) {
  const result = api.scripting.executeScript(details);
  if (result && typeof result.catch === "function") {
    result.catch((error) => {
      console.error("[Network test] Failed to inject content bridge:", error);
    });
  }
}

function sendToTab(tabId, message) {
  try {
    api.tabs.sendMessage(tabId, message);
  } catch (error) {
    console.error("[Network test] Failed to send tab message:", error);
  }
}

async function requestWithFetch({ url, timeoutSeconds }) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutSeconds * 1000);

  try {
    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
    });
    const body = await response.json().catch(() => null);

    return {
      ok: response.ok,
      type: "load",
      status: response.status,
      response: body,
    };
  } catch (error) {
    return {
      ok: false,
      type: error.name === "AbortError" ? "timeout" : "error",
      status: 0,
      error: {
        name: error.name,
        message: error.message,
      },
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

api.action.onClicked.addListener((tab) => {
  if (typeof tab.id !== "number") {
    return;
  }

  executeScript({
    target: { tabId: tab.id },
    files: ["content-bridge.js"],
  });
});

api.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "NETWORK_TEST_RUN") {
    return undefined;
  }

  const tabId = sender.tab?.id;
  if (typeof tabId !== "number") {
    return undefined;
  }

  const delaySeconds = message.delaySeconds ?? DEFAULT_DELAY_SECONDS;
  const timeoutSeconds = message.timeoutSeconds ?? DEFAULT_TIMEOUT_SECONDS;
  const url =
    message.url ?? `https://httpbun.com/delay/${delaySeconds}`;

  sendToTab(tabId, {
    type: "NETWORK_TEST_LOG",
    level: "log",
    args: [`[Test] Background received request for: ${url}`],
  });

  requestWithFetch({ url, timeoutSeconds }).then((result) => {
    sendToTab(tabId, {
      type: "NETWORK_TEST_RESULT",
      delaySeconds,
      result,
    });
    sendResponse({ ok: result.ok });
  });

  return true;
});
