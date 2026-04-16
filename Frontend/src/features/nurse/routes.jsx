import { Route, Outlet } from "react-router-dom";
import { NurseProfileProvider } from "./context/NurseProfileContext";
import NurseDashboard from "./pages/NurseDashboard";
import NursePatients from "./pages/NursePatients";
import NurseVitals from "./pages/NurseVitals";
import NurseAdmissions from "./pages/NurseAdmissions";
import NurseBedWard from "./pages/NurseBedWard";
import NurseDailyNotes from "./pages/NurseDailyNotes";
import NurseEmergencyBeds from "./pages/NurseEmergencyBeds";
import NurseInventory from "./pages/NurseInventory";
import NurseNotifications from "./pages/NurseNotifications";
import NursePatientTransfer from "./pages/NursePatientTransfer";
import NurseSettings from "./pages/NurseSettings";
import NurseAddVitals from "./pages/NurseAddVitals";
import NurseEditAppointment from "./pages/NurseEditAppointment";
import NurseMAR from "./pages/NurseMAR";
import NurseLabIntegration from "./pages/NurseLabIntegration";
import NurseDoctorCoordination from "./pages/NurseDoctorCoordination";

export default function NurseRoutes() {
  return (
    <Route path="/nurse" element={
      <NurseProfileProvider>
        <div style={{ display: 'contents' }}>
          {/* This wrapper div handles React Router requirements for nested routes */}
          <Outlet />
        </div>
      </NurseProfileProvider>
    }>
      <Route index element={<NurseDashboard />} />
      <Route path="patients" element={<NursePatients />} />
      <Route path="vitals" element={<NurseVitals />} />
      <Route path="vitals/add/:id" element={<NurseAddVitals />} />
      <Route path="admissions" element={<NurseAdmissions />} />
      <Route path="beds" element={<NurseBedWard />} />
      <Route path="daily-notes" element={<NurseDailyNotes />} />
      <Route path="emergency-beds" element={<NurseEmergencyBeds />} />
      <Route path="inventory" element={<NurseInventory />} />
      <Route path="notifications" element={<NurseNotifications />} />
      <Route path="patient-transfer" element={<NursePatientTransfer />} />
      <Route path="settings" element={<NurseSettings />} />
      <Route path="appointments/edit/:id" element={<NurseEditAppointment />} />
      <Route path="mar" element={<NurseMAR />} />
      <Route path="lab" element={<NurseLabIntegration />} />
      <Route path="coordination" element={<NurseDoctorCoordination />} />
    </Route>
  );
}
