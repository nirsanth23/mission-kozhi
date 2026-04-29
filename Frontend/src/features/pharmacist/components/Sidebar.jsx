import React, { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
    LayoutDashboard,
    Bell,
    Boxes,
    Pill,
    Layers,
    FileText,
    User,
    ChevronDown,
    AlertTriangle,
} from "lucide-react";
import PharmacistButton from "./PharmacistButton.jsx";
import { getPharmacistProfileSettings } from "../api/pharmacistSettingsApi";

import avatarImg from "../../../assets/doc.jpg";

const PROFILE_SYNC_EVENT = "hms_pharmacist_profile_sync";

function resolveSessionFullName() {
    try {
        const sessionRaw = localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");
        if (sessionRaw) {
            const session = JSON.parse(sessionRaw);
            if (session?.fullName?.trim()) {
                return session.fullName.trim();
            }
        }
    } catch (error) {
        console.warn("Failed to resolve pharmacist session", error);
    }

    return "Pharmacist User";
}

export default function Sidebar() {
    const location = useLocation();
    const [now, setNow] = useState(() => new Date());
    const [profile, setProfile] = useState({
        fullName: resolveSessionFullName(),
        avatar: null,
    });

    useEffect(() => {
        let mounted = true;

        const loadProfile = async () => {
            try {
                const data = await getPharmacistProfileSettings();
                if (!mounted || !data) return;
                setProfile({
                    fullName: data.fullName?.trim() || resolveSessionFullName(),
                    avatar: data.profilePicture || null,
                });
            } catch (error) {
                console.warn("Failed to fetch pharmacist profile details", error);
            }
        };

        loadProfile();
        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        const sessionName = resolveSessionFullName();
        setProfile((prev) => ({
            ...prev,
            fullName: prev.fullName || sessionName,
        }));
    }, [location.pathname]);

    useEffect(() => {
        const syncProfile = async () => {
            try {
                const data = await getPharmacistProfileSettings();
                if (!data) return;
                setProfile({
                    fullName: data.fullName?.trim() || resolveSessionFullName(),
                    avatar: data.profilePicture || null,
                });
            } catch (error) {
                console.warn("Failed to sync pharmacist profile details", error);
            }
        };

        window.addEventListener(PROFILE_SYNC_EVENT, syncProfile);
        return () => window.removeEventListener(PROFILE_SYNC_EVENT, syncProfile);
    }, []);

    const user = {
        name: profile.fullName || "Pharmacist User",
        role: "Pharmacist",
        avatar: profile.avatar || avatarImg,
    };


    const inventoryChildren = useMemo(
        () => [
            { label: "Medicines",         icon: Pill,          path: "/medicines"         },
            { label: "Medicine Groups",   icon: Layers,        path: "/medicine-groups"   },
            { label: "Low Stocks",        icon: AlertTriangle, path: "/low-stocks"       },
            { label: "Expired Medicines", icon: AlertTriangle, path: "/expired-medicines" },
        ],
        []
    );

    const reportChildren = useMemo(
        () => [
            { label: "Transactions", icon: FileText, path: "/pharmacist/transactions" },
        ],
        []
    );

    // Automatically open the Inventory menu if the user refreshes the page while on an inventory route.
    const isInventoryRoute = useMemo(() => {
        const p = location.pathname;
        return (
            p === "/inventory" ||
            inventoryChildren.some((x) => p.startsWith(x.path))
        );
    }, [location.pathname, inventoryChildren]);

    const isReportRoute = useMemo(() => {
        const p = location.pathname;
        return (
            p === "/report-details" ||
            p.startsWith("/report-details/") ||
            p === "/pharmacist/transactions" ||
            p.startsWith("/pharmacist/transactions/") ||
            p === "/transactions" ||
            p.startsWith("/transactions/")
        );
    }, [location.pathname]);

    const [inventoryOpen, setInventoryOpen] = useState(isInventoryRoute);
    const [reportOpen, setReportOpen] = useState(isReportRoute);

    useEffect(() => {

        if (isInventoryRoute) setInventoryOpen(true);
    }, [isInventoryRoute]);

    useEffect(() => {
        if (isReportRoute) setReportOpen(true);
    }, [isReportRoute]);

    useEffect(() => {
        const timerId = window.setInterval(() => {
            setNow(new Date());
        }, 1000);

        return () => window.clearInterval(timerId);
    }, []);

    const weekday = now.toLocaleDateString("en-GB", { weekday: "long" });
    const dayMonth = now.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
    });
    const year = now.getFullYear();

    return (
        <aside className="fixed left-0 top-16 h-[calc(100vh-64px)] w-[280px] bg-white shadow-card flex flex-col">
            {/* SETTINGS SECTION */}
            <div className="px-6 pt-8 pb-6 text-center">
                <img
                    src={user.avatar}
                    alt="avatar"
                    className="w-32 h-32 mx-auto rounded-full object-cover shadow-sm"
                />
                <h2 className="mt-4 font-bold text-lg text-slate-900 leading-tight">
                    {user.name}
                </h2>
                <p className="text-sm text-slate-500">{user.role}</p>
            </div>

            {/* Divider 1 */}
            <div className="mx-6 h-px bg-slate-200" />

            {/* DATE SECTION */}
            <div className="px-6 py-6 text-center">
                <p className="text-sm font-semibold text-slate-400">{weekday}</p>
                <p className="text-2xl font-extrabold text-slate-900 leading-tight">
                    {dayMonth}
                </p>
                <p className="text-sm font-semibold text-slate-500">{year}</p>
            </div>

            {/* Divider 2 */}
            <div className="mx-6 h-px bg-slate-200" />

            {/* MENU */}
            <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
                {/* Dashboard */}
                <NavItem label="Dashboard" icon={LayoutDashboard} to="/pharmacist" />
                <NavItem label="Prescription" icon={FileText} to="/prescriptions" />

                {/* Inventory parent */}
                <div className="space-y-1">
                    <div
                        className={[
                            "flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition",
                            isInventoryRoute
                                ? "bg-[#E8F6FD] text-[#53B4E4]"
                                : "text-slate-600 hover:bg-slate-50",
                        ].join(" ")}
                    >
                        {/* LEFT SIDE = NAVIGATION */}
                        <NavLink
                            to="/inventory"
                            className="flex items-center gap-3 flex-1"
                        >
                            <Boxes size={20} />
                            Inventory
                        </NavLink>

                        {/* RIGHT SIDE = TOGGLE ONLY */}
                        <PharmacistButton
                            onClick={(e) => {
                                e.stopPropagation();
                                setInventoryOpen((v) => !v);
                            }}
                            variant="transparent"
                            size="iconSm"
                            className="ml-2"
                        >
                            <ChevronDown
                                size={18}
                                className={[
                                    "transition-transform duration-200",
                                    inventoryOpen ? "rotate-180" : "rotate-0",
                                    isInventoryRoute ? "text-[#53B4E4]" : "text-slate-400",
                                ].join(" ")}
                            />
                        </PharmacistButton>
                    </div>

                    {/* Dropdown (animated) — max-h increased to fit 3 items */}
                    <div
                        className={[
                            "overflow-hidden transition-all duration-300",
                            inventoryOpen ? "max-h-60 opacity-100" : "max-h-0 opacity-0",
                        ].join(" ")}
                    >
                        <div className="mt-1 space-y-1">
                            {inventoryChildren.map((item) => (
                                <NavItem
                                    key={item.path}
                                    label={item.label}
                                    icon={item.icon}
                                    to={item.path}
                                    indent
                                />
                            ))}
                        </div>
                    </div>
                </div>

                {/* Reports parent */}
                <div className="space-y-1">
                    <div
                        className={[
                            "flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition",
                            isReportRoute
                                ? "bg-[#E8F6FD] text-[#53B4E4]"
                                : "text-slate-600 hover:bg-slate-50",
                        ].join(" ")}
                    >
                        <NavLink
                            to="/report-details"
                            className="flex items-center gap-3 flex-1"
                        >
                            <FileText size={20} />
                            Report Details
                        </NavLink>

                        <PharmacistButton
                            onClick={(e) => {
                                e.stopPropagation();
                                setReportOpen((v) => !v);
                            }}
                            variant="transparent"
                            size="iconSm"
                            className="ml-2"
                        >
                            <ChevronDown
                                size={18}
                                className={[
                                    "transition-transform duration-200",
                                    reportOpen ? "rotate-180" : "rotate-0",
                                    isReportRoute ? "text-[#53B4E4]" : "text-slate-400",
                                ].join(" ")}
                            />
                        </PharmacistButton>
                    </div>

                    <div
                        className={[
                            "overflow-hidden transition-all duration-300",
                            reportOpen ? "max-h-40 opacity-100" : "max-h-0 opacity-0",
                        ].join(" ")}
                    >
                        <div className="mt-1 space-y-1">
                            {reportChildren.map((item) => (
                                <NavItem
                                    key={item.path}
                                    label={item.label}
                                    icon={item.icon}
                                    to={item.path}
                                    indent
                                />
                            ))}
                        </div>
                    </div>
                </div>

                <NavItem label="Notifications" icon={Bell} to="/pharmacist/notifications" />
                <NavItem label="Settings" icon={User} to="/settings" />
            </nav>
        </aside>
    );
}

function NavItem({ label, icon: Icon, to, indent = false }) {
    return (
        <NavLink
            to={to}
            className={({ isActive }) =>
                [
                    "flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition",
                    indent ? "ml-6" : "",
                    isActive
                        ? "bg-[#E8F6FD] text-[#53B4E4]"
                        : "text-slate-600 hover:bg-slate-50",
                ].join(" ")
            }
        >
      <span className="flex items-center gap-3">
        <Icon size={20} />
          {label}
      </span>
        </NavLink>
    );
}