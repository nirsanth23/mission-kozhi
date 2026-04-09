// src/services/authService.js

const API_URL = "http://localhost:8080/api/auth";

export const ROLE_HOME = {
  LAB_TECHNICIAN: "/lab/dashboard",
  DOCTOR: "/doctor",
  NURSE: "/nurse",
  RECEPTIONIST: "/receptionist",
  PHARMACIST: "/pharmacist",
  ADMIN: "/admin",
};

export async function login(username, password, remember) {
  // --- MOCK CREDENTIALS FOR UI DEVELOPMENT ---
  if (username === "admin" && password === "admin") {
    const session = {
      token: "mock-admin-token",
      username: "admin",
      role: "ADMIN",
      fullName: "System Administrator",
    };
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem("hms_session", JSON.stringify(session));
    return { ok: true, session };
  }

  if (username === "lab1" && password === "1234") {
    const session = {
      token: "mock-lab-token",
      username: "lab1",
      role: "LAB_TECHNICIAN",
      fullName: "Lab Tech 1",
    };
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem("hms_session", JSON.stringify(session));
    return { ok: true, session };
  }

  if (username === "nurse1" && password === "1234") {
    const session = {
      token: "mock-nurse-token",
      username: "nurse1",
      role: "NURSE",
      fullName: "Nurse Nightingale",
    };
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem("hms_session", JSON.stringify(session));
    return { ok: true, session };
  }

  if (username === "doctor1" && password === "1234") {
    const session = {
      token: "mock-doctor-token",
      username: "doctor1",
      role: "DOCTOR",
      fullName: "Dr. Smith",
    };
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem("hms_session", JSON.stringify(session));
    return { ok: true, session };
  }

  if (username === "receptionist1" && password === "1234") {
    const session = {
      token: "mock-receptionist-token",
      username: "receptionist1",
      role: "RECEPTIONIST",
      fullName: "Receptionist One",
    };
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem("hms_session", JSON.stringify(session));
    return { ok: true, session };
  }

  if (username === "pharmacist1" && password === "1234") {
    const session = {
      token: "mock-pharmacist-token",
      username: "pharmacist1",
      role: "PHARMACIST",
      fullName: "Pharmacist One",
    };
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem("hms_session", JSON.stringify(session));
    return { ok: true, session };
  }
  // -------------------------------------------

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