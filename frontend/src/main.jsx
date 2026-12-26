import "./layout/appViewport";
import { initializeSession } from './session/session';
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { CaptainDialogProvider } from "./components/CaptainDialogs";
import "./index.css";
import "./components/CaptainAuxiliary.css";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine/dist/leaflet-routing-machine.css";

const initialLoader = document.createElement('div');
initialLoader.className = 'captain-session-loading';
initialLoader.setAttribute('role', 'status');
initialLoader.textContent = 'Restoring your session…';
document.getElementById('root').replaceChildren(initialLoader);
initializeSession().finally(() => ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <CaptainDialogProvider><div id="asan-app-scroll"><App /></div></CaptainDialogProvider>
    </BrowserRouter>
  </React.StrictMode>
));