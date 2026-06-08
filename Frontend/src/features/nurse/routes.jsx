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
    </Route>
  );
}
