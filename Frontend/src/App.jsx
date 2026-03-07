import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { NurseProfileProvider } from "./features/nurse/context/NurseProfileContext";

// Nurse Pages
import NurseDashboard from "./features/nurse/pages/NurseDashboard";
import NursePatients from "./features/nurse/pages/NursePatients";
import NursePatientTransfer from "./features/nurse/pages/NursePatientTransfer";
import NurseAdmissions from "./features/nurse/pages/NurseAdmissions";
import NurseBedWard from "./features/nurse/pages/NurseBedWard";
import NurseVitals from "./features/nurse/pages/NurseVitals";
import NurseAddVitals from "./features/nurse/pages/NurseAddVitals";
import NurseDailyNotes from "./features/nurse/pages/NurseDailyNotes";
import NurseEditAppointment from "./features/nurse/pages/NurseEditAppointment";
import NurseEmergencyBeds from "./features/nurse/pages/NurseEmergencyBeds";
import NurseInventory from "./features/nurse/pages/NurseInventory";
import NurseNotifications from "./features/nurse/pages/NurseNotifications";
import NurseSettings from "./features/nurse/pages/NurseSettings";

// Admin Pages
import AdminLayout from "./features/admin/components/AdminLayout";
import AdminDashboard from "./features/admin/pages/AdminDashboard";
import AdminNursesList from "./features/admin/pages/AdminNursesList";
import AdminReportsList from "./features/admin/pages/AdminReportsList";

function App() {
  return (
    <NurseProfileProvider>
      <Routes>
        {/* Redirect Root to Admin Dashboard */}
        <Route path="/" element={<Navigate to="/admin" replace />} />
        
        {/* Nurse Portal Routes */}
        <Route path="/nurse" element={<NurseDashboard />} />
        <Route path="/nurse/patients" element={<NursePatients />} />
        <Route path="/nurse/patient-transfer" element={<NursePatientTransfer />} />
        <Route path="/nurse/admissions" element={<NurseAdmissions />} />
        <Route path="/nurse/beds" element={<NurseBedWard />} />
        <Route path="/nurse/vitals" element={<NurseVitals />} />
        <Route path="/nurse/vitals/add/:id" element={<NurseAddVitals />} />
        <Route path="/nurse/daily-notes" element={<NurseDailyNotes />} />
        <Route path="/nurse/appointments/edit/:id" element={<NurseEditAppointment />} />
        <Route path="/nurse/emergency-beds" element={<NurseEmergencyBeds />} />
        <Route path="/nurse/inventory" element={<NurseInventory />} />
        <Route path="/nurse/notifications" element={<NurseNotifications />} />
        <Route path="/nurse/settings" element={<NurseSettings />} />

        {/* Admin Portal Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="management/nurses" element={<AdminNursesList />} />
          <Route path="reports" element={<AdminReportsList />} />
        </Route>
      </Routes>
    </NurseProfileProvider>
  );
}

export default App;
