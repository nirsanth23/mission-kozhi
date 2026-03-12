import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ReceptionistLayout from "./features/receiptionist/routes";
import AdminLayout from "./features/admin/components/AdminLayout";
import DutySchedule from "./features/admin/pages/DutySchedule";
import DoctorDutyFee from "./features/admin/pages/DoctorDutyFee";
import ServicesLabPricing from "./features/admin/pages/ServicesLabPricing";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ReceptionistLayout />} />

        <Route path="/admin" element={<AdminLayout />}>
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
import React from 'react';
import DoctorRoutes from './features/doctor/routes';
import AdminRoutes from './features/admin/routes';

function App() {
  const isAdminPortal = window.location.pathname.startsWith('/admin');

  return isAdminPortal ? <AdminRoutes /> : <DoctorRoutes />;
}

export default App;
