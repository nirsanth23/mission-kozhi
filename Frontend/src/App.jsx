import React from 'react';
import DoctorRoutes from './features/doctor/routes';
import AdminRoutes from './features/admin/routes';

function App() {
  const isAdminPortal = window.location.pathname.startsWith('/admin');

  return isAdminPortal ? <AdminRoutes /> : <DoctorRoutes />;
}

export default App;