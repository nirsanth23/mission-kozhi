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
