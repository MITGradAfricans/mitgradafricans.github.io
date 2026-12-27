import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { HackathonLanguageProvider } from "./components/HackathonLanguage";
import { HashRouter } from "react-router-dom";

const root = document.getElementById("root");
if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <HashRouter>
        <HackathonLanguageProvider>
          <App />
        </HackathonLanguageProvider>
      </HashRouter>
    </React.StrictMode>,
  );
}
