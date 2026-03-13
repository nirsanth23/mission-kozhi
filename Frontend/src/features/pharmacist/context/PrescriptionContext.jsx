// src/context/PrescriptionContext.jsx
import React, { createContext, useContext, useMemo, useState } from "react";

const PrescriptionContext = createContext(null);

const initialPending = [
  {
    pid: "HMS01",
    dt: "01 Dec 2021 10:25",
    patientName: "Anbu",
    doctorId: "D24",
    doctorName: "Moorthy",
    age: 29,
    date: "03/12/2025",
    tokenNo: 37,
    paymentDone: true,
    items: [
      { medicine: "Amoxicillin 250mg", qty: "Take 1 capsule every 8 hours", duration: "5 Days", status: "Pending" },
      { medicine: "Metformin 500mg", qty: "Twice a day", duration: "7 Days", status: "Pending" },
      { medicine: "Amoxicillin 250mg", qty: "Take 1 capsule every 8 hours", duration: "5 Days", status: "Pending" },
    ],
  },
  {
    pid: "HMS02",
    dt: "02 Dec 2021 18:25",
    patientName: "Jegan",
    doctorId: "D12",
    doctorName: "Sundar",
    age: 31,
    date: "14/10/2025",
    tokenNo: 12,
    paymentDone: true,
    items: [
      { medicine: "Metformin 500mg", qty: "Twice a day", duration: "7 Days", status: "Pending" },
      { medicine: "Amoxicillin 250mg", qty: "Take 1 capsule every 8 hours", duration: "5 Days", status: "Pending" },
    ],
  },
  {
    pid: "HMS03",
    dt: "03 Dec 2021 18:25",
    patientName: "Francis",
    doctorId: "D22",
    doctorName: "Praveen",
    age: 27,
    date: "03/12/2025",
    tokenNo: 18,
    paymentDone: false,
    items: [{ medicine: "Amoxicillin 250mg", qty: "Twice a day", duration: "5 Days", status: "Pending" }],
  },
];

const initialHistory = [
  {
    pid: "HMS01",
    doctorId: "D24",
    age: 29,
    date: "03/12/2025",
    items: [
      { medicine: "Amoxicillin 250mg", qty: "Take 1 capsule every 8 hours", duration: "5 Days", status: "Finished" },
      { medicine: "Metformin 500mg", qty: "Twice a day", duration: "7 Days", status: "Finished" },
      { medicine: "Amoxicillin 250mg", qty: "Take 1 capsule every 8 hours", duration: "5 Days", status: "Finished" },
    ],
  },
  {
    pid: "HMS01",
    doctorId: "D12",
    age: 29,
    date: "14/10/2025",
    items: [
      { medicine: "Amoxicillin 250mg", qty: "Take 1 capsule every 8 hours", duration: "5 Days", status: "Finished" },
      { medicine: "Metformin 500mg", qty: "Twice a day", duration: "7 Days", status: "Finished" },
    ],
  },
];

export function PrescriptionProvider({ children }) {
  const [pendingPrescriptions, setPendingPrescriptions] = useState(initialPending);
  const [patientHistory, setPatientHistory] = useState(initialHistory);

  const getPendingByPid = (pid) => pendingPrescriptions.find((p) => p.pid === pid);

  const submitDispense = (pid) => {
    const found = pendingPrescriptions.find((p) => p.pid === pid);
    if (!found) return;

    // add to history as "Finished"
    const finishedEntry = {
      pid: found.pid,
      doctorId: found.doctorId,
      age: found.age,
      date: found.date,
      items: found.items.map((it) => ({ ...it, status: "Finished" })),
    };

    setPatientHistory((prev) => [finishedEntry, ...prev]);
    setPendingPrescriptions((prev) => prev.filter((p) => p.pid !== pid));
  };

  const value = useMemo(
    () => ({
      pendingPrescriptions,
      patientHistory,
      getPendingByPid,
      submitDispense,
      setPendingPrescriptions,
      setPatientHistory,
    }),
    [pendingPrescriptions, patientHistory]
  );

  return <PrescriptionContext.Provider value={value}>{children}</PrescriptionContext.Provider>;
}

export function usePrescription() {
  const ctx = useContext(PrescriptionContext);
  if (!ctx) throw new Error("usePrescription must be used inside PrescriptionProvider");
  return ctx;
}
