export const LOW_STOCK_THRESHOLD = 100;
export const PHARMACIST_NOTIFICATIONS_SYNC_EVENT = "pharmacist-notifications-sync";
export const PHARMACIST_PREFERENCES_SYNC_EVENT = "pharmacist-preferences-sync";

function notifyNotificationsChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PHARMACIST_NOTIFICATIONS_SYNC_EVENT));
  }
}

export function notifyPreferencesChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PHARMACIST_PREFERENCES_SYNC_EVENT));
  }
}

export function parseReadNotificationIds(readNotificationIdsValue) {
  if (!readNotificationIdsValue || typeof readNotificationIdsValue !== "string") {
    return [];
  }

  return readNotificationIdsValue
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

export function stringifyReadNotificationIds(ids = []) {
  if (!Array.isArray(ids) || ids.length === 0) return "";
  return Array.from(new Set(ids.map((id) => String(id).trim()).filter(Boolean))).join(",");
}

export function markNotificationAsRead(notificationId, readNotificationIds = []) {
  if (!notificationId) return readNotificationIds;
  const current = new Set(readNotificationIds);
  current.add(notificationId);
  return Array.from(current);
}

export function markAllNotificationsAsRead(notifications = [], readNotificationIds = []) {
  if (!Array.isArray(notifications) || notifications.length === 0) return readNotificationIds;
  const current = new Set(readNotificationIds);
  notifications.forEach((notification) => current.add(notification.id));
  return Array.from(current);
}

export function keepOnlyValidReadNotifications(notifications = [], readNotificationIds = []) {
  if (!Array.isArray(notifications)) return readNotificationIds;
  const validIds = new Set(notifications.map((notification) => notification.id));
  return readNotificationIds.filter((id) => validIds.has(id));
}

export function isNotificationRead(notificationId, readNotificationIds = []) {
  return readNotificationIds.includes(notificationId);
}

export function buildPharmacistNotifications(medicines = [], options = {}) {
  const prefs = {
    notifStockAlerts: options.notifStockAlerts ?? true,
    notifPrescriptionQueue: options.notifPrescriptionQueue ?? true,
  };

  const notifications = medicines.flatMap((medicine) => {
    const entries = [];
    const activeStock = Number(medicine?.activeStock ?? 0);
    const expiredStock = Number(medicine?.expiredStock ?? 0);
    const medicineName = medicine?.name || "Unknown medicine";
    const medicineId = medicine?.id;

    if (prefs.notifStockAlerts && activeStock < LOW_STOCK_THRESHOLD) {
      entries.push({
        id: `low-stock-${medicineId}-${activeStock}`,
        type: "low-stock",
        severity: "warning",
        title: "Low Stock Alert",
        message: `${medicineName} has only ${activeStock} active units left.`,
        medicineId,
        route: medicineId ? `/medicines/${medicineId}` : "/medicines",
      });
    }

    if (prefs.notifStockAlerts && expiredStock > 0) {
      entries.push({
        id: `expired-stock-${medicineId}-${expiredStock}`,
        type: "expired-stock",
        severity: "critical",
        title: "Expired Stock Alert",
        message: `${medicineName} has ${expiredStock} expired units that require immediate action.`,
        medicineId,
        route: "/expired-medicines",
      });
    }

    return entries;
  });

  const pendingCount = Number(options.pendingCount ?? 0);
  if (prefs.notifPrescriptionQueue && pendingCount > 0) {
    notifications.push({
      id: `prescription-queue-${pendingCount}`,
      type: "prescription-queue",
      severity: "warning",
      title: "Prescription Queue Alert",
      message: `${pendingCount} prescription(s) are waiting in the queue.`,
      route: "/prescriptions",
    });
  }

  return notifications.sort((a, b) => {
    if (a.severity === b.severity) return 0;
    return a.severity === "critical" ? -1 : 1;
  });
}
