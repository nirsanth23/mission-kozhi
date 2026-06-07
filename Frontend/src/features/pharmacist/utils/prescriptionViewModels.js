import { calculatePrescriptionBill } from "./prescriptionBilling.js";

function parseDateLabel(value) {
  // Normalize legacy date labels so old and new records can be ordered together.
  if (!value || typeof value !== "string") return null;

  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getRowTimestamp(entry) {
  const isoCandidate = entry.dispensedAt || entry.queuedAt || null;
  if (isoCandidate) {
    const isoParsed = new Date(isoCandidate);
    if (!Number.isNaN(isoParsed.getTime())) {
      return isoParsed.getTime();
    }
  }

  const labelCandidate = entry.dt || entry.date;
  const labelParsed = parseDateLabel(labelCandidate);
  if (labelParsed) {
    return labelParsed.getTime();
  }

  return Number(entry.dbId || 0);
}

export function derivePriority(item) {
  if (item?.priority && typeof item.priority === "string") {
    return item.priority.trim().toUpperCase();
  }
  return "ROUTINE";
}

export function getPrescriptionRows(activeTab, pendingPrescriptions = [], patientHistory = [], medicines = []) {
  const list = activeTab === "pending" ? pendingPrescriptions : patientHistory;

  return [...list]
    .sort((a, b) => getRowTimestamp(a) - getRowTimestamp(b))
    .map((item) => ({
      ...item,
      priority: derivePriority(item),
      bill: calculatePrescriptionBill(item.items, medicines),
    }));
}

export function resolvePrescriptionDetailsData({
  pid,
  source,
  historyId,
  getPendingByPid,
  patientHistory = [],
  pendingPrescriptions = [],
}) {
  const pendingData = historyId
    ? pendingPrescriptions.find((p) => p.dbId === historyId)
    : getPendingByPid(pid);
  const historyData = historyId
    ? patientHistory.find((h) => h.dbId === historyId)
    : patientHistory.find((h) => h.pid === pid);

  const isFinishedView = source === "finished";
  const data = isFinishedView ? historyData : (pendingData || historyData);
  const isDispensed = isFinishedView || (!pendingData && Boolean(historyData));

  return {
    pendingData,
    historyData,
    data,
    isDispensed,
    isFinishedView,
  };
}