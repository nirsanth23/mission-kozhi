import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import NurseDashboard from "./pages/nurse/NurseDashboard";
import NurseAdmissions from "./pages/nurse/NurseAdmissions";
import NurseBedWard from "./pages/nurse/NurseBedWard";
import NurseVitals from "./pages/nurse/NurseVitals";
import NurseAddVitals from "./pages/nurse/NurseAddVitals";
import NurseDailyNotes from "./pages/nurse/NurseDailyNotes";
import NursePatientTransfer from "./pages/nurse/NursePatientTransfer";
import NurseInventory from "./pages/nurse/NurseInventory";
import NurseEmergencyBeds from "./pages/nurse/NurseEmergencyBeds";
import NurseNotifications from "./pages/nurse/NurseNotifications";
import NurseSettings from "./pages/nurse/NurseSettings";
import NursePatients from "./pages/nurse/NursePatients";
import NurseEditAppointment from "./pages/nurse/NurseEditAppointment";
import { NurseProfileProvider } from "./context/NurseProfileContext";



export default function App() {
  return (
    <NurseProfileProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/nurse" replace />} />

          <Route path="/nurse" element={<NurseDashboard />} />
          <Route path="/nurse/admissions" element={<NurseAdmissions />} />
          <Route path="/nurse/beds" element={<NurseBedWard />} />
          <Route path="/nurse/vitals" element={<NurseVitals />} />
          <Route path="/nurse/vitals/add/:id" element={<NurseAddVitals />} />

          <Route path="/nurse/notes" element={<NurseDailyNotes />} />
          <Route path="/nurse/transfer" element={<NursePatientTransfer />} />
          <Route path="/nurse/inventory" element={<NurseInventory />} />
          <Route path="/nurse/emergency-beds" element={<NurseEmergencyBeds />} />
          <Route path="/nurse/notifications" element={<NurseNotifications />} />
          <Route path="/nurse/patients" element={<NursePatients />} />
          <Route path="/nurse/appointments/edit/:id" element={<NurseEditAppointment />} />
          <Route path="/nurse/settings" element={<NurseSettings />} />


          {/* Settings intentionally excluded */}
          <Route path="*" element={<Navigate to="/nurse" replace />} />
        </Routes>
      </BrowserRouter>
    </NurseProfileProvider>
  );
}
