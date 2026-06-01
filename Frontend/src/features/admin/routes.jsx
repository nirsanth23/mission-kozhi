import React from "react";
import { Route, Navigate } from "react-router-dom";

import AdminLayout from "./components/AdminLayout";
import AdminDashboard from "./pages/AdminDashboard";
import DoctorList from "./pages/DoctorList";
import AdminWard from "./pages/AdminWard";
import AdminReportsList from "./pages/AdminReportsList";
import AdminReportDetails from "./pages/AdminReportDetails";
import AddUserRole from "./pages/AddUserRole";
import NurseList from "./pages/NurseList";
import PharmacistList from "./pages/PharmacistList";
import LabTechnicianList from "./pages/LabTechnicianList";
import ReceptionistList from "./pages/ReceptionistList";
import AdminSettings from "./pages/Settings";
import HospitalProfile from "./pages/HospitalProfile";
import DepartmentLabSettings from "./pages/DepartmentLabSettings";
import RoleManagement from "./pages/RoleManagement";
import DutySchedule from "./pages/DutySchedule";
import DoctorDutyFee from "./pages/DoctorDutyFee";
import ServicesLabPricing from "./pages/ServicesLabPricing";
import NotificationsPage from "./pages/Notifications";
import PlaceholderPage from "./pages/PlaceholderPage";
import UserProfile from "./pages/UserProfile";
import SecuritySettings from "./pages/SecuritySettings";
import { MedicineProvider } from "../pharmacist/context/MedicineContext.jsx";


// Small local auth guard for the admin feature routes (frontend-only)
function RequireAdminAuth({ children }) {
  const sessionString =
    localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");

  let session = null;
  if (sessionString) {
    try {
      session = JSON.parse(sessionString);
    } catch (e) {
      session = null;
    }
  }

  // Explicit dev flag to allow a mock admin session for local development only
  const isDevMockEnabled =
    typeof process !== "undefined" &&
    process.env &&
    process.env.REACT_APP_ENABLE_ADMIN_MOCK === "true";

  // If there is no valid session
  if (!session || typeof session !== "object") {
    if (isDevMockEnabled) {
      const mockSession = {
        token: "mock-admin-token",
        username: "admin",
        role: "ADMIN",
        fullName: "System Administrator",
      };
      sessionStorage.setItem("hms_session", JSON.stringify(mockSession));
      return children;
    }

    // No session and no mock allowed: redirect to login
    return <Navigate to="/login" replace />;
  }

  // Deny access when a non-admin session is present
  const userRole = session.role ? session.role.toUpperCase() : "";
  if (!userRole.includes("ADMIN") || !session.token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function AdminRoutes() {
  return (
    <Route
      path="/admin"
      element={
        <RequireAdminAuth>
          <MedicineProvider>
            <AdminLayout />
          </MedicineProvider>
        </RequireAdminAuth>
      }
    >
      <Route index element={<AdminDashboard />} />
      <Route path="dashboard" element={<AdminDashboard />} />
      <Route path="add-user" element={<AddUserRole />} />

      {/* Management */}
      <Route path="management/doctors" element={<DoctorList />} />
      <Route path="management/nurses" element={<NurseList />} />
      <Route path="management/receptionists" element={<ReceptionistList />} />
      <Route path="management/lab-technicians" element={<LabTechnicianList />} />
      <Route path="management/pharmacists" element={<PharmacistList />} />
      <Route path="management/user/:id" element={<UserProfile />} />
      <Route path="management/patients" element={<PlaceholderPage title="Patient Management" />} />

      {/* Pages */}
      <Route path="reports" element={<AdminReportsList />} />
      <Route path="reports/:id" element={<AdminReportDetails />} />
      <Route path="ward" element={<AdminWard />} />
      <Route path="notifications" element={<NotificationsPage />} />

      {/* Settings */}
      <Route path="settings" element={<AdminSettings />} />
      <Route path="settings/hospital-profile" element={<HospitalProfile />} />
      <Route path="settings/department-lab" element={<DepartmentLabSettings />} />
      <Route path="settings/role-management" element={<RoleManagement />} />
      <Route path="settings/doctordutyfee" element={<DoctorDutyFee />} />
      <Route path="settings/dutyschedule" element={<DutySchedule />} />
      <Route path="settings/servicelabpricing" element={<ServicesLabPricing />} />
      <Route path="settings/security" element={<SecuritySettings />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Route>
  );
}
