import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import DashboardAdminPage from "./pages/DashboardAdminPage";
import DashboardClientPage from "./pages/DashboardClientPage";
import DashboardShieldPage from "./pages/DashboardShieldPage";
import LandingPage from "./pages/LandingPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard/client" element={<DashboardClientPage />} />
        <Route path="/dashboard/shield" element={<DashboardShieldPage />} />
        <Route path="/dashboard/admin" element={<DashboardAdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
