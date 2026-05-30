import React from "react";
import { Route, Navigate } from "react-router-dom";

import PatientLogin from "./pages/PatientLogin";
import PatientRegister from "./pages/PatientRegister";
import PatientDashboard from "./pages/PatientDashboard";

// Small local auth guard for the patient dashboard feature routes (frontend-only)
function RequireAuth({ children }) {
  const sessionRaw = localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");

  if (!sessionRaw) return <Navigate to="/patient/login" replace />;
  
  try {
    const session = JSON.parse(sessionRaw);
    if (session.role !== "PATIENT") {
      return <Navigate to="/login" replace />;
    }
  } catch (err) {
    return <Navigate to="/patient/login" replace />;
  }

  return children;
}

// Export a function that returns Route elements so App.jsx can include them inside <Routes>
export default function PatientRoutes() {
  return (
    <>
      <Route path="/patient/login" element={<PatientLogin />} />
      <Route path="/patient/register" element={<PatientRegister />} />
      
      <Route
        path="/patient/dashboard"
        element={
          <RequireAuth>
            <PatientDashboard />
          </RequireAuth>
        }
      />
    </>
  );
}
