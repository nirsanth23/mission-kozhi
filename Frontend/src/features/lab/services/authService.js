// src/services/authService.js

const API_URL = "http://localhost:8080/api/auth";

export const ROLE_HOME = {
  LAB_TECHNICIAN: "/lab/dashboard",
  DOCTOR: "/doctor/dashboard",
  NURSE: "/nurse/dashboard",
  RECEPTIONIST: "/reception/dashboard",
  PHARMACIST: "/pharmacy/dashboard",
};

export async function login(username, password, remember) {
  try {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      return { ok: false, message: data.message || "Login failed" };
    }

    const session = {
      token: data.token,
      username: data.username,
      role: data.role,
      fullName: data.fullName,
    };

    const storage = remember ? localStorage : sessionStorage;
    storage.setItem("hms_session", JSON.stringify(session));

    return { ok: true, session };
  } catch (err) {
    // Log for debugging; avoid unused variable ESLint error
    console.error(err);
    return { ok: false, message: "Cannot connect to server. Is the backend running?" };
  }
}

export function getSession() {
  const raw = localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");
  return raw ? JSON.parse(raw) : null;
}

export function logout() {
  localStorage.removeItem("hms_session");
  sessionStorage.removeItem("hms_session");
}