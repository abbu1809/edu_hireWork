import React from "react";
import ReactDOM from "react-dom/client";
import App from "./app/App";
import "./styles/index.css";
import "./styles/tailwind.css";

ReactDOM.createRoot(document.getElementById("root")).render(

  <App />

);

// Offline page for repeat visitors (production only, so the dev server never serves a cached page).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
