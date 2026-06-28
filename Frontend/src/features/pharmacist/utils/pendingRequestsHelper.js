import { useState, useEffect } from "react";

export function getPendingRequests() {
  try {
    const saved = localStorage.getItem("hms_pending_requests");
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error("Error reading hms_pending_requests:", e);
    return [];
  }
}

export function findPendingRequestForMedicine(requests, medicineId, medicineName) {
  if (!Array.isArray(requests)) return null;
  const targetId = medicineId ? String(medicineId).toLowerCase() : null;
  const targetName = medicineName ? String(medicineName).toLowerCase().trim() : null;

  return requests.find(req => {
    if (targetId && req.medicineId && String(req.medicineId).toLowerCase() === targetId) {
      return true;
    }
    if (targetName && req.medicineName && String(req.medicineName).toLowerCase().trim() === targetName) {
      return true;
    }
    if (targetName && Array.isArray(req.items)) {
      return req.items.some(item => item.name && item.name.toLowerCase().includes(targetName));
    }
    return false;
  }) || null;
}

export function notifyRequestsUpdated() {
  window.dispatchEvent(new Event("storage"));
  window.dispatchEvent(new Event("hms_request_updated"));
}

export function usePendingRequests() {
  const [requests, setRequests] = useState(getPendingRequests);

  useEffect(() => {
    const handleUpdate = () => {
      setRequests(getPendingRequests());
    };

    window.addEventListener("storage", handleUpdate);
    window.addEventListener("hms_request_updated", handleUpdate);

    return () => {
      window.removeEventListener("storage", handleUpdate);
      window.removeEventListener("hms_request_updated", handleUpdate);
    };
  }, []);

  return requests;
}
