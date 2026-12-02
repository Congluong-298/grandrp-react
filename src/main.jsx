import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/base.css";
import "./styles/landing.css";
import "./styles/dashboard.css";
import { installMockApi } from "./lib/mockApi";
import App from "./App";

installMockApi();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
