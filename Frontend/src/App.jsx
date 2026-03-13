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
