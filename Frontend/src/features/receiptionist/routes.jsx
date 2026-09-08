import React from "react";
import { Routes, Route } from "react-router-dom";
import useStaffInactivityTimer from '../../hooks/useStaffInactivityTimer';

import Navbar from "./component/Navbar";
import Sidebar from "./component/Sidebar";

import Dashboard from "./pages/Dashboard";
import PatientRegistration from "./pages/PatientRegistration";
import AppointmentScheduling from "./pages/AppointmentScheduling";  
import AppointmentManagement from "./pages/AppointmentManagement";
import DoctorSchedule from "./pages/DoctorSchedule";
import Settings from "./pages/Settings"; 
import Ambulance from "./pages/Ambulance";
import PatientCheckIn from "./pages/PatientCheckIn";
import RescheduleCancel from "./pages/RescheduleCancel";

import Billing from "./pages/Billing";
import Insurance from "./pages/Insurance";
import Notifications from "./pages/Notifications";

function ReceptionistLayout() {
  useStaffInactivityTimer(undefined, '/login');
  return (
    <div className="h-screen bg-[#F8FAFC] overflow-hidden flex flex-col">
      {/* Navbar (fixed) */}
      <Navbar />

      {/* Body (takes remaining height) */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar (own scroll already in Sidebar.jsx) */}
        <Sidebar />

        {/* Main Content (own scroll) */}
        <div className="flex-1 overflow-y-auto p-0">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="registration" element={<PatientRegistration />} />
            <Route path="appointments" element={<AppointmentManagement />} />
            <Route path="appointments/new" element={<AppointmentScheduling />} />
            <Route path="doctors-schedule" element={<DoctorSchedule />} />
            <Route path="settings" element={<Settings />} />
            <Route path="ambulance" element={<Ambulance />} />
            <Route path="payments/general-fee" element={<Billing />} />
            <Route path="billing" element={<Billing />} />
            <Route path="billing/*" element={<Billing />} />
            <Route path="insurance" element={<Insurance />} />
            <Route path="patient-checkin" element={<PatientCheckIn />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="appointments/reschedule-cancel/:id" element={<RescheduleCancel />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

export default ReceptionistLayout;
