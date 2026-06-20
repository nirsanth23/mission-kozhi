import React from "react";
import { Routes, Route } from "react-router-dom";

import Navbar from "./component/Navbar";
import Sidebar from "./component/Sidebar";

import Dashboard from "./pages/Dashboard";
import PatientRegistration from "./pages/PatientRegistration";
import AppointmentScheduling from "./pages/AppointmentScheduling";  
import AppointmentManagement from "./pages/AppointmentManagement";
import DoctorSchedule from "./pages/DoctorSchedule";
import DoctorAvailability from "./pages/DoctorAvailability";
import Emergency from "./pages/Emergency";
import Inpatient from "./pages/Inpatient"; 
import Settings from "./pages/Settings"; 
import Ambulance from "./pages/Ambulance";
import PatientCheckIn from "./pages/PatientCheckIn";
import RescheduleCancel from "./pages/RescheduleCancel";
import VisitorInquiries from "./pages/VisitorInquiries";

import Billing from "./pages/Billing";
import Physiotherapy from "./pages/Physiotherapy";
import Insurance from "./pages/Insurance";

import NewAppointment from "./pages/NewAppointment";
import NewInpatient from "./pages/NewInpatient";

function ReceptionistLayout() {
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
            <Route path="doctors-availability" element={<DoctorAvailability />} />
            <Route path="emergency" element={<Emergency />} />
            <Route path="inpatient" element={<Inpatient />} />
            <Route path="settings" element={<Settings />} />
            <Route path="ambulance" element={<Ambulance />} />
            <Route path="payments/general-fee" element={<Billing />} />
            <Route path="physiotherapy" element={<Physiotherapy />} />
            <Route path="insurance" element={<Insurance />} />
            <Route path="appointments/new" element={<NewAppointment />} />
            <Route path="inpatient/new" element={<NewInpatient />} />
            <Route path="visitor-inquiries" element={<VisitorInquiries />} />
            <Route path="patient-checkin" element={<PatientCheckIn />} />
            <Route path="appointments/reschedule-cancel/:id" element={<RescheduleCancel />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

export default ReceptionistLayout;
