// src/context/PrescriptionContext.jsx
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const API_BASE = (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_BASE_URL)
  ? import.meta.env.VITE_API_BASE_URL
  : "";

const API_BASE_CANDIDATES = [
  API_BASE,
  "http://localhost:8080",
  "http://localhost:8082",
  "http://localhost:8081",
  "",
].filter((value, index, array) => value !== undefined && value !== null && array.indexOf(value) === index);

const PRESCRIPTION_BASE_PATHS = ["/pharmacist/prescriptions", "/api/pharmacist/prescriptions"];

const PrescriptionContext = createContext(null);

const buildUrl = (base, path) => `${(base || "").replace(/\/$/, "")}${path}`;

const isRetryableStatus = (status) => !status || status === 404;

const parseJsonResponse = async (response) => {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    const body = await response.text();
    throw new Error(`Expected JSON but received ${contentType || "unknown content type"}: ${body.slice(0, 80)}`);
  }
  return response.json();
};

const requestPrescriptionApi = async (suffixPath, options = {}) => {
  let lastError;

  for (const baseUrl of API_BASE_CANDIDATES) {
    for (const basePath of PRESCRIPTION_BASE_PATHS) {
      const url = buildUrl(baseUrl, `${basePath}${suffixPath}`);

      try {
        const response = await fetch(url, options);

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
    doctorId: p.doctorCode,
    doctorName: p.doctorName,
    age: "-",
    tokenNo: p.id,
    notes: p.notes,
    billedAmount: Number(p.billedAmount ?? 0),
    items: (p.items || []).map((it) => ({
      medicine: it.medicineName,
      qty: it.quantity,
      duration: `M:${it.morningDose} A:${it.afternoonDose} N:${it.nightDose} — ${it.mealTime}`,
      status: "Pending",
    })),
  };
}

function mapHistory(p) {
  const dispensedAt = p.dispensedAt || p.updatedAt || null;

  return {
    dbId: p.id,
    transactionId: p.id ? `T${String(p.id).padStart(4, "0")}` : "-",
    pid: p.patientCode,
    patientName: p.patientName,
    doctorId: p.doctorCode,
    doctorName: p.doctorName,
    billedAmount: Number(p.billedAmount ?? 0),
    dispensedAt,
    prescribedDate: p.sentToPharmacyAt
      ? new Date(p.sentToPharmacyAt).toLocaleDateString("en-GB")
      : "-",
    date: dispensedAt
        ? new Date(dispensedAt).toLocaleDateString("en-GB")
        : "-",
    age: "-",
    items: (p.items || []).map((it) => ({
      medicine: it.medicineName,
      qty: it.quantity,
      duration: `M:${it.morningDose} A:${it.afternoonDose} N:${it.nightDose} — ${it.mealTime}`,
      status: "Finished",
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

  useEffect(() => {
    async function fetchAll() {
      const header = getAuthHeader();
      if (!header) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        const [pendingRes, finishedRes] = await Promise.all([
          requestPrescriptionApi("/pending", { headers: header }),
          requestPrescriptionApi("/finished", { headers: header }),
        ]);

        setPendingPrescriptions(Array.isArray(pendingRes) ? pendingRes.map(mapPrescription) : []);
        setPatientHistory(Array.isArray(finishedRes) ? finishedRes.map(mapHistory) : []);

      } catch (err) {
        setError("Failed to load prescriptions.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchAll();
  }, []);

  const getPendingByPid = (pid) => pendingPrescriptions.find((p) => p.pid === pid);

  const submitDispense = async (pid, billedAmount = 0) => {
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
        }),
      });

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
        doctorId: found.doctorId,
        doctorName: found.doctorName,
        billedAmount: Number(billedAmount.toFixed(2)),
        age: found.age,
        dispensedAt: nowIso,
        prescribedDate: found.date,
        date: nowDate,
        items: found.items.map((it) => ({ ...it, status: "Finished" })),
      };

      setPatientHistory((prev) => [finishedEntry, ...prev]);
      setPendingPrescriptions((prev) => prev.filter((p) => p.pid !== pid));

    } catch (err) {
      console.error("Failed to dispense:", err);
    }
  };

  const value = useMemo(
      () => ({
        pendingPrescriptions,
        patientHistory,
        getPendingByPid,
        submitDispense,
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
