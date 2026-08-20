import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getPharmacistReadNotificationIds,
  updatePharmacistReadNotificationIds,
} from "../api/pharmacistSettingsApi";
import {
  keepOnlyValidReadNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  parseReadNotificationIds,
  PHARMACIST_NOTIFICATIONS_SYNC_EVENT,
  stringifyReadNotificationIds,
} from "../utils/notificationUtils";

const PHARMACIST_READ_STORAGE_KEY = "pharmacist_read_notification_ids";

function getLocalReadIds() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PHARMACIST_READ_STORAGE_KEY);
    return parseReadNotificationIds(raw);
  } catch {
    return [];
  }
}

function persistReadIds(nextReadNotificationIds = []) {
  const serialized = stringifyReadNotificationIds(nextReadNotificationIds);
  // 1. Immediately store in localStorage so all components & tabs update with zero latency
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PHARMACIST_READ_STORAGE_KEY, serialized);
      window.dispatchEvent(new Event(PHARMACIST_NOTIFICATIONS_SYNC_EVENT));
    } catch (e) {
      console.warn("Failed to write read notifications to localStorage", e);
    }
  }

  // 2. Asynchronously sync to backend
  return updatePharmacistReadNotificationIds(serialized).catch((error) => {
    console.warn("Failed to persist read notifications to backend", error);
  });
}

export default function useReadNotifications(
  notifications = [],
  options = {}
) {
  const { autoMarkAll = false } = options;
  const [readNotificationIds, setReadNotificationIds] = useState(() => getLocalReadIds());

  const readIdsKey = useMemo(
    // Use a stable key so effects run only when the actual read-id set changes.
    () => stringifyReadNotificationIds(readNotificationIds),
    [readNotificationIds]
  );

  const loadReadNotificationIds = useCallback(async () => {
    // 1. Check localStorage first
    const local = getLocalReadIds();
    setReadNotificationIds((current) => {
      const merged = Array.from(new Set([...current, ...local]));
      return merged;
    });

    // 2. Pull server-backed read state and merge
    try {
      const rawIds = await getPharmacistReadNotificationIds();
      const serverIds = parseReadNotificationIds(rawIds);
      if (serverIds.length > 0) {
        setReadNotificationIds((current) => {
          const merged = Array.from(new Set([...current, ...serverIds]));
          if (typeof window !== "undefined") {
            try {
              window.localStorage.setItem(
                PHARMACIST_READ_STORAGE_KEY,
                stringifyReadNotificationIds(merged)
              );
            } catch {}
          }
          return merged;
        });
      }
      return serverIds;
    } catch (e) {
      return local;
    }
  }, []);

  const markAsRead = useCallback((notificationId) => {
    let updatedReadIds = null;

    setReadNotificationIds((current) => {
      const next = markNotificationAsRead(notificationId, current);
      if (
        stringifyReadNotificationIds(next) === stringifyReadNotificationIds(current)
      ) {
        return current;
      }

      updatedReadIds = next;
      return next;
    });

    if (updatedReadIds) {
      persistReadIds(updatedReadIds);
    }
  }, []);

  const markAllAsRead = useCallback(() => {
    let updatedReadIds = null;

    setReadNotificationIds((current) => {
      const next = markAllNotificationsAsRead(notifications, current);
      if (
        stringifyReadNotificationIds(next) === stringifyReadNotificationIds(current)
      ) {
        return current;
      }

      updatedReadIds = next;
      return next;
    });

    if (updatedReadIds) {
      persistReadIds(updatedReadIds);
    }
  }, [notifications]);

  useEffect(() => {
    let mounted = true;

    loadReadNotificationIds().catch((error) => {
      if (!mounted) return;
      console.warn("Failed to fetch pharmacist read notifications", error);
    });

    const syncReadNotifications = () => {
      const local = getLocalReadIds();
      setReadNotificationIds(local);
    };

    window.addEventListener(
      PHARMACIST_NOTIFICATIONS_SYNC_EVENT,
      syncReadNotifications
    );
    window.addEventListener("storage", syncReadNotifications);

    return () => {
      mounted = false;
      window.removeEventListener(
        PHARMACIST_NOTIFICATIONS_SYNC_EVENT,
        syncReadNotifications
      );
      window.removeEventListener("storage", syncReadNotifications);
    };
  }, [loadReadNotificationIds]);

  useEffect(() => {
    if (!Array.isArray(notifications) || notifications.length === 0) {
      return;
    }
    // Remove stale ids when notification data changes so unread counts stay accurate.
    const cleaned = keepOnlyValidReadNotifications(notifications, readNotificationIds);
    const next = autoMarkAll
      // Support screens that intentionally treat incoming notifications as seen.
      ? markAllNotificationsAsRead(notifications, cleaned)
      : cleaned;

    // Exit early to prevent save loops when cleanup produces the same read-id state.
    if (stringifyReadNotificationIds(next) === readIdsKey) {
      return;
    }

    setReadNotificationIds(next);
    persistReadIds(next);
  }, [autoMarkAll, notifications, readIdsKey, readNotificationIds]);

  return {
    readNotificationIds,
    setReadNotificationIds,
    markAsRead,
    markAllAsRead,
    refreshReadNotificationIds: loadReadNotificationIds,
  };
}
