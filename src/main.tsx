import { createRoot } from "react-dom/client";
import { App } from "./App";
import { TrayPanel } from "./TrayPanel";
import { api } from "./api";
import { setLanguage } from "./i18n";
import "./styles.css";

// One bundle, two pages: index.html is the app window, tray.html (class "tray") the panel under the menu bar icon.
const tray = document.documentElement.classList.contains("tray");
if (tray) {
  // The panel sits on the native macOS glass, which follows the system appearance, so the text follows it too.
  const dark = window.matchMedia("(prefers-color-scheme: dark)");
  const apply = () => (document.documentElement.dataset.theme = dark.matches ? "dark" : "light");
  apply();
  dark.addEventListener("change", apply);
}

// The language is known before the first paint, so nothing flashes in English first.
api.settings().then(
  (s) => setLanguage(s.language),
  () => undefined,
).finally(() => createRoot(document.getElementById("root")!).render(tray ? <TrayPanel /> : <App />));
