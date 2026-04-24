import React, { useEffect, useMemo, useRef, useState } from "react";
import { Bell, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import PharmacistButton from "./PharmacistButton.jsx";
import { logout } from "../../auth/services/authService";
import { useMedicines } from "../context/MedicineContext.jsx";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import {
  buildPharmacistNotifications,
  parseReadNotificationIds,
  stringifyReadNotificationIds,
  isNotificationRead,
  keepOnlyValidReadNotifications,
  markNotificationAsRead,
  PHARMACIST_PREFERENCES_SYNC_EVENT,
  PHARMACIST_NOTIFICATIONS_SYNC_EVENT,
} from "../utils/notificationUtils.js";
import {
  getPharmacistProfileSettings,
  getPharmacistReadNotificationIds,
  updatePharmacistReadNotificationIds,
} from "../api/pharmacistSettingsApi";

const DEFAULT_PREFERENCES = {
  notifStockAlerts: true,
  notifPrescriptionQueue: true,
  notifSound: false,
};

export default function Topbar() {
  const navigate = useNavigate();
  const { medicines } = useMedicines();
  const { pendingPrescriptions } = usePrescription();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [readNotificationIds, setReadNotificationIds] = useState([]);
  const previousUnreadCountRef = useRef(0);
  const notificationsRef = useRef(null);
  const notifications = useMemo(
    () =>
      buildPharmacistNotifications(medicines, {
        notifStockAlerts: preferences.notifStockAlerts,
        notifPrescriptionQueue: preferences.notifPrescriptionQueue,
        pendingCount: pendingPrescriptions.length,
      }),
    [medicines, pendingPrescriptions.length, preferences]
  );

  const unreadCount = useMemo(
    () =>
      notifications.filter(
        (notification) => !isNotificationRead(notification.id, readNotificationIds)
      ).length,
    [notifications, readNotificationIds]
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target)
      ) {
        setIsNotificationsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const syncReadNotifications = () => {
      getPharmacistReadNotificationIds()
        .then((rawIds) => {
          setReadNotificationIds(parseReadNotificationIds(rawIds));
        })
        .catch((error) => {
          console.warn("Failed to sync pharmacist read notifications", error);
        });
    };

    window.addEventListener(PHARMACIST_NOTIFICATIONS_SYNC_EVENT, syncReadNotifications);
    return () =>
      window.removeEventListener(
        PHARMACIST_NOTIFICATIONS_SYNC_EVENT,
        syncReadNotifications
      );
  }, []);

  useEffect(() => {
    const cleaned = keepOnlyValidReadNotifications(notifications, readNotificationIds);
    if (stringifyReadNotificationIds(cleaned) === stringifyReadNotificationIds(readNotificationIds)) {
      return;
    }

    setReadNotificationIds(cleaned);
    updatePharmacistReadNotificationIds(stringifyReadNotificationIds(cleaned))
      .then(() => {
        window.dispatchEvent(new Event(PHARMACIST_NOTIFICATIONS_SYNC_EVENT));
      })
      .catch((error) => {
        console.warn("Failed to persist cleaned read notifications", error);
      });
  }, [notifications, readNotificationIds]);

  useEffect(() => {
    let mounted = true;

    const loadPreferences = async () => {
      try {
        const data = await getPharmacistProfileSettings();
        if (!mounted || !data) return;
        setPreferences({
          notifStockAlerts: data.notifStockAlerts ?? true,
          notifPrescriptionQueue: data.notifPrescriptionQueue ?? true,
          notifSound: data.notifSound ?? false,
        });
      } catch (error) {
        console.warn("Failed to fetch pharmacist notification preferences", error);
      }
    };

    loadPreferences();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const syncPreferences = () => {
      getPharmacistProfileSettings()
        .then((data) => {
          if (!data) return;
          setPreferences({
            notifStockAlerts: data.notifStockAlerts ?? true,
            notifPrescriptionQueue: data.notifPrescriptionQueue ?? true,
            notifSound: data.notifSound ?? false,
          });
        })
        .catch((error) => {
          console.warn("Failed to sync pharmacist notification preferences", error);
        });
    };

    window.addEventListener(PHARMACIST_PREFERENCES_SYNC_EVENT, syncPreferences);
    return () =>
      window.removeEventListener(PHARMACIST_PREFERENCES_SYNC_EVENT, syncPreferences);
  }, []);

  useEffect(() => {
    if (!preferences.notifSound) {
      previousUnreadCountRef.current = unreadCount;
      return;
    }

    if (unreadCount > previousUnreadCountRef.current) {
      try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.02, audioContext.currentTime);

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.08);
      } catch (error) {
        console.warn("Unable to play pharmacist notification sound", error);
      }
    }

    previousUnreadCountRef.current = unreadCount;
  }, [unreadCount, preferences.notifSound]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white">
      <div className="flex h-16 items-center justify-between px-10">
        {/* Left: dots + title */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[#53B4E4]" />
            <span className="h-3 w-3 rounded-full bg-[#BFE9FB]" />
            <span className="h-3 w-3 rounded-full bg-[#E5E7EB]" />
          </div>

          <p className="text-lg font-semibold text-slate-900">
            Pharmacist <span className="font-bold">Portal</span>
          </p>
        </div>

        {/* Right: bell + logout */}
        <div className="flex items-center gap-8">
          <div className="relative" ref={notificationsRef}>
            <PharmacistButton
              variant="subtle"
              size="iconMd"
              className="relative"
              onClick={() => setIsNotificationsOpen((open) => !open)}
              aria-label="Open notifications"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#53B4E4] shadow-[0_0_0_2px_white]" />
              )}
            </PharmacistButton>

            {isNotificationsOpen && (
              <div className="absolute right-0 mt-2 w-[360px] rounded-2xl border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <p className="text-sm font-bold text-slate-900">Notifications</p>
                  <span className="rounded-full bg-[#E8F5FC] px-2 py-0.5 text-xs font-bold text-[#2F89B8]">
                    {unreadCount} unread
                  </span>
                </div>

                <div className="max-h-80 overflow-y-auto py-1">
                  {notifications.map((notification) => (
                    <button
                      key={notification.id}
                      type="button"
                      className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50"
                      onClick={() => {
                        const nextReadNotificationIds = markNotificationAsRead(
                          notification.id,
                          readNotificationIds
                        );
                        setReadNotificationIds(nextReadNotificationIds);
                        updatePharmacistReadNotificationIds(
                          stringifyReadNotificationIds(nextReadNotificationIds)
                        )
                          .then(() => {
                            window.dispatchEvent(new Event(PHARMACIST_NOTIFICATIONS_SYNC_EVENT));
                          })
                          .catch((error) => {
                            console.warn("Failed to persist read notification", error);
                          });
                        navigate(notification.route);
                        setIsNotificationsOpen(false);
                      }}
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          isNotificationRead(notification.id, readNotificationIds)
                            ? "bg-slate-300"
                            : notification.severity === "critical"
                            ? "bg-red-500"
                            : "bg-yellow-500"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">
                          {notification.title}
                        </p>
                        <p className="line-clamp-2 text-xs text-slate-600">
                          {notification.message}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="border-t border-slate-100 px-4 py-3">
                  <PharmacistButton
                    variant="outline"
                    size="sm"
                    className="w-full justify-center"
                    onClick={() => {
                      navigate("/pharmacist/notifications");
                      setIsNotificationsOpen(false);
                    }}
                  >
                    View All Notifications
                  </PharmacistButton>
                </div>
              </div>
            )}
          </div>

          <PharmacistButton
            variant="subtle"
            size="sm"
            className="px-0 py-0"
            onClick={handleLogout}
          >
            <LogOut size={18} />


            <span className="text-sm font-semibold">Logout</span>
          </PharmacistButton>
        </div>
      </div>

      {/* bottom divider like figma */}
      <div className="h-px bg-slate-200" />
    </header>
  );
}
