import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ReceptionistLayout from "./features/receiptionist/routes";
import AdminLayout from "./features/admin/components/AdminLayout";
import DepartmentLabSettings from "./features/admin/pages/DepartmentLabSettings";
import AdminSettings from "./features/admin/pages/Settings";
import HospitalProfile from "./features/admin/pages/HospitalProfile";
import RoleManagement from "./features/admin/pages/RoleManagement";
import DutySchedule from "./features/admin/pages/DutySchedule";
import DoctorDutyFee from "./features/admin/pages/DoctorDutyFee";
import ServicesLabPricing from "./features/admin/pages/ServicesLabPricing";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/receptionist" replace />} />
        <Route path="/receptionist/*" element={<ReceptionistLayout />} />

        <Route path="/admin" element={<AdminLayout />}>
          <Route path="settings" element={<AdminSettings />} />
          <Route path="settings/hospital-profile" element={<HospitalProfile />} />
          <Route path="settings/role-management" element={<RoleManagement />} />
          <Route path="settings/department-lab" element={<DepartmentLabSettings />} />
          <Route path="settings/doctordutyfee" element={<DoctorDutyFee />} />
          <Route path="settings/dutyschedule" element={<DutySchedule />} />
          <Route path="settings/servicelabpricing" element={<ServicesLabPricing />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
import { Routes, Route, Navigate } from "react-router-dom";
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
import { adminRoutes } from "./features/admin/routes.jsx";
import EditGroup from "./features/pharmacist/pages/EditGroup.jsx";
import AddMedicineStock from "./features/pharmacist/pages/AddMedicineStock.jsx";




export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/admin" replace />} />
      {adminRoutes()}

      <Route element={<MainLayout />}>
        <Route path="/" element={<Dashboard />} />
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
    </Routes>
  );
}
