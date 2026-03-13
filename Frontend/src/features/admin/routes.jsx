import React from 'react';
import { Navigate, Route } from 'react-router-dom';

import AdminLayout from "./components/AdminLayout";
import AdminDashboard from "./pages/AdminDashboard";
import AdminReportsList from "./pages/AdminReportsList";
import AdminWard from "./pages/AdminWard";
import AdminSettings from "./pages/Settings";
import HospitalProfile from "./pages/HospitalProfile";
import DepartmentLabSettings from "./pages/DepartmentLabSettings";
import RoleManagement from "./pages/RoleManagement";
import DutySchedule from "./pages/DutySchedule";
import DoctorDutyFee from "./pages/DoctorDutyFee";
import ServicesLabPricing from "./pages/ServicesLabPricing";
import NotificationsPage from "./pages/Notifications";
import PlaceholderPage from "./pages/PlaceholderPage";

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
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="reports" element={<AdminReportsList />} />
            <Route path="ward" element={<AdminWard />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="settings/hospital-profile" element={<HospitalProfile />} />
            <Route path="settings/department-lab" element={<DepartmentLabSettings />} />
            <Route path="settings/role-management" element={<RoleManagement />} />
            <Route path="settings/doctordutyfee" element={<DoctorDutyFee />} />
            <Route path="settings/dutyschedule" element={<DutySchedule />} />
            <Route path="settings/servicelabpricing" element={<ServicesLabPricing />} />
            <Route path="management/doctors" element={<PlaceholderPage title="Doctor Management" />} />
            <Route path="management/nurses" element={<PlaceholderPage title="Nurse Management" />} />
            <Route path="management/receptionists" element={<PlaceholderPage title="Receptionist Management" />} />
            <Route path="management/lab-technicians" element={<PlaceholderPage title="Lab Technician Management" />} />
            <Route path="management/pharmacists" element={<PlaceholderPage title="Pharmacist Management" />} />
            <Route path="management/patients" element={<PlaceholderPage title="Patient Management" />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
    );
}

export default adminRoutes;
