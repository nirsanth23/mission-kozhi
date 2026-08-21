import React from 'react';
import { Route, Navigate } from 'react-router-dom';
import Layout from './component/Layout';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import PatientDetails from './pages/PatientDetails';
import AddNotes from './pages/AddNotes';
import MedicalNotes from './pages/MedicalNotes';
import PatientNotesView from './pages/PatientNotesView';
import Prescribe from './pages/Prescribe';
import RequestTest from './pages/RequestTest';
import ScheduleSurgery from './pages/ScheduleSurgery';
import RequestDressing from './pages/RequestDressing';

import Ward from './pages/Ward';
import Appointments from './pages/Appointments';
import WalkIn from './pages/WalkIn';
import Surgeries from './pages/Surgeries';
import Settings from './pages/Settings';
import NotificationsPage from './pages/Notifications';
import Consultation from './pages/Consultation';
import AdmitToWard from './pages/AdmitToWard';
import ActivePatientRoster from './pages/ActivePatientRoster';
import PatientRosterDetail from './pages/PatientRosterDetail';
import PatientDailyHistory from './pages/PatientDailyHistory';
import Telemedicine from './pages/Telemedicine';
import MedicalReports from './pages/MedicalReports';
import MedicalRecords from './pages/MedicalRecords';
import ReportDetails from './pages/ReportDetails';
import BloodBank from './pages/BloodBank';

import Prescriptions from './pages/Prescriptions';
import OTManagement from './pages/OTManagement';

import PatientMedicalRecord from './pages/PatientMedicalRecord';

const PlaceholderPage = ({ title }) => (
  <div className="p-8 bg-white rounded-3xl border border-gray-200 shadow-sm">
    <h2 className="text-xl font-bold text-gray-900 tracking-tight">{title}</h2>
    <p className="text-gray-400 mt-2 text-[13px] font-medium">This section is currently under development.</p>
  </div>
);

import { DoctorModalProvider } from './context/DoctorModalContext';

function DoctorRoutes() {
  return (
    <>
      <Route path="/doctor" element={
        <DoctorModalProvider>
          <Layout />
        </DoctorModalProvider>
      }>
        <Route index element={<Dashboard />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="walk-in" element={<WalkIn />} />
        <Route path="surgeries" element={<Surgeries />} />
        <Route path="patients" element={<Patients />} />
        <Route path="roster" element={<ActivePatientRoster />} />
        <Route path="roster/:patientId" element={<PatientRosterDetail />} />

        <Route path="ward" element={<Ward />} />
        <Route path="telemedicine" element={<Telemedicine />} />
        <Route path="settings" element={<Settings />} />
        <Route path="notifications" element={<NotificationsPage />} />
        
        {/* New Navigation Routes */}
        <Route path="reports" element={<MedicalReports />} />
        <Route path="reports/:reportId" element={<ReportDetails />} />
        <Route path="ot" element={<OTManagement />} />
        <Route path="records" element={<MedicalRecords />} />
        <Route path="records/:reportId" element={<ReportDetails />} />
        <Route path="blood-bank" element={<BloodBank />} />
        <Route path="prescriptions" element={<Prescriptions />} />
        <Route path="profile" element={<Navigate to="/doctor/settings" replace />} />

        <Route path="patients/:id" element={<PatientDetails />} />
        <Route path="patients/:id/medical-record" element={<PatientMedicalRecord />} />
        <Route path="patients/:id/history/:date" element={<PatientDailyHistory />} />
        <Route path="patients/:id/consultation" element={<Navigate to="../" relative="path" replace />} />
        <Route path="patients/:id/admit" element={<AdmitToWard />} />
        <Route path="patients/:id/add-notes" element={<AddNotes />} />
        <Route path="patients/:id/medical-notes" element={<MedicalNotes />} />
        <Route path="patients/:id/notes" element={<PatientNotesView />} />
        <Route path="patients/:id/visits/:visitId" element={<PatientNotesView />} />
        <Route path="patients/:id/prescribe" element={<Prescribe />} />
        <Route path="patients/:id/request-test" element={<RequestTest />} />
        <Route path="patients/:id/schedule-surgery" element={<ScheduleSurgery />} />
        <Route path="patients/:id/request-dressing" element={<RequestDressing />} />
        <Route path="*" element={<Navigate to="/doctor" replace />} />
      </Route>
    </>
  );
}

export default DoctorRoutes;
