import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./app/App";
import "./styles/tokens.css";
import "./styles/components.css";
import "./styles/pages.css";

// GitHub Pages serves this project under the case-sensitive "/GLITCH/" path,
// which Vite exposes as BASE_URL. Strip the trailing slash for React Router.
const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || undefined;

const container = document.getElementById("root");

if (!container) {
  throw new Error("Root element #root was not found.");
}

createRoot(container).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
