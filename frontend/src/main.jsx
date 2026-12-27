import "./layout/appViewport";
import { initializeSession } from './session/session';
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import CaptainErrorBoundary from "./components/CaptainErrorBoundary";
import { CaptainDialogProvider } from "./components/CaptainDialogs";
import "./index.css";
import "./components/CaptainAuxiliary.css";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine/dist/leaflet-routing-machine.css";

// Keep the pre-rendered branded splash visible until session restoration completes.
initializeSession().finally(() => ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <CaptainErrorBoundary><CaptainDialogProvider><div id="asan-app-scroll"><App /></div></CaptainDialogProvider></CaptainErrorBoundary>
    </BrowserRouter>
  </React.StrictMode>
));