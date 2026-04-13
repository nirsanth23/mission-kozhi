// src/components/ProtectedRoute.jsx
import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { getSession } from "../../auth/services/authService";

export default function ProtectedRoute({ allowedRoles }) {
  const session = getSession();

  if (!session?.token) return <Navigate to="/login" replace />;

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
