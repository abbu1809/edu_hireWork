/**
 * Tiny shared store for connectivity: "ok" | "offline" (browser has no internet) | "unreachable" (internet works, API doesn't answer).
 * The HTTP client reports into it; <NetworkBanner /> reads it.
 */
let state = typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "ok";
const listeners = new Set();

export const getNetworkState = () => state;

export const setNetworkState = (next) => {
  if (next === state) return;
  // While the browser is offline, an API failure is just a symptom; keep showing "offline".
  if (next === "unreachable" && state === "offline") return;
  state = next;
  listeners.forEach((fn) => fn(state));
};

export const subscribeNetwork = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

if (typeof window !== "undefined") {
  window.addEventListener("offline", () => setNetworkState("offline"));
  window.addEventListener("online", () => setNetworkState("ok"));
}
