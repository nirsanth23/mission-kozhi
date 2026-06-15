import React from "react";
import { Routes, Route } from "react-router-dom";

import Navbar from "./component/Navbar";
import Sidebar from "./component/Sidebar";

import Dashboard from "./pages/Dashboard";
import PatientRegistration from "./pages/PatientRegistration";
import AppointmentScheduling from "./pages/AppointmentScheduling";  
import AppointmentManagement from "./pages/AppointmentManagement";
import DoctorAvailability from "./pages/DoctorAvailability"; 
import Emergency from "./pages/Emergency";
import Inpatient from "./pages/Inpatient"; 
import Settings from "./pages/Settings"; 
import Messages from "./pages/Messages";
import SelfService from "./pages/SelfService";
import Ambulance from "./pages/Ambulance";
import Notifications from "./pages/Notifications";
import PatientCheckIn from "./pages/PatientCheckIn";
import RescheduleCancel from "./pages/RescheduleCancel";
import VisitorInquiries from "./pages/VisitorInquiries";

import GeneralFee from "./pages/Payments/GeneralFee";
import LabServices from "./pages/Payments/LabServices";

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
            <Route path="doctors-schedule" element={<DoctorAvailability />} />
            <Route path="emergency" element={<Emergency />} />
            <Route path="inpatient" element={<Inpatient />} />
            <Route path="settings" element={<Settings />} />
            <Route path="messages" element={<Messages />} />
            <Route path="self-service" element={<SelfService />} />
            <Route path="ambulance" element={<Ambulance />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="payments/general-fee" element={<GeneralFee />} />
            <Route path="payments/lab-services" element={<LabServices />} />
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
