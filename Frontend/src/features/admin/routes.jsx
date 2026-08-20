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

import HospitalProfile from "./pages/HospitalProfile";
import DepartmentLabSettings from "./pages/DepartmentLabSettings";
import AddDepartment from "./pages/AddDepartment";
import DutySchedule from "./pages/DutySchedule";
import DoctorDutyFee from "./pages/DoctorDutyFee";
import ServicesLabPricing from "./pages/ServicesLabPricing";
import LabTestManagement from "./pages/LabTestManagement";
import NotificationsPage from "./pages/Notifications";
import PlaceholderPage from "./pages/PlaceholderPage";
import UserProfile from "./pages/UserProfile";
import UserRoleManagement from "./pages/UserRoleManagement";
import SecuritySettings from "./pages/SecuritySettings";
import SystemAuditLogs from "./pages/SystemAuditLogs";
import InventoryControl from "./pages/InventoryControl";
import AddInventoryStock from "./pages/AddInventoryStock";
import AddNewMedicine from "./pages/AddNewMedicine";
import BloodBank from "./pages/BloodBank";
import AddBloodUnit from "./pages/AddBloodUnit";
import Assets from "./pages/Assets";
import OperationTheatre from "./pages/OperationTheatre";
import LinenLaundry from "./pages/LinenLaundry";
import SupplierManagement from "./pages/SupplierManagement";
import PendingRequests from "./pages/PendingRequests";
import ReportsAnalytics from "./pages/ReportsAnalytics";
import AmbulanceManagement from "./pages/AmbulanceManagement";
import BillingAnalytics from "./pages/BillingAnalytics";
import InsuranceClaims from "./pages/InsuranceClaims";
import WasteManagement from "./pages/WasteManagement";
import DisposalDispatchManagement from "./pages/DisposalDispatchManagement";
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
  const isDevMockEnabled = false; // Disabled since mock tokens are removed from backend

  console.log("RequireAdminAuth guard check:", {
    path: window.location.pathname,
    hasSession: !!session,
    role: session?.role,
    token: session?.token,
    isDevMockEnabled
  });

  // If there is no valid session
  if (!session || typeof session !== "object") {
    console.log("RequireAdminAuth: Redirecting to login because session is missing.");
    // No session and no mock allowed: redirect to login
    return <Navigate to="/login" replace />;
  }

  // Deny access when a non-admin session is present
  const userRole = session.role ? session.role.toUpperCase() : "";
  if (!userRole.includes("ADMIN") || !session.token) {
    console.log("RequireAdminAuth: Role is not ADMIN or token is missing.", { userRole, hasToken: !!session.token });
    console.log("RequireAdminAuth: Redirecting to login due to unauthorized role/token.");
    return <Navigate to="/login" replace />;
  }

  console.log("RequireAdminAuth: Access granted to admin route.");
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
      <Route path="management/users" element={<UserRoleManagement />} />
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

      {/* Figma Specific Module Routes */}
      <Route path="inventory-control" element={<InventoryControl />} />
      <Route path="inventory-control-add" element={<AddInventoryStock />} />
      <Route path="inventory-control-add-medicine" element={<AddNewMedicine />} />
      <Route path="inventory-control/add-medicine" element={<AddNewMedicine />} />
      <Route path="inventory-control/pending-requests" element={<PendingRequests />} />
      <Route path="inventory-control/reports-analytics" element={<ReportsAnalytics />} />
      <Route path="inventory-control/suppliers" element={<SupplierManagement />} />
      <Route path="billing" element={<BillingAnalytics />} />
      <Route path="ambulance" element={<AmbulanceManagement />} />
      <Route path="operation-theatre" element={<OperationTheatre />} />
      <Route path="insurance" element={<InsuranceClaims />} />
      <Route path="insurance-claims" element={<InsuranceClaims />} />
      <Route path="blood-bank" element={<BloodBank />} />
      <Route path="blood-bank/add" element={<AddBloodUnit />} />
      <Route path="blood-bank/edit/:id" element={<AddBloodUnit />} />
      <Route path="assets" element={<Assets />} />
      <Route path="disposal-dispatch" element={<DisposalDispatchManagement />} />

      <Route path="laundry" element={<LinenLaundry />} />
      <Route path="laundry/add" element={<AddInventoryStock fixedCategory="Laundry" hideBatchAndExpiry={true} />} />
      <Route path="waste" element={<WasteManagement />} />
      <Route path="audit-logs" element={<SystemAuditLogs />} />

      {/* Duty Schedule Routes */}
      <Route path="duty-schedule" element={<Navigate to="/admin/settings/dutyschedule" replace />} />
      <Route path="duty-schedule/doctor" element={<DoctorDutyFee />} />
      <Route path="duty-schedule/staff" element={<DutySchedule />} />

      {/* Settings - redirect to first sub-page */}
      <Route path="settings" element={<Navigate to="/admin/settings/hospital-profile" replace />} />
      <Route path="settings/hospital-profile" element={<HospitalProfile />} />
      <Route path="settings/department-lab" element={<DepartmentLabSettings />} />
      <Route path="settings/department-lab/add" element={<AddDepartment />} />
      <Route path="settings/department-lab/edit/:id" element={<AddDepartment />} />
      <Route path="settings/doctordutyfee" element={<DoctorDutyFee />} />
      <Route path="settings/dutyschedule" element={<DutySchedule />} />
      <Route path="settings/servicelabpricing" element={<ServicesLabPricing />} />
      <Route path="settings/lab-tests" element={<LabTestManagement />} />
      <Route path="settings/security" element={<SecuritySettings />} />
    </Route>
  );
}
