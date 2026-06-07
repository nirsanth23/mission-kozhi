import React, { useState, useMemo } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
    LayoutGrid,
    Box,
    ClipboardList,
    BarChart3,
    Settings,
    Truck,
    ChevronDown,
    FolderHeart,
    Calendar,
    AlertTriangle,
    Bell,
} from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import usePharmacistPreferences from "../hooks/usePharmacistPreferences.js";
import useReadNotifications from "../hooks/useReadNotifications.js";
import {
    buildPharmacistNotifications,
    sortNotificationsByCriticalThenLatest,
} from "../utils/notificationUtils.js";

export default function Sidebar() {
    const { pathname } = useLocation();

    // Fetch active notifications count for unread badge display
    const { medicines } = useMedicines();
    const { pendingPrescriptions } = usePrescription();
    const { preferences } = usePharmacistPreferences();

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

    const { readNotificationIds } = useReadNotifications(notifications);

    const unreadCount = useMemo(
        () => notifications.filter((n) => !readNotificationIds.includes(n.id)).length,
        [notifications, readNotificationIds]
    );

    const inventoryChildTabs = [
        { label: "Medicine Groups", to: "/medicine-groups", icon: FolderHeart },
        { label: "Expired Medicines", to: "/expired-medicines", icon: Calendar },
        { label: "Low Stock Medicines", to: "/low-stocks", icon: AlertTriangle },
    ];

    const isInventorySectionActive = ["/inventory", ...inventoryChildTabs.map((tab) => tab.to)]
        .some((path) => pathname === path || pathname.startsWith(`${path}/`));

    const [isInventoryOpen, setIsInventoryOpen] = useState(isInventorySectionActive);
    const [prevPathname, setPrevPathname] = useState(pathname);

    if (pathname !== prevPathname) {
        setPrevPathname(pathname);
        if (isInventorySectionActive) {
            setIsInventoryOpen(true);
        }
    }

    return (
        <aside className="fixed left-0 top-20 h-[calc(100vh-80px)] w-[240px] bg-[#0F2E6B] text-white shadow-xl flex flex-col justify-between z-40 font-['Poppins',sans-serif]">
            <div className="flex flex-col">
                {/* Brand Spacer Area aligned cleanly beneath full-width Topbar wrapper */}
                <div className="px-10 mb-4 pt-6 text-left">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-white/40">Main Menu</span>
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

                        <li className="pl-4 flex flex-col">
                            <SidebarItem
                                label="Inventory"
                                icon={Box}
                                to="/inventory"
                                forceActive={isInventorySectionActive}
                                end
                                onClick={() => {
                                    // If clicking the main tab, toggle sub-menu smoothly
                                    setIsInventoryOpen(!isInventoryOpen);
                                }}
                                rightAdornment={
                                    <ChevronDown
                                        size={14}
                                        className={`opacity-80 transition-transform duration-300 ease-in-out ${
                                            isInventoryOpen ? "rotate-180" : "rotate-0"
                                        }`}
                                    />
                                }
                            />

                            {/* SMOOTH ANIMATED COLLAPSIBLE WRAPPER CONTAINER */}
                            <div
                                className="overflow-hidden transition-all duration-300 ease-in-out pl-4 mr-4"
                                style={{
                                    maxHeight: isInventoryOpen ? `${inventoryChildTabs.length * 40 + 16}px` : "0px",
                                    opacity: isInventoryOpen ? 1 : 0
                                }}
                            >
                                <div className="ml-5 my-1 border-l-2 border-white/10 pl-4 space-y-1 py-1">
                                    {inventoryChildTabs.map((tab) => (
                                        <InventoryChildItem key={tab.to} label={tab.label} to={tab.to} icon={tab.icon} />
                                    ))}
                                </div>
                            </div>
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
                                label="Suppliers"
                                icon={Truck}
                                to="/inventory/suppliers"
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

                        <li className="pl-4">
                            <SidebarItem
                                label="Configuration"
                                icon={Settings}
                                to="/settings"
                            />
                        </li>
                    </ul>
                </nav>
            </div>

            {/* SIDEBAR FOOTER USER PROFILE FOOTPRINT */}
            <div className="mt-auto px-4 relative pb-6">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-black/20 border border-white/5 shadow-md">
                    <div className="flex items-center gap-3 min-w-0">
                        {/* Avatar with emerald ring */}
                        <div className="h-10 w-10 rounded-full p-[2px] bg-emerald-400 flex-shrink-0 flex items-center justify-center overflow-hidden">
                            <div className="h-full w-full rounded-full overflow-hidden bg-slate-100 flex items-center justify-center text-slate-400">
                                <div className="bg-gradient-to-tr from-orange-400 to-amber-300 w-full h-full flex items-center justify-center text-xs font-black text-white rounded-full">
                                    AP
                                </div>
                            </div>
                        </div>
                        {/* Text details */}
                        <div className="flex flex-col min-w-0 leading-tight text-left">
                            <span className="text-sm font-bold text-white tracking-tight truncate">
                                Anjali Perera
                            </span>
                            <span className="text-[10px] font-semibold text-white/50 uppercase tracking-widest mt-0.5 truncate">
                                Pharmacist
                            </span>
                        </div>
                    </div>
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
                        ? "bg-white text-[#0F2E6B] rounded-l-[12px] font-extrabold shadow-lg"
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

function InventoryChildItem({ label, to, icon: Icon }) {
    return (
        <NavLink
            to={to}
            className={({ isActive }) =>
                [
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-bold tracking-wide transition-all duration-300 text-left cursor-pointer",
                    isActive
                        ? "bg-white/10 text-white shadow-sm font-extrabold"
                        : "text-white/60 hover:bg-white/5 hover:text-white",
                ].join(" ")
            }
        >
            {Icon && <Icon size={13} className="shrink-0 opacity-80" />}
            <span>{label}</span>
        </NavLink>
    );
}