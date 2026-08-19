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

export function getPriorityRank(priority) {
  const norm = String(priority || "").trim().toUpperCase();
  if (norm === "CRITICAL" || norm === "EMERGENCY") return 1;
  if (norm === "URGENT" || norm === "HIGH") return 2;
  return 3; // ROUTINE, NORMAL, etc.
}

export function getPrescriptionRows(activeTab, pendingPrescriptions = [], patientHistory = [], medicines = []) {
  const isPending = activeTab === "pending";
  const list = isPending ? pendingPrescriptions : patientHistory;

  return [...list]
    .sort((a, b) => {
      if (isPending) {
        // Critical / Emergency prescriptions are displayed at the very top
        const rankA = getPriorityRank(derivePriority(a));
        const rankB = getPriorityRank(derivePriority(b));
        if (rankA !== rankB) {
          return rankA - rankB; // Lower rank number = higher visual priority (Critical at top)
        }
        // FIFO order: Earliest prescribed first at the top
        return getRowTimestamp(a) - getRowTimestamp(b);
      } else {
        // Finished history: Most recently dispensed first
        return getRowTimestamp(b) - getRowTimestamp(a);
      }
    })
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

  const isCancelledView = source === "cancelled";
  const isFinishedView = source === "finished";

  let data = null;
  if (isCancelledView) {
    data = historyData || pendingData;
  } else if (isFinishedView) {
    data = historyData;
  } else {
    data = pendingData || historyData;
  }

  const normStatus = String(data?.status || "").toUpperCase();
  const isCancelled = isCancelledView || normStatus.includes("CANCEL") || Boolean(data?.deleted);
  const isDispensed = !isCancelled && (isFinishedView || normStatus.includes("DISPENSED") || normStatus.includes("FINISHED") || (!pendingData && Boolean(historyData)));

  return {
    pendingData,
    historyData,
    data,
    isDispensed,
    isCancelled,
    isFinishedView,
    isCancelledView,
  };
}
