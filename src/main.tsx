import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource-variable/unbounded";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/600.css";
import "./index.css";
import { startAnalytics } from "./analytics";
import App from "./App.tsx";
import { steadyViewport } from "./steadyViewport";

steadyViewport();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

startAnalytics();
