import React from "react";
import { createRoot } from "react-dom/client";
import App from "./web/App";
import "./web.css";
createRoot(document.getElementById("root")!).render(<App />);
if (
  import.meta.env.PROD &&
  "serviceWorker" in navigator &&
  window.isSecureContext
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      console.warn("Çevrimdışı uygulama önbelleği etkinleştirilemedi.");
    });
  });
}
