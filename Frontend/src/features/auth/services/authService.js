// src/services/authService.js

const API_URL = "/api/auth";
const USER_API_URL = "/api/user";


export const ROLE_HOME = {
  LAB_TECHNICIAN: "/lab/dashboard",
  DOCTOR: "/doctor",
  NURSE: "/nurse",
  RECEPTIONIST: "/receptionist",
  PHARMACIST: "/pharmacist",
  ADMIN: "/admin",
  ROLE_ADMIN: "/admin",
  PATIENT: "/patient/dashboard",
};

export async function login(username, password, remember) {
  // Hardcoded admin login for priority access
  if (username === "admin" && password === "admin") {
    const session = { token: "mock-admin-token", username: "admin", role: "ADMIN", fullName: "System Admin" };
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem("hms_session", JSON.stringify(session));
    return { ok: true, session };
  }

  // Mock credentials for testing different roles
  const mocks = {
    "nurse1": { role: "NURSE", name: "Nurse Jenny (Mock)", token: "mock-nurse-token" },
    "doc1": { role: "DOCTOR", name: "Doctor Mock", token: "mock-doctor-token" },
    "lab1": { role: "LAB_TECHNICIAN", name: "Lab Tech Mock", token: "mock-lab-token" },
    "phr1": { role: "PHARMACIST", name: "Pharmacist Mock", token: "mock-pharmacist-token" },
    "pharmacist1": { role: "PHARMACIST", name: "Pharmacist Mock", token: "mock-pharmacist-token" },
    "rec1": { role: "RECEPTIONIST", name: "Receptionist Mock", token: "mock-reception-token" },
    "receptionist1": { role: "RECEPTIONIST", name: "Receptionist Mock", token: "mock-reception-token" },
    "patient1": { role: "PATIENT", name: "Sarah Jenkins (Mock)", token: "mock-patient-token" },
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

  // Attempt actual backend login if mocks do not match

  try {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json();

    if (!res.ok) {
        // Return error if backend login fails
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

// Retrieve active user session from storage
export function getSession() {
  const raw = localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");
  return raw ? JSON.parse(raw) : null;
}

// Clear user session data
export async function logout() {
  const session = getSession();
  if (session?.token && session.role !== "PATIENT") {
    try {
      await fetch(`${API_URL}/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.token}`,
        },
      });
    } catch (err) {
      console.error("Failed to call backend logout", err);
    }
  }
  localStorage.removeItem("hms_session");
  sessionStorage.removeItem("hms_session");
}

// Change user password via backend API
export async function changePassword(currentPassword, newPassword) {
  const session = getSession();
  if (!session?.token) throw new Error("Not authenticated");

  const res = await fetch(`${USER_API_URL}/change-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.message || "Failed to change password");
  }

  return data;
}

// Fetch security policy settings
export async function getSecurityPolicy() {
  const session = getSession();
  if (!session?.token) throw new Error("Not authenticated");

  const res = await fetch(`/api/admin/security/policy`, {
    headers: { Authorization: `Bearer ${session.token}` },
  });

  if (!res.ok) throw new Error("Failed to fetch security policy");
  return await res.json();
}

// Update security policy settings
export async function updateSecurityPolicy(policy) {
  const session = getSession();
  if (!session?.token) throw new Error("Not authenticated");

  const res = await fetch(`/api/admin/security/policy`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify(policy),
  });

  if (!res.ok) throw new Error("Failed to update security policy");
  return await res.json();

}