import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './component/Layout';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import PatientDetails from './pages/PatientDetails';
import AddNotes from './pages/AddNotes';
import Prescribe from './pages/Prescribe';
import RequestTest from './pages/RequestTest';
import ReportDetails from './pages/ReportDetails';
import Ward from './pages/Ward';
import Appointments from './pages/Appointments';
import Settings from './pages/Settings';
import NotificationsPage from './pages/Notifications';

function DoctorRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="appointments" element={<Appointments />} />
          <Route path="patients" element={<Patients />} />
          <Route path="reports" element={<ReportDetails />} />
          <Route path="ward" element={<Ward />} />
          <Route path="settings" element={<Settings />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="patients/:id" element={<PatientDetails />} />
          <Route path="patients/:id/add-notes" element={<AddNotes />} />
          <Route path="patients/:id/prescribe" element={<Prescribe />} />
          <Route path="patients/:id/request-test" element={<RequestTest />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default DoctorRoutes;