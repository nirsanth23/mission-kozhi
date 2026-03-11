import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ReceptionistLayout from "./features/receiptionist/routes";
import AdminLayout from "./features/admin/components/AdminLayout";
import DutySchedule from "./features/admin/pages/DutySchedule";
import ServicesLabPricing from "./features/admin/pages/ServicesLabPricing";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/*" element={<ReceptionistLayout />} />

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DutySchedule />} />
          <Route path="settings" element={<ServicesLabPricing />} />
          <Route path="settings/duty-schedule" element={<DutySchedule />} />
          <Route path="settings/services-lab-pricing" element={<ServicesLabPricing />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
