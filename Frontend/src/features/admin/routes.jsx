import React from "react";
import { Route, Navigate } from "react-router-dom";

import AdminLayout from "./components/AdminLayout";
import AdminDashboard from "./pages/AdminDashboard";
import DoctorList from "./pages/DoctorList";
import AdminWard from "./pages/AdminWard";
import AdminReportsList from "./pages/AdminReportsList";
import AddUserRole from "./pages/AddUserRole";
import NurseList from "./pages/NurseList";
import PharmacistList from "./pages/PharmacistList";
import LabTechnicianList from "./pages/LabTechnicianList";
import ReceptionistList from "./pages/ReceptionistList";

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
      <Route index element={<AdminDashboard />} />
      <Route path="add-user" element={<AddUserRole />} />
      <Route path="management/doctors" element={<DoctorList />} />

      <Route path="management/nurses" element={<NurseList />} />
      <Route path="management/receptionists" element={<ReceptionistList />} />
      <Route path="management/lab-technicians" element={<LabTechnicianList />} />
      <Route path="management/pharmacists" element={<PharmacistList />} />
      <Route path="management/patients" element={<div className="p-6">Patients page coming soon</div>} />

      <Route path="reports" element={<AdminReportsList />} />
      <Route path="ward" element={<AdminWard />} />
      <Route path="settings" element={<div className="p-6">Settings page coming soon</div>} />
    </Route>
  );
}
