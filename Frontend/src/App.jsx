import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ReceptionistLayout from "./features/receiptionist/routes";
import AdminLayout from "./features/admin/components/AdminLayout";
import DutySchedule from "./features/admin/pages/DutySchedule";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/*" element={<ReceptionistLayout />} />

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DutySchedule />} />
          <Route path="settings" element={<DutySchedule />} />
          <Route path="settings/duty-schedule" element={<DutySchedule />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
