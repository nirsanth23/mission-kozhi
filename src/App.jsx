import { BrowserRouter, Routes, Route } from "react-router-dom";

import NurseDashboard from "./pages/nurse/NurseDashboard";
import NursePatients from "./pages/nurse/NursePatients";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/nurse" element={<NurseDashboard />} />
        <Route path="/nurse/patients" element={<NursePatients />} />
      </Routes>
    </BrowserRouter>
  );
}
