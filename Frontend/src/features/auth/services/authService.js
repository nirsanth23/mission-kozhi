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
  // Always authenticate against the real backend
  try {
    const rawToken = localStorage.getItem("hms_device_token");
    const deviceToken = (rawToken && rawToken !== "undefined" && rawToken !== "null") ? rawToken : "";
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, deviceToken }),
    });

    const data = await res.json();

    if (!res.ok) {
      return { ok: false, message: data.message || "Invalid username or password" };
    }

    if (data.mfaRequired) {
      return { ok: true, mfaRequired: true, username: data.username, codeExpiryMinutes: data.codeExpiryMinutes };
    }

    if (data.requiresPasswordChange) {
      return { ok: true, requiresPasswordChange: true, tempToken: data.tempToken, username: data.username };
    }

    const session = {
      token: data.token,
      username: data.username,
      role: data.role,
      fullName: data.fullName,
    };

    localStorage.removeItem("hms_session");
    sessionStorage.removeItem("hms_session");

    const storage = remember ? localStorage : sessionStorage;
    storage.setItem("hms_session", JSON.stringify(session));

    return { ok: true, session };
  } catch (err) {
    console.error(err);
    return { ok: false, message: "Cannot connect to server. Please ensure the backend is running." };
  }
}

export async function verifyMfa(username, code, rememberDevice, deviceLabel) {
  try {
    const res = await fetch(`${API_URL}/verify-mfa`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, code, rememberDevice, deviceLabel }),
    });

    const data = await res.json();

    if (!res.ok) {
      return { ok: false, message: data.message || "Invalid verification code" };
    }

    if (data.requiresPasswordChange) {
      return { ok: true, requiresPasswordChange: true, tempToken: data.tempToken, username: data.username };
    }

    const session = {
      token: data.token,
      username: data.username,
      role: data.role,
      fullName: data.fullName,
    };

    localStorage.removeItem("hms_session");
    sessionStorage.removeItem("hms_session");

    // Store in both session and localStorage for convenience/longevity
    localStorage.setItem("hms_session", JSON.stringify(session));

    if (data.deviceToken) {
      localStorage.setItem("hms_device_token", data.deviceToken);
    }

    return { ok: true, session };
  } catch (err) {
    console.error(err);
    return { ok: false, message: "Cannot connect to server. Please ensure the backend is running." };
  }
}

export async function firstLoginChangePassword(tempToken, newPassword, rememberDevice = false, deviceLabel = "") {
  try {
    const res = await fetch(`${API_URL}/first-login-change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tempToken, newPassword, rememberDevice, deviceLabel }),
    });

    const data = await res.json();

    if (!res.ok) {
      return { ok: false, message: data.message || "Failed to update password." };
    }

    const session = {
      token: data.token,
      username: data.username,
      role: data.role,
      fullName: data.fullName,
    };

    localStorage.removeItem("hms_session");
    sessionStorage.removeItem("hms_session");
    localStorage.setItem("hms_session", JSON.stringify(session));

    if (data.deviceToken) {
      localStorage.setItem("hms_device_token", data.deviceToken);
    }

    return { ok: true, session };
  } catch (err) {
    console.error(err);
    return { ok: false, message: "Cannot connect to server. Please try again." };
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

export async function getMyTrustedDevices() {
  const session = getSession();
  if (!session?.token) throw new Error("Not authenticated");

  const res = await fetch(`/api/user/trusted-devices`, {
    headers: { Authorization: `Bearer ${session.token}` },
  });

  if (!res.ok) throw new Error("Failed to fetch trusted devices");
  return await res.json();
}

export async function revokeMyTrustedDevice(deviceId) {
  const session = getSession();
  if (!session?.token) throw new Error("Not authenticated");

  const res = await fetch(`/api/user/trusted-devices/${deviceId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${session.token}` },
  });

  if (!res.ok) throw new Error("Failed to revoke trusted device");
  return await res.json();
}
