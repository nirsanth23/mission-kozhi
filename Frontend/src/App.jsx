import React from "react";
import { Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import Login from "./features/auth/pages/Login";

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
      to={`/doctor/patients/${id}${suffix}${location.search || ""}${location.hash || ""}`}
      state={location.state}
      replace
    />
  );
}

function App() {
  return (
    <Routes>
      {/* Default */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Login */}
      <Route path="/login" element={<Login />} />

      {/* Feature Routes */}
      {LabRoutes()}
      {AdminRoutes()}
      {NurseRoutes()}
      <Route path="/doctor/*" element={<DoctorRoutes />} />
      <Route path="/receptionist/*" element={<ReceptionistLayout />} />

      {/* Legacy Doctor Paths */}
      <Route path="/dashboard" element={<LegacyDoctorRedirect to="/doctor" />} />
      <Route path="/appointments" element={<LegacyDoctorRedirect to="/doctor/appointments" />} />
      <Route path="/patients" element={<LegacyDoctorRedirect to="/doctor/patients" />} />
      <Route path="/reports" element={<LegacyDoctorRedirect to="/doctor/reports" />} />
      <Route path="/ward" element={<LegacyDoctorRedirect to="/doctor/ward" />} />
      <Route path="/settings" element={<LegacyDoctorRedirect to="/doctor/settings" />} />
      <Route path="/notifications" element={<LegacyDoctorRedirect to="/doctor/notifications" />} />
      <Route path="/patients/:id" element={<LegacyDoctorPatientRedirect />} />
      <Route path="/patients/:id/add-notes" element={<LegacyDoctorPatientRedirect suffix="/add-notes" />} />
      <Route path="/patients/:id/prescribe" element={<LegacyDoctorPatientRedirect suffix="/prescribe" />} />
      <Route path="/patients/:id/request-test" element={<LegacyDoctorPatientRedirect suffix="/request-test" />} />

      {/* Pharmacist Routes */}
      <Route element={<MainLayout />}>
        <Route path="/pharmacist" element={<Dashboard />} />
        <Route path="/prescriptions" element={<Prescriptions />} />
        <Route path="/pending-prescriptions" element={<PendingPrescriptions />} />
        <Route path="/prescription/:pid" element={<PrescriptionDetails />} />
        <Route path="/patient-history" element={<PatientHistory />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/medicines" element={<Medicines />} />
        <Route path="/medicines/:medicineId" element={<MedicineDetails />} />
        <Route path="/medicines/new" element={<AddNewMedicine />} />
        <Route path="/medicines/:medicineId/edit" element={<EditMedicine />} />
        <Route path="/medicine-groups" element={<MedicineGroups />} />
        <Route path="/medicine-groups/:groupName" element={<MedicineGroupDetails />} />
        <Route path="/medicine-groups/new" element={<AddNewGroup />} />
        <Route path="/report-details" element={<ReportDetails />} />
        <Route path="/report-details/:id" element={<TransactionDetail />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/settings/profile" element={<ProfileSettings />} />
        <Route path="/medicine-groups/:groupId/edit" element={<EditGroup />} />
        <Route path="/medicines/:medicineId/add-stock" element={<AddMedicineStock />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
