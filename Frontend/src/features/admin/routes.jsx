import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AdminLayout from './component/AdminLayout';
import AdminDashboard from './pages/Dashboard';
import AdminSettings from './pages/Settings';
import HospitalProfile from './pages/HospitalProfile';
import DepartmentLabSettings from './pages/DepartmentLabSettings';
import RoleManagement from './pages/RoleManagement';
import NotificationsPage from './pages/Notifications';
import PlaceholderPage from './pages/PlaceholderPage';

function AdminRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="settings/hospital-profile" element={<HospitalProfile />} />
          <Route path="settings/department-lab" element={<DepartmentLabSettings />} />
          <Route path="settings/role-management" element={<RoleManagement />} />
          <Route path="management/doctors" element={<PlaceholderPage title="Doctor Management" />} />
          <Route path="management/nurses" element={<PlaceholderPage title="Nurse Management" />} />
          <Route path="management/receptionists" element={<PlaceholderPage title="Receptionist Management" />} />
          <Route path="management/lab-technicians" element={<PlaceholderPage title="Lab Technician Management" />} />
          <Route path="management/pharmacists" element={<PlaceholderPage title="Pharmacist Management" />} />
          <Route path="management/patients" element={<PlaceholderPage title="Patient Management" />} />
          <Route path="reports" element={<PlaceholderPage title="Report Details" />} />
          <Route path="ward" element={<PlaceholderPage title="Ward" />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin/settings" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AdminRoutes;
import React from "react";
import { Route } from "react-router-dom";

import AdminLayout from "./components/AdminLayout";
import AdminDashboard from "./pages/AdminDashboard";
import AdminReportsList from "./pages/AdminReportsList";
import AdminWard from "./pages/AdminWard";


// Small local auth guard for the admin feature routes (frontend-only)
function RequireAdminAuth({ children }) {
    const session =
        localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");

    // For development: if no session exists, create a mock admin session
    if (!session) {
        const mockSession = {
            token: "mock-admin-token",
            username: "admin",
            role: "ADMIN",
            fullName: "System Administrator",
        };
        sessionStorage.setItem("hms_session", JSON.stringify(mockSession));
        return children;
    }

    return children;
}

export function adminRoutes() {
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
            {/* <Route path="add-user" element={<AddUserRole />} /> */}
            {/* <Route path="management/doctors" element={<DoctorList />} /> */}
            {/* <Route path="management/nurses" element={<NurseList />} /> */}
            {/* <Route path="management/receptionists" element={<ReceptionistList />} /> */}
            {/* <Route path="management/lab-technicians" element={<LabTechnicianList />} /> */}
            {/* <Route path="management/pharmacists" element={<PharmacistList />} /> */}
            {/* <Route path="management/patients" element={<div className="p-6">Patients page coming soon</div>} /> */}
            <Route path="reports" element={<AdminReportsList />} />
            <Route path="ward" element={<AdminWard />} />
            <Route path="settings" element={<div className="p-6">Settings page coming soon</div>} />
        </Route>
    );
}

export default adminRoutes;
