import React, { useMemo, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, AlertOctagon, Bell, ChevronRight, CheckCircle } from "lucide-react";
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

function StatCard({ title, value, trend, isAlert, alertType, isBlueBorder, textColor, onClick }) {
  const borderClass = isBlueBorder
    ? "border-[#061E8A]"
    : isAlert
      ? alertType === "low-stock"
        ? "border-orange-500"
        : "border-red-500"
      : "border-slate-200";

  const colorStyle = textColor || (isAlert ? (alertType === "low-stock" ? "#EA580C" : "#DC2626") : "#061E8A");

  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={`bg-white p-6 rounded-2xl shadow-sm border-l-4 transition-all w-full text-left outline-none ${borderClass} ${onClick ? 'cursor-pointer hover:shadow-md' : ''}`}
    >
      <p className="text-[10px] font-extrabold text-slate-700 mb-2 text-left uppercase tracking-wider">{title}</p>
      <p className="text-3xl font-extrabold text-left" style={{ color: colorStyle }}>
        {value}
      </p>
      <p className="text-[11px] mt-2 font-bold text-left text-slate-900">
        {trend}
      </p>
    </button>
  );
}

export default function Notifications() {
  const navigate = useNavigate();
  const { medicines, fetchMedicines } = useMedicines();
  const { pendingPrescriptions } = usePrescription();
  const { preferences } = usePharmacistPreferences();
  const [syncVersion, setSyncVersion] = useState(0);

  useEffect(() => {
    const handleSync = () => {
      setSyncVersion((v) => v + 1);
      fetchMedicines?.();
    };
    window.addEventListener("storage", handleSync);
    window.addEventListener("hms_notification_added", handleSync);
    window.addEventListener("pharmacist-notifications-sync", handleSync);
    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("hms_notification_added", handleSync);
      window.removeEventListener("pharmacist-notifications-sync", handleSync);
    };
  }, [fetchMedicines]);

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
    [medicines, pendingPrescriptions.length, preferences, syncVersion]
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
    <div className="bg-[#F2F4F7] min-h-screen p-8">
      {/* HEADER SECTION */}
      <div className="flex justify-between items-start mb-8 text-left">
        <div>
          <h1 className="text-3xl font-extrabold text-[#061E8A]">Notifications</h1>
          <p className="text-slate-500 mt-1 font-medium text-sm">
            Alerts are generated automatically from inventory health checks and prescription updates.
          </p>
        </div>
      </div>

      {/* TOP STAT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCard
          title="Pending Prescriptions"
          value={pendingPrescriptions.length}
          trend="Awaiting pharmacist dispense"
          onClick={() => navigate("/prescriptions")}
        />
        <StatCard
          title={`Low Stock (< ${LOW_STOCK_THRESHOLD})`}
          value={lowStockCount}
          trend="Stock items requiring replenishment"
          isAlert={lowStockCount > 0}
          alertType="low-stock"
          textColor={lowStockCount > 0 ? "#EA580C" : "#061E8A"}
          onClick={() => navigate("/inventory?tab=low-stock")}
        />
        <StatCard
          title="Expired Stock"
          value={expiredCount}
          trend="Expired batches requiring immediate disposal"
          isAlert={expiredCount > 0}
          alertType="expired-stock"
          textColor={expiredCount > 0 ? "#DC2626" : "#061E8A"}
          onClick={() => navigate("/inventory?tab=expired")}
        />
      </div>

      {/* SYSTEM ALERTS WINDOW */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 text-left">
        <div className="border-b border-slate-100 pb-4 mb-4 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-[#061E8A] uppercase tracking-wider">System Alerts</h2>
          {notifications.length > 0 && (
            <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md uppercase">
              {notifications.length} Active
            </span>
          )}
        </div>

        <div>
          {/* Reassure user when everything is operating normally. */}
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center mb-4 text-slate-400 border border-slate-100">
                <Bell size={24} />
              </div>
              <p className="text-sm font-bold text-slate-900">No alerts right now</p>
              <p className="text-xs text-slate-800 mt-1">All monitored systems and inventory levels look healthy.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {notifications.map((notification, idx) => {
                const isRead = isNotificationRead(
                  notification.id,
                  readNotificationIds
                );

                // Map alert urgency to visual styling so severity is immediately clear.
                const isExpired = notification.type === "expired-stock";
                const isLowStock = notification.type === "low-stock";
                const isApproved = notification.type === "approved-stock" || notification.type === "approved-supplier" || notification.type === "supplier-approved";
                const isRejected = notification.type === "rejected-stock" || notification.type === "rejected-supplier" || notification.type === "supplier-rejected";
                const isMissingExpiry = notification.type === "missing-expiry";

                const rowClass = isExpired || isRejected
                  ? "border-red-200 bg-red-50/50"
                  : isLowStock || isMissingExpiry
                    ? "border-amber-200 bg-amber-50/50"
                    : isApproved
                      ? "border-emerald-200 bg-emerald-50/50"
                      : "border-blue-200 bg-blue-50/50";

                const iconClass = isExpired || isRejected
                  ? "mt-0.5 shrink-0 text-red-700"
                  : isLowStock || isMissingExpiry
                    ? "mt-0.5 shrink-0 text-amber-600"
                    : isApproved
                      ? "mt-0.5 shrink-0 text-emerald-600"
                      : "mt-0.5 shrink-0 text-blue-700";

                const titleClass = isExpired || isRejected
                  ? "text-red-950 font-black"
                  : isLowStock || isMissingExpiry
                    ? "text-amber-950 font-black"
                    : isApproved
                      ? "text-emerald-950 font-black"
                      : "text-blue-950 font-black";

                const messageClass = isExpired || isRejected
                  ? "text-red-900 font-semibold"
                  : isLowStock || isMissingExpiry
                    ? "text-amber-900 font-semibold"
                    : isApproved
                      ? "text-emerald-900 font-semibold"
                      : "text-blue-900 font-semibold";

                return (
                  <div
                    key={`${notification.id}-${idx}`}
                    className={[
                      "flex items-center justify-between gap-4 rounded-xl border p-4 transition-all duration-200 hover:shadow-sm hover:translate-x-0.5",
                      isRead ? "opacity-75 bg-slate-50/30 border-slate-100" : rowClass,
                    ].join(" ")}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      {/* Use different icons for different severity levels. */}
                      {isApproved ? (
                        <CheckCircle size={18} className={iconClass} />
                      ) : isExpired || isRejected ? (
                        <AlertOctagon size={18} className={iconClass} />
                      ) : (
                        <AlertTriangle size={18} className={iconClass} />
                      )}

                      <div className="min-w-0">
                        <p
                          className={[
                            "text-sm font-bold",
                            isRead ? "text-slate-900 font-extrabold" : titleClass,
                          ].join(" ")}
                        >
                          {notification.title}
                        </p>
                        <p
                          className={[
                            "mt-1 text-xs",
                            isRead ? "text-slate-1000 font-medium" : messageClass,
                          ].join(" ")}
                        >
                          {notification.message}
                        </p>
                      </div>
                    </div>

                    <Link
                      to={notification.route || "/inventory"}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition-all border ${isRead
                        ? "bg-white text-slate-800 border-slate-300 hover:bg-slate-50 hover:text-slate-950"
                        : isExpired || isRejected
                          ? "bg-white text-red-800 border-red-300 hover:bg-red-50 hover:text-red-950"
                          : isLowStock || isMissingExpiry
                            ? "bg-white text-orange-800 border-orange-300 hover:bg-orange-50 hover:text-orange-950"
                            : isApproved
                              ? "bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-50 hover:text-emerald-950"
                              : "bg-white text-blue-800 border-blue-300 hover:bg-blue-50 hover:text-blue-950"
                        }`}
                    >
                      View Detail
                      <ChevronRight size={14} />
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
