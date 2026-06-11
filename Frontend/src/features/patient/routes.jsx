import React from "react";
import { Route, Navigate } from "react-router-dom";

import PatientLogin from "./pages/PatientLogin";
import PatientRegister from "./pages/PatientRegister";
import PatientDashboard from "./pages/PatientDashboard";
import VerifyEmail from "./pages/VerifyEmail";
import SetPassword from "./pages/SetPassword";
import LinkAccount from "./pages/LinkAccount";
import VerifyAndSetPassword from "./pages/VerifyAndSetPassword";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import TermsOfService from "./pages/TermsOfService";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import useInactivityTimer from "./hooks/useInactivityTimer";

// Small local auth guard for the patient dashboard feature routes (frontend-only)
function RequireAuth({ children }) {
  useInactivityTimer(600); // 10 minutes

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
      {/* Public auth routes */}
      <Route path="/patient/login" element={<PatientLogin />} />
      <Route path="/patient/register" element={<PatientRegister />} />

      {/* Method 1: Email verification link (no auth required) */}
      <Route path="/patient/verify-email" element={<VerifyEmail />} />

      {/* Method 2: Receptionist-invited patient sets password from email link */}
      <Route path="/patient/set-password" element={<SetPassword />} />

      {/* Method 3: Patient links an existing hospital record */}
      <Route path="/patient/link-account" element={<LinkAccount />} />

      {/* Method 3 completion: Verify email + set password together */}
      <Route path="/patient/verify-and-set-password" element={<VerifyAndSetPassword />} />

      {/* Forgot / Reset Password */}
      <Route path="/patient/forgot-password" element={<ForgotPassword />} />
      <Route path="/patient/reset-password" element={<ResetPassword />} />

      {/* Legal Routes */}
      <Route path="/patient/terms" element={<TermsOfService />} />
      <Route path="/patient/privacy" element={<PrivacyPolicy />} />

      {/* Protected dashboard */}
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
