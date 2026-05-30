// All page scripting here would not change the MV3 extension lifecycle
(function () {
  "use strict";

  const DELAY_SECONDS = 45;
  const TIMEOUT_SECONDS = 50;
  const url = `https://httpbun.com/delay/${DELAY_SECONDS}`;
  let settled = false;

  window.addEventListener("message", (event) => {
    if (event.source !== window) {
      return;
    }

    const message = event.data;

    if (message?.type === "NETWORK_TEST_LOG") {
      console[message.level]("[Background]", ...message.args);
      return;
    }

    if (message?.type !== "NETWORK_TEST_RESULT") {
      return;
    }

    const { result, delaySeconds } = message;
    settled = true;

    if (
      result.type === "load" &&
      result.status === 200 &&
      result.response?.delayed === delaySeconds
    ) {
      console.log(
        "✅ Success: Long request completed. Context survived the idle threshold."
      );
      return;
    }

    if (result.type === "timeout") {
      console.error("❌ Timeout: Request hit the explicit application-level timeout.");
      return;
    }

    if (result.type === "error") {
      console.error(
        "❌ Error: Network request was prematurely interrupted or aborted.",
        result
      );
      return;
    }

    console.error(
      `❌ Failure: Request finished but returned status ${result.status}`,
      result
    );
  });

  console.log(`[Test] Initiating network request to: ${url}`);
  console.log(`[Test] Expected response delay: ${DELAY_SECONDS}s`);
  console.log("[Test] Asking extension background to perform the request.");

  const t0 = Date.now();

  window.postMessage(
    {
      type: "NETWORK_TEST_RUN",
      delaySeconds: DELAY_SECONDS,
      timeoutSeconds: TIMEOUT_SECONDS,
      url,
    },
    "*"
  );

  setTimeout(() => {
    if (settled) return;
    console.log(`[Delay] No response yet - Elapsed ${Math.floor((Date.now() - t0) / 1000)} seconds`);
  }, DELAY_SECONDS * 1000);

  setTimeout(()=>{
    if (settled) return;
    console.log(`[Timeout] No response yet - Elapsed ${Math.floor((Date.now() - t0) / 1000)} seconds`);
  }, TIMEOUT_SECONDS * 1000);
})();
