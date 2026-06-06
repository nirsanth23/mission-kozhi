import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, AlertOctagon, Bell, ChevronRight } from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import {
  buildPharmacistNotifications,
  isNotificationRead,
  LOW_STOCK_THRESHOLD,
  sortNotificationsByCriticalThenLatest,
} from "../utils/notificationUtils.js";
import usePharmacistPreferences from "../hooks/usePharmacistPreferences.js";
import useReadNotifications from "../hooks/useReadNotifications.js";

export default function Notifications() {
  const { medicines } = useMedicines();
  const { pendingPrescriptions } = usePrescription();
  const { preferences } = usePharmacistPreferences();

  // Build and sort once per dependency change so all alert cards stay derived from one consistent source.
  const notifications = useMemo(
    () =>
      sortNotificationsByCriticalThenLatest(
        buildPharmacistNotifications(medicines, {
          notifStockAlerts: preferences.notifStockAlerts,
          notifPrescriptionQueue: preferences.notifPrescriptionQueue,
          pendingCount: pendingPrescriptions.length,
        })
      ),
    [medicines, pendingPrescriptions.length, preferences]
  );

  const { readNotificationIds } = useReadNotifications(notifications, {
    // Treat this page as a review inbox so opening it clears unread badges automatically.
    autoMarkAll: true,
  });

  // Separate counts for stat card display.
  const lowStockCount = useMemo(
    () => notifications.filter((n) => n.type === "low-stock").length,
    [notifications]
  );

  // Separate counts for stat card display.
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

      {/* Pending Prescription StatCard */}
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-[#bfd1ff] bg-[#e6eeff] p-5 shadow-card">
          <p className="text-sm font-semibold text-[#061E8A]">Pending Prescriptions</p>
          <p className="mt-2 text-3xl font-extrabold text-[#0039aa]">{pendingPrescriptions.length}</p>
        </div>

        {/* Lowstock StatCard */}
        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-5 shadow-card">
          <p className="text-sm font-semibold text-orange-500">Low Stock (&lt;{LOW_STOCK_THRESHOLD})</p>
          <p className="mt-2 text-3xl font-extrabold text-orange-500">{lowStockCount}</p>
        </div>

        {/* Expired Stock StatCard */}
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
          {/* Reassure user when everything is operating normally. */}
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

                // Map alert urgency to visual styling so severity is immediately clear.
                const isExpired = notification.type === "expired-stock";
                const isLowStock = notification.type === "low-stock";

                const rowClass = isExpired
                  ? "border-red-200 bg-red-50"
                  : isLowStock
                  ? "border-orange-200 bg-orange-50"
                  : "border-[#bfd1ff] bg-[#e6eeff]";

                const iconClass = isExpired
                  ? "mt-0.5 shrink-0 text-red-600"
                  : isLowStock
                  ? "mt-0.5 shrink-0 text-orange-500"
                  : "mt-0.5 shrink-0 text-[#061E8A]";

                const titleClass = isExpired
                  ? "text-red-800"
                  : isLowStock
                  ? "text-orange-500"
                  : "text-[#0039aa]";

                const messageClass = isExpired
                  ? "text-red-700"
                  : isLowStock
                  ? "text-orange-500"
                  : "text-[#061E8A]";

                const buttonClass = isExpired
                  ? "bg-white text-red-700 hover:bg-red-100"
                  : isLowStock
                  ? "bg-white text-orange-500 hover:bg-orange-100"
                  : "bg-white text-[#061E8A] hover:bg-[#dbe7ff]";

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
                      {/* Use different icons for different severity levels. */}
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
