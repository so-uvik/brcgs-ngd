import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App";
import MockAdapter from "axios-mock-adapter";
import axiosApi from "./components/Api/Axios";
import "./views/Administration/HomePage/http/fakeHomePageBackend";

// This folder has no backend: the import above answers the home page routes, and this line the visibility check
// the Administration page makes; the rest goes on as normal.
new MockAdapter(axiosApi, { onNoMatch: "passthrough" }).onGet(/getAdministrationHomePageVisibility$/).reply(200, true);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
