import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./features/auth/pages/Login";

// Feature routes
import LabRoutes from "./features/lab/routes";
import AdminRoutes from "./features/admin/routes";
import NurseRoutes from "./features/nurse/routes";
import DoctorRoutes from "./features/doctor/routes.jsx";
import ReceptionistLayout from "./features/receiptionist/routes.jsx";
import PharmacistRoutes from "./features/pharmacist/Routes.jsx";

function App() {
    return (
        <Routes>
            {/* Default */}
            <Route path="/" element={<Navigate to="/login" replace />} />

            {/* Login */}
            <Route path="/login" element={<Login />} />

            {/* Feature Routes */}
            {LabRoutes()}
            {AdminRoutes()}
            {NurseRoutes()}
            <Route path="/doctor/*" element={<DoctorRoutes />} />
            <Route path="/receptionist/*" element={<ReceptionistLayout />} />
            {PharmacistRoutes()}

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
    );
}

export default App;