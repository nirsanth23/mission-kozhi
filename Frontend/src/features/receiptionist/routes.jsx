import React from "react";
import { Routes, Route } from "react-router-dom";

import Navbar from "./component/Navbar";
import Sidebar from "./component/Sidebar";

import Dashboard from "./pages/Dashboard";
import Registration from "./pages/Registration";
import Appointments from "./pages/Appointments";  
import DoctorsSchedule from "./pages/DoctorsSchedule"; 
import Inpatient from "./pages/Inpatient"; 
import Settings from "./pages/Settings"; 
import Emergency from "./pages/Emergency"; 
import Physiotherapy from "./pages/Physiotherapy";

import GeneralFee from "./pages/Payments/GeneralFee";
import LabServices from "./pages/Payments/LabServices";

import NewAppointment from "./pages/NewAppointment";
import NewInpatient from "./pages/NewInpatient";

function ReceptionistLayout() {
  return (
    <div className="h-screen bg-gray-50 overflow-hidden flex flex-col">
      {/* Navbar (fixed) */}
      <Navbar />

      {/* Body (takes remaining height) */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar (own scroll already in Sidebar.jsx) */}
        <Sidebar />

        {/* Main Content (own scroll) */}
        <div className="flex-1 overflow-y-auto p-4">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="registration" element={<Registration />} />
            <Route path="appointments" element={<Appointments />} />
            <Route path="doctors-schedule" element={<DoctorsSchedule />} />
            <Route path="inpatient" element={<Inpatient />} />
            <Route path="settings" element={<Settings />} />
            <Route path="emergency" element={<Emergency />} />
            <Route path="physiotherapy" element={<Physiotherapy />} />
            <Route path="payments/general-fee" element={<GeneralFee />} />
            <Route path="payments/lab-services" element={<LabServices />} />
            <Route path="appointments/new" element={<NewAppointment />} />
            <Route path="inpatient/new" element={<NewInpatient />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

export default ReceptionistLayout;
