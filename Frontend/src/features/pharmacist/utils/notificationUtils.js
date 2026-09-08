export const LOW_STOCK_THRESHOLD = 100;
export const PHARMACIST_NOTIFICATIONS_SYNC_EVENT = "pharmacist-notifications-sync";
export const PHARMACIST_PREFERENCES_SYNC_EVENT = "pharmacist-preferences-sync";
const PHARMACIST_NOTIFICATION_FIRST_SEEN_KEY = "pharmacist_notification_first_seen";

// keep JSON parsing safe so a bad stored value does not break the notification UI.
function safeParseJson(rawValue, fallbackValue) {
  if (!rawValue || typeof rawValue !== "string") return fallbackValue;
  try {
    return JSON.parse(rawValue);
  } catch {
    return fallbackValue;
  }
}

// remember when each alert first appeared so the list can stay stable for users.
function getFirstSeenRegistry() {
  if (typeof window === "undefined") return {};
  return safeParseJson(
    window.localStorage.getItem(PHARMACIST_NOTIFICATION_FIRST_SEEN_KEY),
    {}
  );
}

// persist first-seen timestamps locally so notification order survives refreshes.
function saveFirstSeenRegistry(registry = {}) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    PHARMACIST_NOTIFICATION_FIRST_SEEN_KEY,
    JSON.stringify(registry)
  );
}

// attach stable timestamps so newer notifications can be sorted consistently.
function attachFirstSeenTimestamps(notifications = []) {
  const registry = getFirstSeenRegistry();
  const now = Date.now();
  const nextRegistry = {};

  const enriched = notifications.map((notification) => {
    const existingFirstSeen = Number(registry[notification.id]);
    const firstSeenAt = Number.isFinite(existingFirstSeen) && existingFirstSeen > 0
      ? existingFirstSeen
      : now;

    nextRegistry[notification.id] = firstSeenAt;

    return {
      ...notification,
      firstSeenAt,
    };
  });

  saveFirstSeenRegistry(nextRegistry);
  return enriched;
}

// notify other pharmacist views when the seen-alert list changes.
function notifyNotificationsChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PHARMACIST_NOTIFICATIONS_SYNC_EVENT));
  }
}

// let notification-heavy screens refresh when preference toggles change.
export function notifyPreferencesChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PHARMACIST_PREFERENCES_SYNC_EVENT));
  }
}

// normalize read IDs from storage so the UI can treat them as a simple list.
export function parseReadNotificationIds(readNotificationIdsValue) {
  if (!readNotificationIdsValue || typeof readNotificationIdsValue !== "string") {
    return [];
  }

  return readNotificationIdsValue
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

// store read IDs in a compact format that is easy to save and sync.
export function stringifyReadNotificationIds(ids = []) {
  if (!Array.isArray(ids) || ids.length === 0) return "";
  return Array.from(new Set(ids.map((id) => String(id).trim()).filter(Boolean))).join(",");
}

// adds a new notification ID only if it’s not already in the list.
export function markNotificationAsRead(notificationId, readNotificationIds = []) {
  if (!notificationId) return readNotificationIds;
  const current = new Set(readNotificationIds);
  current.add(notificationId);
  return Array.from(current);
}

// adds all notification IDs to the read list, ensuring each ID appears only once.
export function markAllNotificationsAsRead(notifications = [], readNotificationIds = []) {
  if (!Array.isArray(notifications) || notifications.length === 0) return readNotificationIds;
  const current = new Set(readNotificationIds);
  notifications.forEach((notification) => current.add(notification.id));
  return Array.from(current);
}

// It removes invalid or outdated read IDs that don’t match current notifications.
export function keepOnlyValidReadNotifications(notifications = [], readNotificationIds = []) {
  if (!Array.isArray(notifications)) return readNotificationIds;
  const validIds = new Set(notifications.map((notification) => notification.id));
  return readNotificationIds.filter((id) => validIds.has(id));
}

// It tells you whether a specific notification is read or not.
export function isNotificationRead(notificationId, readNotificationIds = []) {
  return readNotificationIds.includes(notificationId);
}

// Deduplicate notifications by ID so no two alerts share a key
function deduplicateNotifications(notifications = []) {
  const seenIds = new Set();
  const unique = [];
  notifications.forEach((item, index) => {
    if (!item) return;
    const baseId = item.id || `notif-${index}`;
    let finalId = baseId;
    let counter = 1;
    while (seenIds.has(finalId)) {
      finalId = `${baseId}-${counter}`;
      counter++;
    }
    seenIds.add(finalId);
    unique.push({ ...item, id: finalId });
  });
  return unique;
}

// Then enhances notifications with timestamps before returning.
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

    // It checks each medicine and creates a warning notification if stock is low.
    if (prefs.notifStockAlerts && activeStock < LOW_STOCK_THRESHOLD) {
      entries.push({
        id: `low-stock-${medicineId || medicineName}`,
        type: "low-stock",
        severity: "warning",
        title: "Low Stock Alert",
        message: `${medicineName} has only ${activeStock} active units left.`,
        medicineId,
        route: medicineId ? `/medicines/${medicineId}` : "/inventory",
      });
    }

    //It checks each medicine and creates a warning notification if stock is expired.
    if (prefs.notifStockAlerts && expiredStock > 0) {
      entries.push({
        id: `expired-stock-${medicineId || medicineName}`,
        type: "expired-stock",
        severity: "critical",
        title: "Expired Stock Alert",
        message: `${medicineName} has ${expiredStock} expired units that require immediate action.`,
        medicineId,
        route: "/inventory?tab=expired",
      });
    }

    // It checks if any active stock batches are missing an expiry date.
    const stockBatches = Array.isArray(medicine?.stockBatches) ? medicine.stockBatches : [];
    const missingExpiryBatches = stockBatches.filter(b => (b.quantity ?? 0) > 0 && (!b.expiryDate || b.expiryDate === "N/A" || b.expiryDate === ""));
    if (prefs.notifStockAlerts && missingExpiryBatches.length > 0) {
      entries.push({
        id: `missing-expiry-${medicineId || medicineName}`,
        type: "missing-expiry",
        severity: "warning",
        title: "Missing Expiry Date Alert",
        message: `${medicineName} has ${missingExpiryBatches.length} stock batch(es) missing an expiry date. Please update batch expiry.`,
        medicineId,
        route: medicineId ? `/medicines/${medicineId}` : "/inventory",
      });
    }

    return entries;
  });

  // Adds a queue warning if prescriptions are pending
  const pendingCount = Number(options.pendingCount ?? 0);
  if (prefs.notifPrescriptionQueue && pendingCount > 0) {
    notifications.push({
      id: "prescription-queue",
      type: "prescription-queue",
      severity: "warning",
      title: "Prescription Queue Alert",
      message: `${pendingCount} prescription(s) are waiting in the queue.`,
      route: "/prescriptions",
    });
  }

  // Include approved/rejected stock replenishment and supplier notifications that are strictly intended for Pharmacy
  if (typeof window !== "undefined") {
    try {
      const savedApproved = window.localStorage.getItem("hms_approved_notifications");
      if (savedApproved) {
        const parsedApproved = JSON.parse(savedApproved);
        if (Array.isArray(parsedApproved)) {
          const pharmacyAlerts = parsedApproved
            .filter((item) => {
              if (!item || typeof item !== "object") return false;
              // Must explicitly belong to the Pharmacy department
              if (item.department !== "Pharmacy") return false;
              // Accept stock and supplier approval/rejection alerts for pharmacy
              return (
                item.type === "approved-stock" ||
                item.type === "rejected-stock" ||
                item.type === "stock-transfer" ||
                item.type === "approved-supplier" ||
                item.type === "rejected-supplier" ||
                item.type === "supplier-approved" ||
                item.type === "supplier-rejected"
              );
            })
            .map((item) => {
              if (
                item.type === "approved-supplier" ||
                item.type === "rejected-supplier" ||
                item.type === "supplier-approved" ||
                item.type === "supplier-rejected"
              ) {
                return {
                  ...item,
                  route: item.route || "/inventory"
                };
              }

              // Dynamically match against live medicines list to ensure route always points to the exact medicine
              let matchedMed = null;
              if (Array.isArray(medicines) && medicines.length > 0) {
                matchedMed = medicines.find((m) => {
                  if (item.medicineId && (String(m.id) === String(item.medicineId) || (m.sku && m.sku === item.medicineId))) {
                    return true;
                  }
                  if (item.medicineName && m.name && m.name.toLowerCase().trim() === item.medicineName.toLowerCase().trim()) {
                    return true;
                  }
                  if (item.item && m.name && m.name.toLowerCase().trim() === item.item.toLowerCase().trim()) {
                    return true;
                  }
                  if (item.message && m.name) {
                    const cleanName = m.name.toLowerCase().trim();
                    if (item.message.toLowerCase().includes(`"${cleanName}"`) || item.message.toLowerCase().includes(cleanName)) {
                      return true;
                    }
                  }
                  return false;
                });
              }

              const resolvedMedicineId = matchedMed?.id || item.medicineId;
              const resolvedRoute = resolvedMedicineId ? `/medicines/${resolvedMedicineId}` : (item.route || "/inventory");

              return {
                ...item,
                medicineId: resolvedMedicineId,
                route: resolvedRoute
              };
            });
          notifications.push(...pharmacyAlerts);
        }
      }
    } catch (e) {
      console.error("Error reading hms_approved_notifications:", e);
    }
  }

  // Then enhances notifications with timestamps and deduplicates IDs before returning.
  return attachFirstSeenTimestamps(deduplicateNotifications(notifications));
}

// show newer alerts first so users see the most recent work before older items.
export function sortNotificationsByLatest(notifications = []) {
  return [...notifications].sort((a, b) => (b.firstSeenAt || 0) - (a.firstSeenAt || 0));
}

// keep critical alerts at the top while still ordering same-severity items by recency.
export function sortNotificationsByCriticalThenLatest(notifications = []) {
  return [...notifications].sort((a, b) => {
    if (a.severity !== b.severity) {
      return a.severity === "critical" ? -1 : 1;
    }

    return (b.firstSeenAt || 0) - (a.firstSeenAt || 0);
  });
}
