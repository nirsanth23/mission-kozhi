import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import NurseDashboard from "./pages/nurse/NurseDashboard";
import NursePatients from "./pages/nurse/NursePatients";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default route */}
        <Route path="/" element={<Navigate to="/nurse" replace />} />

        {/* Nurse routes */}
        <Route path="/nurse" element={<NurseDashboard />} />
        <Route path="/nurse/patients" element={<NursePatients />} />
      </Routes>
    </BrowserRouter>
  );
}
