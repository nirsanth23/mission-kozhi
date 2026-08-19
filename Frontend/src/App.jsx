import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Login from "./features/auth/pages/Login";
import SplashScreen from "./features/auth/components/SplashScreen";
import StaffForgotPassword from "./features/auth/pages/StaffForgotPassword";
import StaffResetPassword from "./features/auth/pages/StaffResetPassword";
import FirstLoginSetup from "./features/auth/pages/FirstLoginSetup";

// Feature routes
import LabRoutes from "./features/lab/routes";
import AdminRoutes from "./features/admin/routes";
import NurseRoutes from "./features/nurse/routes";
import DoctorRoutes from "./features/doctor/routes.jsx";
import ReceptionistLayout from "./features/receiptionist/routes.jsx";
import PharmacistRoutes from "./features/pharmacist/Routes.jsx";
import PatientRoutes from "./features/patient/routes";

function App() {
    return (
        <>
            <Toaster position="top-right" />
            <Routes>
            {/* Splash Screen */}
            <Route path="/" element={<SplashScreen />} />

            {/* Login */}
            <Route path="/login" element={<Login />} />

            {/* Staff Forgot / Reset Password */}
            <Route path="/forgot-password" element={<StaffForgotPassword />} />
            <Route path="/reset-password" element={<StaffResetPassword />} />
            <Route path="/first-login-setup" element={<FirstLoginSetup />} />

            {/* Feature Routes */}
            {LabRoutes()}
            {AdminRoutes()}
            {NurseRoutes()}
            {DoctorRoutes()}
            <Route path="/receptionist/*" element={<ReceptionistLayout />} />
            {PharmacistRoutes()}
            {PatientRoutes()}

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </>
    );
}

export default App;
