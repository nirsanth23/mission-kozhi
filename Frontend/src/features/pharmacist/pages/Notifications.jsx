import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, AlertOctagon, Bell, ChevronRight } from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import {
  getPharmacistProfileSettings,
  getPharmacistReadNotificationIds,
  updatePharmacistReadNotificationIds,
} from "../api/pharmacistSettingsApi";
import {
  buildPharmacistNotifications,
  isNotificationRead,
  keepOnlyValidReadNotifications,
  LOW_STOCK_THRESHOLD,
  markAllNotificationsAsRead,
  parseReadNotificationIds,
  stringifyReadNotificationIds,
  PHARMACIST_PREFERENCES_SYNC_EVENT,
  PHARMACIST_NOTIFICATIONS_SYNC_EVENT,
} from "../utils/notificationUtils.js";

const DEFAULT_PREFERENCES = {
  notifStockAlerts: true,
  notifPrescriptionQueue: true,
};

export default function Notifications() {
  const { medicines } = useMedicines();
  const { pendingPrescriptions } = usePrescription();
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [readNotificationIds, setReadNotificationIds] = useState([]);

  useEffect(() => {
    let mounted = true;

    const loadPreferences = async () => {
      try {
        const data = await getPharmacistProfileSettings();
        if (!mounted || !data) return;
        setPreferences({
          notifStockAlerts: data.notifStockAlerts ?? true,
          notifPrescriptionQueue: data.notifPrescriptionQueue ?? true,
        });
      } catch (error) {
        console.warn("Failed to fetch pharmacist notification preferences", error);
      }
    };

    loadPreferences();

    const syncPreferences = () => {
      loadPreferences();
    };

    window.addEventListener(PHARMACIST_PREFERENCES_SYNC_EVENT, syncPreferences);
    return () => {
      mounted = false;
      window.removeEventListener(PHARMACIST_PREFERENCES_SYNC_EVENT, syncPreferences);
    };
  }, []);

  const notifications = useMemo(
    () =>
      buildPharmacistNotifications(medicines, {
        notifStockAlerts: preferences.notifStockAlerts,
        notifPrescriptionQueue: preferences.notifPrescriptionQueue,
        pendingCount: pendingPrescriptions.length,
      }),
    [medicines, pendingPrescriptions.length, preferences]
  );

  useEffect(() => {
    let mounted = true;

    const loadReadNotificationIds = async () => {
      try {
        const rawIds = await getPharmacistReadNotificationIds();
        if (!mounted) return;
        setReadNotificationIds(parseReadNotificationIds(rawIds));
      } catch (error) {
        console.warn("Failed to fetch pharmacist read notifications", error);
      }
    };

    loadReadNotificationIds();

    const syncReadNotifications = () => {
      loadReadNotificationIds();
    };

    window.addEventListener(PHARMACIST_NOTIFICATIONS_SYNC_EVENT, syncReadNotifications);
    return () => {
      mounted = false;
      window.removeEventListener(PHARMACIST_NOTIFICATIONS_SYNC_EVENT, syncReadNotifications);
    };
  }, []);

  useEffect(() => {
    const cleaned = keepOnlyValidReadNotifications(notifications, readNotificationIds);
    const allRead = markAllNotificationsAsRead(notifications, cleaned);

    if (
      stringifyReadNotificationIds(allRead) ===
      stringifyReadNotificationIds(readNotificationIds)
    ) {
      return;
    }

    setReadNotificationIds(allRead);
    updatePharmacistReadNotificationIds(stringifyReadNotificationIds(allRead))
      .then(() => {
        window.dispatchEvent(new Event(PHARMACIST_NOTIFICATIONS_SYNC_EVENT));
      })
      .catch((error) => {
        console.warn("Failed to persist read notifications", error);
      });
  }, [notifications, readNotificationIds]);

  const lowStockCount = useMemo(
    () => notifications.filter((n) => n.type === "low-stock").length,
    [notifications]
  );

  const expiredCount = useMemo(
    () => notifications.filter((n) => n.type === "expired-stock").length,
    [notifications]
  );

  return (
    <div>
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Notifications <span className="text-slate-900">({notifications.length})</span>
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Alerts are generated automatically from inventory health checks and prescription updates.
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5 shadow-card">
          <p className="text-sm font-semibold text-sky-700">Pending Prescriptions</p>
          <p className="mt-2 text-3xl font-extrabold text-sky-900">{pendingPrescriptions.length}</p>
        </div>

        <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-5 shadow-card">
          <p className="text-sm font-semibold text-yellow-700">Low Stock (&lt;{LOW_STOCK_THRESHOLD})</p>
          <p className="mt-2 text-3xl font-extrabold text-yellow-800">{lowStockCount}</p>
        </div>

        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 shadow-card">
          <p className="text-sm font-semibold text-red-700">Expired Stock</p>
          <p className="mt-2 text-3xl font-extrabold text-red-800">{expiredCount}</p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl bg-white shadow-card">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-extrabold text-slate-900">System Alerts</h2>
        </div>

        <div className="px-6 py-4">
          {notifications.length === 0 ? (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-5">
              <Bell size={18} className="text-slate-500" />
              <p className="text-sm font-semibold text-slate-600">
                No alerts right now. All monitored systems look healthy.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => {
                const isRead = isNotificationRead(
                  notification.id,
                  readNotificationIds
                );

                const isExpired = notification.type === "expired-stock";
                const isLowStock = notification.type === "low-stock";

                const rowClass = isExpired
                  ? "border-red-200 bg-red-50"
                  : isLowStock
                  ? "border-yellow-200 bg-yellow-50"
                  : "border-sky-200 bg-sky-50";

                const iconClass = isExpired
                  ? "mt-0.5 shrink-0 text-red-600"
                  : isLowStock
                  ? "mt-0.5 shrink-0 text-yellow-700"
                  : "mt-0.5 shrink-0 text-sky-700";

                const titleClass = isExpired
                  ? "text-red-800"
                  : isLowStock
                  ? "text-yellow-800"
                  : "text-sky-800";

                const messageClass = isExpired
                  ? "text-red-700"
                  : isLowStock
                  ? "text-yellow-700"
                  : "text-sky-700";

                const buttonClass = isExpired
                  ? "bg-white text-red-700 hover:bg-red-100"
                  : isLowStock
                  ? "bg-white text-yellow-700 hover:bg-yellow-100"
                  : "bg-white text-sky-700 hover:bg-sky-100";

                return (
                  <div
                    key={notification.id}
                    className={[
                      "flex items-center justify-between gap-4 rounded-xl border px-4 py-4 transition-opacity",
                      isRead ? "opacity-75" : "opacity-100",
                      rowClass,
                    ].join(" ")}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      {isExpired ? (
                        <AlertOctagon size={18} className={iconClass} />
                      ) : (
                        <AlertTriangle size={18} className={iconClass} />
                      )}

                      <div className="min-w-0">
                        <p
                          className={[
                            "text-sm font-bold",
                            titleClass,
                          ].join(" ")}
                        >
                          {notification.title}
                        </p>
                        <p
                          className={[
                            "mt-1 text-sm",
                            messageClass,
                          ].join(" ")}
                        >
                          {notification.message}
                        </p>
                      </div>
                    </div>

                    <Link
                      to={notification.route}
                      className={[
                        "inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold",
                        buttonClass,
                      ].join(" ")}
                    >
                      View
                      <ChevronRight size={16} />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
