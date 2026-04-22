// src/context/PrescriptionContext.jsx
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const API = "http://localhost:8081";
const PrescriptionContext = createContext(null);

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
  return {
    dbId: p.id,
    transactionId: p.id ? `T${String(p.id).padStart(4, "0")}` : "-",
    pid: p.patientCode,
    patientName: p.patientName,
    doctorId: p.doctorCode,
    doctorName: p.doctorName,
    billedAmount: Number(p.billedAmount ?? 0),
    dispensedAt: p.updatedAt || null,
    prescribedDate: p.sentToPharmacyAt
      ? new Date(p.sentToPharmacyAt).toLocaleDateString("en-GB")
      : "-",
    date: p.updatedAt
        ? new Date(p.updatedAt).toLocaleDateString("en-GB")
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
          fetch(`${API}/pharmacist/prescriptions/pending`, { headers: header }),
          fetch(`${API}/pharmacist/prescriptions/finished`, { headers: header }),
        ]);

        const pendingData = await pendingRes.json();
        const finishedData = await finishedRes.json();

        setPendingPrescriptions(pendingData.map(mapPrescription));
        setPatientHistory(finishedData.map(mapHistory));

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
      await fetch(`${API}/pharmacist/prescriptions/${found.dbId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "DISPENSED",
          billedAmount: Number(billedAmount.toFixed(2)),
        }),
      });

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