// src/services/authService.js

const API_URL = "http://localhost:8080/api/auth";

export const ROLE_HOME = {
  LAB_TECHNICIAN: "/lab/dashboard",
  DOCTOR: "/doctor",
  NURSE: "/nurse",
  RECEPTIONIST: "/receptionist",
  PHARMACIST: "/pharmacist",
  ADMIN: "/admin",
  ROLE_ADMIN: "/admin",
};

export async function login(username, password, remember) {
  // --- PRIORITY ADMIN LOGIN ---
  if (username === "admin" && password === "admin") {
    const session = { token: "mock-admin-token", username: "admin", role: "ADMIN", fullName: "System Admin" };
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem("hms_session", JSON.stringify(session));
    return { ok: true, session };
  }

  // --- MOCK CREDENTIALS FOR OTHER ROLES ---
  const mocks = {
    "nurse1": { role: "NURSE", name: "Nurse Jenny (Mock)", token: "mock-nurse-token" },
    "doc1": { role: "DOCTOR", name: "Doctor Mock", token: "mock-doctor-token" },
    "lab1": { role: "LAB_TECHNICIAN", name: "Lab Tech Mock", token: "mock-lab-token" },
    "phr1": { role: "PHARMACIST", name: "Pharmacist Mock", token: "mock-pharmacist-token" },
    "pharmacist1": { role: "PHARMACIST", name: "Pharmacist Mock", token: "mock-pharmacist-token" },
    "rec1": { role: "RECEPTIONIST", name: "Receptionist Mock", token: "mock-reception-token" },
    "receptionist1": { role: "RECEPTIONIST", name: "Receptionist Mock", token: "mock-reception-token" },
  };

  if (mocks[username] && password === "1234") {
    const session = { 
      token: mocks[username].token, 
      username: username, 
      role: mocks[username].role, 
      fullName: mocks[username].name 
    };
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem("hms_session", JSON.stringify(session));
    return { ok: true, session };
  }

  // --- MOCK CREDENTIALS FOR OTHER ROLES ---
  // -------------------------------------------

  try {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json();

    if (!res.ok) {
        // Fallback for mock if backend fails but user wants to test UI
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
    console.error(err);
    return { ok: false, message: "Cannot connect to server. Check backend." };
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