
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const API_BASE = (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_BASE_URL)
  ? import.meta.env.VITE_API_BASE_URL
  : "";

const API_BASE_CANDIDATES = [""];

// Provider that centralizes pending and finished prescriptions so pharmacist views share one authoritative source.
// Prefer the explicit API path first to avoid accidentally fetching SPA navigation routes which return HTML.
const PRESCRIPTION_BASE_PATHS = ["/api/pharmacist/prescriptions"];

const PrescriptionContext = createContext(null);

const buildUrl = (base, path) => `${(base || "").replace(/\/$/, "")}${path}`;

const isRetryableStatus = (status) => !status || status === 404 || status === 403 || status === 401;

// Ensure API responses are JSON so the UI does not attempt to parse HTML error pages as data.
const parseJsonResponse = async (response) => {
  const contentType = (response.headers.get("content-type") || "").toLowerCase();

  // If we didn't get JSON, log the body (truncated) and return null so callers can handle gracefully.
  if (!contentType.includes("application/json")) {
    let bodyPreview;
    try {
      const text = await response.text();
      bodyPreview = text.slice(0, 1000);
    } catch (e) {
      bodyPreview = `<unable to read body: ${String(e)}>`;
    }

    console.warn(`Expected JSON but received ${contentType || "unknown content type"}. Response preview:`, bodyPreview);
    return null;
  }

  try {
    return await response.json();
  } catch (e) {
    console.error('Failed to parse JSON response', e);
    return null;
  }
};

const getAuthHeaders = () => {
  try {
    const raw = localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session');
    if (!raw) return {};
    const session = JSON.parse(raw);
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (e) {
    return {};
  }
};

const requestPrescriptionApi = async (suffixPath, options = {}) => {
  let lastError;
  const authHeaders = getAuthHeaders();
  const mergedOptions = {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders,
      ...(options.headers || {})
    }
  };

  // Try known base URLs and API prefixes so local/dev environment changes do not block the page.
  for (const baseUrl of API_BASE_CANDIDATES) {
    for (const basePath of PRESCRIPTION_BASE_PATHS) {
      const url = buildUrl(baseUrl, `${basePath}${suffixPath}`);

      try {
        const response = await fetch(url, mergedOptions);

        if (!response.ok) {
          const error = new Error(`Prescription API request failed (${response.status}) at ${url}`);
          error.status = response.status;
          lastError = error;

          if (!isRetryableStatus(response.status)) {
            throw error;
          }

          continue;
        }

        return parseJsonResponse(response);
      } catch (error) {
        lastError = error;
        if (!isRetryableStatus(error?.status)) {
          throw error;
        }
      }
    }
  }

  throw lastError || new Error("Unable to connect to prescription API");
};

function mapPrescription(p) {
  return {
    dbId: p.id,
    transactionId: p.id ? `T${String(p.id).padStart(4, "0")}` : "-",
    status: p.status || "PENDING",
    priority: p.priority || null,
    pid: p.patientCode,
    queuedAt: p.sentToPharmacyAt || null,
    dt: p.sentToPharmacyAt
        ? new Date(p.sentToPharmacyAt).toLocaleString("en-GB", {
          day: "2-digit", month: "short", year: "numeric",
          hour: "2-digit", minute: "2-digit", hour12: false,
        })
        : "-",
    date: p.sentToPharmacyAt
        ? new Date(p.sentToPharmacyAt).toLocaleDateString("en-GB")
        : "-",
    patientName: p.patientName,
    patientPhone: p.patientPhone || "",
    patientGender: p.patientGender || "",
    doctorId: p.doctorCode,
    doctorName: p.doctorName,
    doctor: p.doctorName || "",
    doctorPhone: p.doctorPhone || "",
    doctorSpecialization: p.doctorSpecialization || "",
    doctorQualifications: p.doctorQualifications || "",
    age: p.patientAge ?? p.age ?? "-",
    allergies: p.allergies,
    tokenNo: p.id,
    notes: p.notes,
    billedAmount: Number(p.billedAmount ?? 0),
    paymentMethod: p.paymentMethod || p.paymentType || "Cash",
    paymentType: p.paymentMethod || p.paymentType || "Cash",
    items: (p.items || []).map((it) => ({
      medicine: it.medicineName,
      qty: it.quantity,
      morningDose: it.morningDose,
      afternoonDose: it.afternoonDose,
      nightDose: it.nightDose,
      mealTime: it.mealTime,
      duration: `M:${it.morningDose} A:${it.afternoonDose} N:${it.nightDose} — ${it.mealTime}`,
      durationVal: it.duration || "-",
      status: "Pending",
      unitPrice: Number(it.unitPrice ?? 0),
      lineTotal: Number(it.lineTotal ?? 0),
      strength: it.strength || "",
      dosageForm: it.dosageForm || "",
      expiryDate: it.expiryDate || "",
      specialInstructions: it.specialInstructions || "",
      availableStock: it.availableStock !== undefined ? it.availableStock : null,
    })),
  };
}

function mapHistory(p) {
  // Reuse updatedAt as a safe fallback so finished rows still show a usable dispense date.
  const dispensedAt = p.dispensedAt || p.updatedAt || null;

  return {
    dbId: p.id,
    transactionId: p.id ? `T${String(p.id).padStart(4, "0")}` : "-",
    status: p.status || "DISPENSED",
    priority: p.priority || null,
    pid: p.patientCode,
    patientName: p.patientName,
    patientPhone: p.patientPhone || "",
    patientGender: p.patientGender || "",
    doctorId: p.doctorCode,
    doctorName: p.doctorName,
    doctor: p.doctorName || "",
    doctorPhone: p.doctorPhone || "",
    doctorSpecialization: p.doctorSpecialization || "",
    doctorQualifications: p.doctorQualifications || "",
    billedAmount: Number(p.billedAmount ?? 0),
    paymentMethod: p.paymentMethod || p.paymentType || "Cash",
    paymentType: p.paymentMethod || p.paymentType || "Cash",
    dispensedAt,
    prescribedDate: p.sentToPharmacyAt
      ? new Date(p.sentToPharmacyAt).toLocaleDateString("en-GB")
      : "-",
    date: dispensedAt
        ? new Date(dispensedAt).toLocaleDateString("en-GB")
        : "-",
    age: p.patientAge ?? p.age ?? "-",
    allergies: p.allergies,
    notes: p.notes,
    items: (p.items || []).map((it) => ({
      medicine: it.medicineName,
      qty: it.quantity,
      morningDose: it.morningDose,
      afternoonDose: it.afternoonDose,
      nightDose: it.nightDose,
      mealTime: it.mealTime,
      duration: `M:${it.morningDose} A:${it.afternoonDose} N:${it.nightDose} — ${it.mealTime}`,
      durationVal: it.duration || "-",
      status: "Finished",
      unitPrice: Number(it.unitPrice ?? 0),
      lineTotal: Number(it.lineTotal ?? 0),
      strength: it.strength || "",
      dosageForm: it.dosageForm || "",
      expiryDate: it.expiryDate || "",
      specialInstructions: it.specialInstructions || "",
    })),
  };
}

export function PrescriptionProvider({ children }) {
  const [pendingPrescriptions, setPendingPrescriptions] = useState([]);
  const [patientHistory, setPatientHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const getAuthHeader = () => {
    try {
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
      return session?.token ? { Authorization: `Bearer ${session.token}` } : null;
    } catch (e) {
      return null;
    }
  };

  // Reload prescriptions from server and update state so both tabs stay in sync from one call.
  async function reloadPrescriptions(isSilent = false) {
    const header = getAuthHeader();
    if (!header) {
      if (!isSilent) setLoading(false);
      return;
    }

    try {
      if (!isSilent) setLoading(true);

      const [pendingRes, finishedRes] = await Promise.all([
        requestPrescriptionApi("/pending", { headers: header }),
        requestPrescriptionApi("/finished", { headers: header }),
      ]);

      // Keep both tabs in sync from one reload call to avoid stale cross-view data.
      setPendingPrescriptions(Array.isArray(pendingRes) ? pendingRes.map(mapPrescription) : []);
      setPatientHistory(Array.isArray(finishedRes) ? finishedRes.map(mapHistory) : []);

    } catch (err) {
      if (!isSilent) {
        setError("Failed to load prescriptions.");
      }
      console.error(err);
    } finally {
      if (!isSilent) setLoading(false);
    }
  }

  // Load prescriptions on mount and background poll every 4 seconds
  useEffect(() => {
    reloadPrescriptions(false);

    const interval = setInterval(() => {
      reloadPrescriptions(true);
    }, 4000);

    const handleSync = () => {
      reloadPrescriptions(true);
    };

    window.addEventListener("focus", handleSync);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        reloadPrescriptions(true);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleSync);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Lookup helper to find a pending prescription by patient id for quick dispense actions.
  const getPendingByPid = (pid) => pendingPrescriptions.find((p) => p.pid === pid);

  const submitDispense = async (pid, billedAmount = 0, paymentMethod = "Cash") => {
    const found = pendingPrescriptions.find((p) => p.pid === pid);
    if (!found) return;

    try {
      const header = getAuthHeader();
      const response = await requestPrescriptionApi(`/${found.dbId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(header || {}),
        },
        body: JSON.stringify({
          status: "DISPENSED",
          billedAmount: Number(billedAmount.toFixed(2)),
          paymentMethod: paymentMethod || "Cash",
          paymentType: paymentMethod || "Cash",
        }),
      });

      // Fail fast here so we do not mark local state as dispensed on an empty or broken response.
      if (!response) {
        throw new Error("Dispense request completed without response body");
      }
      const nowIso = new Date().toISOString();
      const nowDate = new Date(nowIso).toLocaleDateString("en-GB");

      const finishedEntry = {
        dbId: found.dbId,
        transactionId: found.transactionId,
        pid: found.pid,
        patientName: found.patientName,
        patientPhone: found.patientPhone || "",
        patientGender: found.patientGender || "",
        doctorId: found.doctorId,
        doctorName: found.doctorName,
        doctorPhone: found.doctorPhone || "",
        doctorSpecialization: found.doctorSpecialization || "",
        doctorQualifications: found.doctorQualifications || "",
        billedAmount: Number(billedAmount.toFixed(2)),
        paymentMethod: paymentMethod || "Cash",
        paymentType: paymentMethod || "Cash",
        age: found.age,
        allergies: found.allergies,
        dispensedAt: nowIso,
        prescribedDate: found.date,
        date: nowDate,
        items: found.items.map((it) => ({ ...it, status: "Finished" })),
      };

      setPatientHistory((prev) => [finishedEntry, ...prev]);
      // Optimistically remove the dispensed prescription locally, then reload to reconcile
      setPendingPrescriptions((prev) => prev.filter((p) => p.dbId !== found.dbId));

      // Refresh from server to ensure UI reflects authoritative state
      try {
        await reloadPrescriptions();
      } catch (e) {
        // swallow reload errors here; state already updated optimistically
        console.error('Failed to reload prescriptions after dispense', e);
      }

    } catch (err) {
      console.error("Failed to dispense:", err);
      throw err;
    }
  };

  const cancelPrescription = async (dbId, reason) => {
    try {
      const header = getAuthHeader();
      const queryParam = reason ? `?reason=${encodeURIComponent(reason)}` : "";
      await requestPrescriptionApi(`/${dbId}${queryParam}`, {
        method: "DELETE",
        headers: {
          ...(header || {}),
        },
      });

      // Optimistically move cancelled prescription to patientHistory with status 'CANCELLED'
      setPendingPrescriptions((prev) => {
        const found = prev.find((p) => p.dbId === dbId);
        if (found) {
          const cancelledEntry = { ...found, status: "CANCELLED", notes: reason || found.notes || "Cancelled" };
          setPatientHistory((hist) => [cancelledEntry, ...hist.filter((h) => h.dbId !== dbId)]);
        }
        return prev.filter((p) => p.dbId !== dbId);
      });

      try {
        await reloadPrescriptions();
      } catch (e) {
        console.error('Failed to reload prescriptions after cancel', e);
      }
    } catch (err) {
      console.error("Failed to cancel prescription:", err);
      throw err;
    }
  };

  const value = useMemo(
      () => ({
        pendingPrescriptions,
        patientHistory,
        getPendingByPid,
        submitDispense,
        cancelPrescription,
        loading,
        error,
      }),
      [pendingPrescriptions, patientHistory, loading, error]
  );

  return (
      <PrescriptionContext.Provider value={value}>
        {loading ? (
            <div className="flex min-h-screen items-center justify-center text-slate-500">
              Loading prescriptions...
            </div>
        ) : error ? (
            <div className="flex min-h-screen items-center justify-center text-red-500">
              {error}
            </div>
        ) : (
            children
        )}
      </PrescriptionContext.Provider>
  );
}

export function usePrescription() {
  const ctx = useContext(PrescriptionContext);
  if (!ctx) throw new Error("usePrescription must be used inside PrescriptionProvider");
  return ctx;
}
