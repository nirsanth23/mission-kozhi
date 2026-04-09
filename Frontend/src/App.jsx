import React from "react";
import { Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import Login from "./features/auth/pages/Login";
import { ROUTES } from "./routes.jsx";

// Feature routes
import LabRoutes from "./features/lab/routes";
import AdminRoutes from "./features/admin/routes";
import NurseRoutes from "./features/nurse/routes";
import DoctorRoutes from "./features/doctor/routes.jsx";
import ReceptionistLayout from "./features/receiptionist/routes.jsx";

// Pharmacist features
import MainLayout from "./features/pharmacist/layouts/MainLayout.jsx";
import Dashboard from "./features/pharmacist/pages/Dashboard.jsx";
import Prescriptions from "./features/pharmacist/pages/Prescriptions.jsx";
import PendingPrescriptions from "./features/pharmacist/pages/PendingPrescriptions.jsx";
import PrescriptionDetails from "./features/pharmacist/pages/PrescriptionDetails.jsx";
import PatientHistory from "./features/pharmacist/pages/PatientHistory.jsx";
import Inventory from "./features/pharmacist/pages/Inventory.jsx";
import Medicines from "./features/pharmacist/pages/Medicines.jsx";
import MedicineDetails from "./features/pharmacist/pages/MedicineDetails.jsx";
import AddNewMedicine from "./features/pharmacist/pages/AddNewMedicine.jsx";
import EditMedicine from "./features/pharmacist/pages/EditMedicine.jsx";
import MedicineGroups from "./features/pharmacist/pages/MedicineGroups.jsx";
import MedicineGroupDetails from "./features/pharmacist/pages/MedicineGroupDetails.jsx";
import AddNewGroup from "./features/pharmacist/pages/AddNewGroup.jsx";
import ReportDetails from "./features/pharmacist/pages/ReportDetails.jsx";
import TransactionDetail from "./features/pharmacist/pages/TransactionDetail.jsx";
import Settings from "./features/pharmacist/pages/Settings.jsx";
import ProfileSettings from "./features/pharmacist/pages/ProfileSettings.jsx";
import EditGroup from "./features/pharmacist/pages/EditGroup.jsx";
import AddMedicineStock from "./features/pharmacist/pages/AddMedicineStock.jsx";

function LegacyDoctorRedirect({ to }) {
  const location = useLocation();
  return (
    <Navigate
      to={`${to}${location.search || ""}${location.hash || ""}`}
      state={location.state}
      replace
    />
  );
}

function LegacyDoctorPatientRedirect({ suffix = "" }) {
  const location = useLocation();
  const { id } = useParams();
  return (
    <Navigate
      to={`${ROUTES.DOCTOR.BASE}/patients/${id}${suffix}${location.search || ""}${location.hash || ""}`}
      state={location.state}
      replace
    />
  );
}

function App() {
  return (
    <Routes>
      {/* Default */}
      <Route path={ROUTES.ROOT} element={<Navigate to={ROUTES.LOGIN} replace />} />

      {/* Login */}
      <Route path={ROUTES.LOGIN} element={<Login />} />

      {/* Feature Routes */}
      {LabRoutes()}
      {AdminRoutes()}
      {NurseRoutes()}
      <Route path={ROUTES.DOCTOR.WILDCARD} element={<DoctorRoutes />} />
      <Route path={ROUTES.RECEPTIONIST.WILDCARD} element={<ReceptionistLayout />} />

      {/* Legacy Doctor Paths */}
      <Route path={ROUTES.LEGACY_DOCTOR.DASHBOARD} element={<LegacyDoctorRedirect to={ROUTES.DOCTOR.BASE} />} />
      <Route path={ROUTES.LEGACY_DOCTOR.APPOINTMENTS} element={<LegacyDoctorRedirect to={ROUTES.DOCTOR.APPOINTMENTS} />} />
      <Route path={ROUTES.LEGACY_DOCTOR.PATIENTS} element={<LegacyDoctorRedirect to={ROUTES.DOCTOR.PATIENTS} />} />
      <Route path={ROUTES.LEGACY_DOCTOR.REPORTS} element={<LegacyDoctorRedirect to={ROUTES.DOCTOR.REPORTS} />} />
      <Route path={ROUTES.LEGACY_DOCTOR.WARD} element={<LegacyDoctorRedirect to={ROUTES.DOCTOR.WARD} />} />
      <Route path={ROUTES.LEGACY_DOCTOR.SETTINGS} element={<LegacyDoctorRedirect to={ROUTES.DOCTOR.SETTINGS} />} />
      <Route path={ROUTES.LEGACY_DOCTOR.NOTIFICATIONS} element={<LegacyDoctorRedirect to={ROUTES.DOCTOR.NOTIFICATIONS} />} />
      <Route path={ROUTES.LEGACY_DOCTOR.PATIENT} element={<LegacyDoctorPatientRedirect />} />
      <Route path={ROUTES.LEGACY_DOCTOR.ADD_NOTES} element={<LegacyDoctorPatientRedirect suffix="/add-notes" />} />
      <Route path={ROUTES.LEGACY_DOCTOR.PRESCRIBE} element={<LegacyDoctorPatientRedirect suffix="/prescribe" />} />
      <Route path={ROUTES.LEGACY_DOCTOR.REQUEST_TEST} element={<LegacyDoctorPatientRedirect suffix="/request-test" />} />

      {/* Pharmacist Routes */}
      <Route element={<MainLayout />}>
        <Route path={ROUTES.PHARMACIST.DASHBOARD} element={<Dashboard />} />
        <Route path={ROUTES.PHARMACIST.PRESCRIPTIONS} element={<Prescriptions />} />
        <Route path={ROUTES.PHARMACIST.PENDING_PRESCRIPTIONS} element={<PendingPrescriptions />} />
        <Route path={ROUTES.PHARMACIST.PRESCRIPTION_DETAILS} element={<PrescriptionDetails />} />
        <Route path={ROUTES.PHARMACIST.PATIENT_HISTORY} element={<PatientHistory />} />
        <Route path={ROUTES.PHARMACIST.INVENTORY} element={<Inventory />} />
        <Route path={ROUTES.PHARMACIST.MEDICINES} element={<Medicines />} />
        <Route path={ROUTES.PHARMACIST.MEDICINE_DETAILS} element={<MedicineDetails />} />
        <Route path={ROUTES.PHARMACIST.NEW_MEDICINE} element={<AddNewMedicine />} />
        <Route path={ROUTES.PHARMACIST.EDIT_MEDICINE} element={<EditMedicine />} />
        <Route path={ROUTES.PHARMACIST.MEDICINE_GROUPS} element={<MedicineGroups />} />
        <Route path={ROUTES.PHARMACIST.MEDICINE_GROUP_DETAILS} element={<MedicineGroupDetails />} />
        <Route path={ROUTES.PHARMACIST.NEW_MEDICINE_GROUP} element={<AddNewGroup />} />
        <Route path={ROUTES.PHARMACIST.REPORT_DETAILS} element={<ReportDetails />} />
        <Route path={ROUTES.PHARMACIST.TRANSACTION_DETAILS} element={<TransactionDetail />} />
        <Route path={ROUTES.PHARMACIST.SETTINGS} element={<Settings />} />
        <Route path={ROUTES.PHARMACIST.PROFILE_SETTINGS} element={<ProfileSettings />} />
        <Route path={ROUTES.PHARMACIST.EDIT_GROUP} element={<EditGroup />} />
        <Route path={ROUTES.PHARMACIST.ADD_STOCK} element={<AddMedicineStock />} />
      </Route>

      {/* Fallback */}
      <Route path={ROUTES.FALLBACK} element={<Navigate to={ROUTES.LOGIN} replace />} />
    </Routes>
  );
}

export default App;
