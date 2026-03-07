import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./features/lab/pages/Login";

// Feature routes
import LabRoutes from "./features/lab/routes";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Default */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Login */}
        <Route path="/login" element={<Login />} />
  {/* LAB ROUTES (moved to feature file) */}
  {LabRoutes()}


        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
