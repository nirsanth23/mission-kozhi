export const LOW_STOCK_THRESHOLD = 100;
const READ_NOTIFICATION_IDS_KEY = "pharmacist_read_notification_ids";
const PREFS_KEY = "hms_pharmacist_preferences";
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

export function getNotificationPreferences() {
  if (typeof window === "undefined") {
    return {
      notifStockAlerts: true,
      notifPrescriptionQueue: true,
      notifSound: false,
    };
  }

  try {
    const raw = localStorage.getItem(PREFS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      notifStockAlerts: parsed?.notifStockAlerts ?? true,
      notifPrescriptionQueue: parsed?.notifPrescriptionQueue ?? true,
      notifSound: parsed?.notifSound ?? false,
    };
  } catch (error) {
    console.error("Failed to parse pharmacist notification preferences", error);
    return {
      notifStockAlerts: true,
      notifPrescriptionQueue: true,
      notifSound: false,
    };
  }
}

export function getReadNotificationIds() {
  if (typeof window === "undefined") return [];

  try {
    const raw = localStorage.getItem(READ_NOTIFICATION_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to parse read notification ids", error);
    return [];
  }
}

function saveReadNotificationIds(ids = []) {
  if (typeof window === "undefined") return;
  localStorage.setItem(READ_NOTIFICATION_IDS_KEY, JSON.stringify(ids));
  notifyNotificationsChanged();
}

export function markNotificationAsRead(notificationId) {
  if (!notificationId) return;
  const current = new Set(getReadNotificationIds());
  current.add(notificationId);
  saveReadNotificationIds(Array.from(current));
}

export function markAllNotificationsAsRead(notifications = []) {
  if (!Array.isArray(notifications) || notifications.length === 0) return;
  const current = new Set(getReadNotificationIds());
  notifications.forEach((notification) => current.add(notification.id));
  saveReadNotificationIds(Array.from(current));
}

export function keepOnlyValidReadNotifications(notifications = []) {
  if (!Array.isArray(notifications)) return;
  const validIds = new Set(notifications.map((notification) => notification.id));
  const cleaned = getReadNotificationIds().filter((id) => validIds.has(id));
  saveReadNotificationIds(cleaned);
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
