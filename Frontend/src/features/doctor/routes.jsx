import React from 'react';
import { Route, Navigate } from 'react-router-dom';
import Layout from './component/Layout';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import PatientDetails from './pages/PatientDetails';
import AddNotes from './pages/AddNotes';
import PatientNotesView from './pages/PatientNotesView';
import Prescribe from './pages/Prescribe';
import RequestTest from './pages/RequestTest';

import Ward from './pages/Ward';
import Appointments from './pages/Appointments';
import Surgeries from './pages/Surgeries';
import Settings from './pages/Settings';
import NotificationsPage from './pages/Notifications';
import Consultation from './pages/Consultation';
import ActivePatientRoster from './pages/ActivePatientRoster';
import PatientRosterDetail from './pages/PatientRosterDetail';
import Telemedicine from './pages/Telemedicine';

function DoctorRoutes() {
  return (
    <>
      <Route path="/doctor" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="surgeries" element={<Surgeries />} />
        <Route path="patients" element={<Patients />} />
        <Route path="roster" element={<ActivePatientRoster />} />
        <Route path="roster/:patientId" element={<PatientRosterDetail />} />

        <Route path="ward" element={<Ward />} />
        <Route path="telemedicine" element={<Telemedicine />} />
        <Route path="settings" element={<Settings />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="patients/:id" element={<PatientDetails />} />
        <Route path="patients/:id/consultation" element={<Consultation />} />
        <Route path="patients/:id/add-notes" element={<AddNotes />} />
        <Route path="patients/:id/notes" element={<PatientNotesView />} />
        <Route path="patients/:id/visits/:visitId" element={<PatientNotesView />} />
        <Route path="patients/:id/prescribe" element={<Prescribe />} />
        <Route path="patients/:id/request-test" element={<RequestTest />} />
        <Route path="*" element={<Navigate to="/doctor" replace />} />
      </Route>
    </>
  );
}

export default DoctorRoutes;