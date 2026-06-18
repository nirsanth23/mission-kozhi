import { Route, Outlet } from "react-router-dom";
import { NurseProfileProvider } from "./context/NurseProfileContext";
import NurseDashboard from "./pages/NurseDashboard";
import NurseBedWard from "./pages/NurseBedWard";
import NurseSettings from "./pages/NurseSettings";

// New page imports
import PatientDischargeBeds from "./pages/PatientDischargeBeds";
import PatientAdmissionIntake from "./pages/PatientAdmissionIntake";
import OTSchedule from "./pages/OTSchedule";
import PatientDischargeManagement from "./pages/PatientDischargeManagement";
import NursePhysicians from "./pages/NursePhysicians";
import NurseInventory from "./pages/NurseInventory";

// Restored legacy pages
import NurseVitals from "./pages/NurseVitals";
import NurseAddVitals from "./pages/NurseAddVitals";
import NurseDailyNotes from "./pages/NurseDailyNotes";
import NurseEmergencyBeds from "./pages/NurseEmergencyBeds";
import NurseNotifications from "./pages/NurseNotifications";
import NursePatientTransfer from "./pages/NursePatientTransfer";
import NurseSchedule from "./pages/NurseSchedule";
import NurseInpatientServices from "./pages/NurseInpatientServices";

export default function NurseRoutes() {
  return (
    <Route path="/nurse" element={
      <NurseProfileProvider>
        <div style={{ display: 'contents' }}>
          <Outlet />
        </div>
      </NurseProfileProvider>
    }>
      <Route index element={<NurseDashboard />} />
      <Route path="ot-schedule" element={<OTSchedule />} />
      <Route path="admissions" element={<PatientAdmissionIntake />} />
      <Route path="admissions/discharge" element={<PatientDischargeBeds />} />
      <Route path="beds" element={<NurseBedWard />} />
      <Route path="physicians" element={<NursePhysicians />} />
      <Route path="inventory" element={<NurseInventory />} />
      <Route path="discharge-management" element={<PatientDischargeManagement />} />
      <Route path="settings" element={<NurseSettings />} />
      
      {/* Restored legacy routes */}
      <Route path="vitals" element={<NurseVitals />} />
      <Route path="vitals/add/:id" element={<NurseAddVitals />} />
      <Route path="schedule" element={<NurseSchedule />} />
      <Route path="daily-notes" element={<NurseDailyNotes />} />
      <Route path="emergency-beds" element={<NurseEmergencyBeds />} />
      <Route path="notifications" element={<NurseNotifications />} />
      <Route path="patient-transfer" element={<NursePatientTransfer />} />
      <Route path="inpatient-services" element={<NurseInpatientServices />} />
    </Route>
  );
}

