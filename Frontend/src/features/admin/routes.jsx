import React from "react";
import { Route, Navigate } from "react-router-dom";

import AdminLayout from "./components/AdminLayout";
import DoctorList from "./pages/DoctorList";

// Small local auth guard for the admin feature routes (frontend-only)
function RequireAdminAuth({ children }) {
  const session =
    localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");

  if (!session) return <Navigate to="/login" replace />;

  return children;
}

export default function AdminRoutes() {
  return (
    <Route
      path="/admin"
      element={
        <RequireAdminAuth>
          <AdminLayout />
        </RequireAdminAuth>
      }
    >
      <Route index element={<div className="p-6">Dashboard coming soon</div>} />
      <Route path="management/doctors" element={<DoctorList />} />

      <Route path="management/nurses" element={<div className="p-6">Nurses page coming soon</div>} />
      <Route path="management/receptionists" element={<div className="p-6">Receptionists page coming soon</div>} />
      <Route path="management/lab-technicians" element={<div className="p-6">Lab Technicians page coming soon</div>} />
      <Route path="management/pharmacists" element={<div className="p-6">Pharmacists page coming soon</div>} />
      <Route path="management/patients" element={<div className="p-6">Patients page coming soon</div>} />

      <Route path="reports" element={<div className="p-6">Reports page coming soon</div>} />
      <Route path="ward" element={<div className="p-6">Ward page coming soon</div>} />
      <Route path="settings" element={<div className="p-6">Settings page coming soon</div>} />
    </Route>
  );
}
