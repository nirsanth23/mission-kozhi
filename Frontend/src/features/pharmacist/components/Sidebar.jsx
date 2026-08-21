import React, { useMemo, useState, useRef, useEffect } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
    LayoutGrid,
    Box,
    ClipboardList,
    BarChart3,
    Settings,
    Truck,
    Bell,
    HelpCircle,
    LogOut,
    ChevronDown,
} from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import usePharmacistPreferences from "../hooks/usePharmacistPreferences.js";
import useReadNotifications from "../hooks/useReadNotifications.js";
import usePharmacistProfile from "../hooks/usePharmacistProfile.js";
import { logout } from "../../auth/services/authService.js";
import {
    buildPharmacistNotifications,
    sortNotificationsByCriticalThenLatest,
} from "../utils/notificationUtils.js";

export default function Sidebar() {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    const { profile } = usePharmacistProfile();

    // Fetch active notifications count for unread badge display
    const { medicines } = useMedicines();
    const { pendingPrescriptions } = usePrescription();
    const { preferences } = usePharmacistPreferences();
    const [syncVersion, setSyncVersion] = useState(0);

    useEffect(() => {
        const handleSync = () => {
            setSyncVersion((v) => v + 1);
        };
        window.addEventListener("storage", handleSync);
        window.addEventListener("hms_notification_added", handleSync);
        window.addEventListener("pharmacist-notifications-sync", handleSync);
        return () => {
            window.removeEventListener("storage", handleSync);
            window.removeEventListener("hms_notification_added", handleSync);
            window.removeEventListener("pharmacist-notifications-sync", handleSync);
        };
    }, []);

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

    const { readNotificationIds } = useReadNotifications(notifications);

    const unreadCount = useMemo(
        () => notifications.filter((n) => !readNotificationIds.includes(n.id)).length,
        [notifications, readNotificationIds]
    );

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
        };
        if (isDropdownOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isDropdownOpen]);

    const handleLogout = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    return (
        <aside className="fixed left-0 top-20 h-[calc(100vh-80px)] w-[240px] bg-[#061E8A] text-white shadow-xl flex flex-col justify-between z-40 font-['Poppins',sans-serif]">
            <div className="flex flex-col">
                {/* Brand Spacer Area aligned cleanly beneath full-width Topbar wrapper */}
                <div className="px-10 mb-4 pt-6 text-left">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-white/80">Main Menu</span>
                </div>

                <nav className="flex flex-col gap-1 pr-0">
                    <ul className="space-y-0.5">
                        <li className="pl-4">
                            <SidebarItem
                                label="Dashboard"
                                icon={LayoutGrid}
                                to="/pharmacist"
                            />
                        </li>

                        <li className="pl-4">
                            <SidebarItem
                                label="Inventory"
                                icon={Box}
                                to="/inventory"
                            />
                        </li>

                        <li className="pl-4">
                            <SidebarItem
                                label="Prescription"
                                icon={ClipboardList}
                                to="/prescriptions"
                            />
                        </li>

                        <li className="pl-4">
                            <SidebarItem
                                label="Reports"
                                icon={BarChart3}
                                to="/report-details"
                            />
                        </li>

                        <li className="pl-4">
                            <SidebarItem
                                label="Notifications"
                                icon={Bell}
                                to="/notifications"
                                rightAdornment={
                                    unreadCount > 0 ? (
                                        <span className="bg-red-500 text-white text-[10px] font-black rounded-full px-1.5 py-0.5 min-w-[18px] text-center ml-2 border border-white/10 animate-pulse">
                                            {unreadCount}
                                        </span>
                                    ) : null
                                }
                            />
                        </li>
                    </ul>
                </nav>
            </div>

            {/* SIDEBAR FOOTER USER PROFILE FOOTPRINT */}
            <div className="mt-auto px-4 relative pb-6" ref={dropdownRef}>
                {/* Dropdown Menu */}
                {isDropdownOpen && (
                    <div className="absolute bottom-20 left-4 right-4 bg-[#04135e] border border-white/10 rounded-2xl p-2 shadow-2xl z-50 mb-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
                        <button
                            onClick={() => {
                                setIsDropdownOpen(false);
                                navigate("/settings");
                            }}
                            className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-white/80 hover:text-white hover:bg-white/5 rounded-xl transition-all cursor-pointer font-medium"
                        >
                            <Settings size={18} />
                            <span>Settings</span>
                        </button>
                        <div className="h-[1px] bg-white/10 my-1.5 mx-2" />
                        <button
                            onClick={() => {
                                setIsDropdownOpen(false);
                                handleLogout();
                            }}
                            className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer font-medium"
                        >
                            <LogOut size={18} />
                            <span>Logout</span>
                        </button>
                    </div>
                )}

                {/* Profile Card */}
                <div
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all duration-300 select-none group border
                        ${isDropdownOpen
                            ? "bg-black/35 border-white/10 shadow-inner"
                            : "bg-black/20 hover:bg-black/30 border-white/5 shadow-md"
                        }`}
                >
                    <div className="flex items-center gap-3 min-w-0">
                        {/* Avatar with emerald ring */}
                        <div className="h-10 w-10 rounded-full p-[2px] bg-emerald-400 flex-shrink-0 flex items-center justify-center overflow-hidden">
                            <img
                                src={profile.profilePicture || profile.avatar || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop"}
                                alt="Profile"
                                className="h-full w-full object-cover rounded-full"
                            />
                        </div>
                        {/* Text details */}
                        <div className="flex flex-col min-w-0 leading-tight text-left">
                            <span className="text-sm font-bold text-white tracking-tight truncate">
                                {profile.fullName || "Anjali Perera"}
                            </span>
                            <span className="text-[10px] font-semibold text-white/80 uppercase tracking-widest mt-0.5 truncate">
                                Pharmacist
                            </span>
                        </div>
                    </div>
                    {/* Chevron */}
                    <ChevronDown
                        size={18}
                        className={`text-white/80 group-hover:text-white transition-transform duration-300 flex-shrink-0 ml-2
                            ${isDropdownOpen ? "rotate-180" : ""}`}
                    />
                </div>
            </div>
        </aside>
    );
}

function SidebarItem({ label, icon: Icon, to, forceActive = false, rightAdornment = null, end = false, onClick }) {
    if (!Icon) return null;
    return (
        <NavLink
            to={to}
            end={end}
            onClick={onClick}
            className={({ isActive }) =>
                [
                    "flex items-center gap-3 py-2.5 px-6 transition-all duration-300 select-none text-left w-full cursor-pointer font-bold",
                    (isActive || forceActive)
                        ? "bg-white text-[#061E8A] rounded-l-[12px] font-extrabold shadow-lg"
                        : "text-white/80 hover:text-white hover:bg-white/10 rounded-l-[12px]"
                ].join(" ")
            }
        >
            {({ isActive }) => {
                const active = isActive || forceActive;
                return (
                    <>
                        <Icon size={18} strokeWidth={active ? 2.5 : 2} className="shrink-0" />
                        <span className="text-[14px] flex-1">
                            {label}
                        </span>
                        {rightAdornment}
                    </>
                );
            }}
        </NavLink>
    );
}
