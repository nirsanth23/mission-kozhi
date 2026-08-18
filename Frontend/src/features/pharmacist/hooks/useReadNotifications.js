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

function persistReadIds(nextReadNotificationIds = []) {
  // Broadcast saved read-state changes so badges stay aligned across pharmacist screens.
  return updatePharmacistReadNotificationIds(
    stringifyReadNotificationIds(nextReadNotificationIds)
  ).then(() => {
    window.dispatchEvent(new Event(PHARMACIST_NOTIFICATIONS_SYNC_EVENT));
  });
}

export default function useReadNotifications(
  notifications = [],
  options = {}
) {
  const { autoMarkAll = false } = options;
  const [readNotificationIds, setReadNotificationIds] = useState([]);

  const readIdsKey = useMemo(
    // Use a stable key so effects run only when the actual read-id set changes.
    () => stringifyReadNotificationIds(readNotificationIds),
    [readNotificationIds]
  );

  const loadReadNotificationIds = useCallback(async () => {
    // Pull server-backed read state so refreshes and device switches keep user progress.
    const rawIds = await getPharmacistReadNotificationIds();
    const parsed = parseReadNotificationIds(rawIds);
    setReadNotificationIds(parsed);
    return parsed;
  }, []);

  const markAsRead = useCallback((notificationId) => {
    let updatedReadIds = null;

    setReadNotificationIds((current) => {
      const next = markNotificationAsRead(notificationId, current);
      // Skip persistence when nothing changed to avoid extra API writes during list rerenders.
      if (
        stringifyReadNotificationIds(next) === stringifyReadNotificationIds(current)
      ) {
        return current;
      }

      updatedReadIds = next;
      return next;
    });

    if (updatedReadIds) {
      persistReadIds(updatedReadIds).catch((error) => {
        console.warn("Failed to persist read notification", error);
      });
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
      persistReadIds(updatedReadIds).catch((error) => {
        console.warn("Failed to persist all read notifications", error);
      });
    }
  }, [notifications]);

  useEffect(() => {
    // Guard async callbacks so state is not touched after this hook unmounts.
    let mounted = true;

    // Prime local state once so the first render reflects stored read preferences quickly.
    loadReadNotificationIds().catch((error) => {
      if (!mounted) return;
      console.warn("Failed to fetch pharmacist read notifications", error);
    });

    const syncReadNotifications = () => {
      // Re-sync when another pharmacist view updates read status.
      loadReadNotificationIds().catch((error) => {
        console.warn("Failed to sync pharmacist read notifications", error);
      });
    };

    window.addEventListener(
      PHARMACIST_NOTIFICATIONS_SYNC_EVENT,
      syncReadNotifications
    );

    return () => {
      mounted = false;
      window.removeEventListener(
        PHARMACIST_NOTIFICATIONS_SYNC_EVENT,
        syncReadNotifications
      );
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
    persistReadIds(next).catch((error) => {
      console.warn("Failed to persist cleaned read notifications", error);
    });
  }, [autoMarkAll, notifications, readIdsKey, readNotificationIds]);

  return {
    readNotificationIds,
    setReadNotificationIds,
    markAsRead,
    markAllAsRead,
    refreshReadNotificationIds: loadReadNotificationIds,
  };
}
