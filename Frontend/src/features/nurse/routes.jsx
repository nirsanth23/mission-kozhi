import { Route, Outlet } from "react-router-dom";
import { NurseProfileProvider } from "./context/NurseProfileContext";
import { ModalProvider } from "../../components/ModalProvider";
import NurseDashboard from "./pages/NurseDashboard";
import NurseBedWard from "./pages/NurseBedWard";
import NurseSettings from "./pages/NurseSettings";

// New page imports
import PatientAdmissionIntake from "./pages/PatientAdmissionIntake";
import OTSchedule from "./pages/OTSchedule";
import IntraoperativeCare from "./pages/IntraoperativeCare";
import SurgeryHistory from "./pages/SurgeryHistory";
import PatientDischargeManagement from "./pages/PatientDischargeManagement";
import NursePatientList from "./pages/NursePatientList";
import NursePhysicians from "./pages/NursePhysicians";
import NurseInventory from "./pages/NurseInventory";
import HeadNurseWardIncharge from "./pages/HeadNurseWardIncharge";
import HeadNurseSchedule from "./pages/HeadNurseSchedule";
import WardInchargeInpatientRegistration from "./pages/WardInchargeInpatientRegistration";
import NurseSupplyRequest from "./pages/NurseSupplyRequest";
import NurseServiceCharges from "./pages/NurseServiceCharges";
import NurseFoodRequest from "./pages/NurseFoodRequest";
import NurseOutpatientDressing from "./pages/NurseOutpatientDressing";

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
        <ModalProvider>
          <div style={{ display: 'contents' }}>
            <Outlet />
          </div>
        </ModalProvider>
      </NurseProfileProvider>
    }>
      <Route index element={<NurseDashboard />} />
      <Route path="ot-schedule" element={<OTSchedule />} />
      <Route path="intraoperative-care" element={<IntraoperativeCare />} />
      <Route path="surgery-history" element={<SurgeryHistory />} />
      <Route path="admissions" element={<PatientAdmissionIntake />} />
      <Route path="ward-admission" element={<WardInchargeInpatientRegistration />} />
      <Route path="beds" element={<NurseBedWard />} />
      <Route path="physicians" element={<NursePhysicians />} />
      <Route path="inventory" element={<NurseInventory />} />
      <Route path="supply-request" element={<NurseSupplyRequest />} />
      <Route path="service-charges" element={<NurseServiceCharges />} />
      <Route path="food-requests" element={<NurseFoodRequest />} />
      <Route path="discharge-management" element={<PatientDischargeManagement />} />
      <Route path="dressing-requests" element={<NurseOutpatientDressing />} />
      <Route path="settings" element={<NurseSettings />} />
      <Route path="patients" element={<NursePatientList />} />
      
      {/* Head Nurse Routes */}
      <Route path="head-nurse/ward-incharge" element={<HeadNurseWardIncharge />} />
      <Route path="head-nurse/schedule" element={<HeadNurseSchedule />} />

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

