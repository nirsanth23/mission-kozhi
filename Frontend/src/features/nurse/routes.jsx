import { Route, Outlet } from "react-router-dom";
import { NurseProfileProvider } from "./context/NurseProfileContext";
import NurseDashboard from "./pages/NurseDashboard";
import NurseVitals from "./pages/NurseVitals";
import NurseBedWard from "./pages/NurseBedWard";
import NurseDailyNotes from "./pages/NurseDailyNotes";
import NurseEmergencyBeds from "./pages/NurseEmergencyBeds";
import NurseNotifications from "./pages/NurseNotifications";
import NursePatientTransfer from "./pages/NursePatientTransfer";
import NurseSettings from "./pages/NurseSettings";
import NurseAddVitals from "./pages/NurseAddVitals";
import NurseInpatientServices from "./pages/NurseInpatientServices";
import NurseSchedule from "./pages/NurseSchedule";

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
      <Route path="vitals" element={<NurseVitals />} />
      <Route path="vitals/add/:id" element={<NurseAddVitals />} />
      <Route path="schedule" element={<NurseSchedule />} />
      <Route path="beds" element={<NurseBedWard />} />
      <Route path="daily-notes" element={<NurseDailyNotes />} />
      <Route path="emergency-beds" element={<NurseEmergencyBeds />} />
      <Route path="notifications" element={<NurseNotifications />} />
      <Route path="patient-transfer" element={<NursePatientTransfer />} />
      <Route path="settings" element={<NurseSettings />} />
      <Route path="inpatient-services" element={<NurseInpatientServices />} />
    </Route>
  );
}
