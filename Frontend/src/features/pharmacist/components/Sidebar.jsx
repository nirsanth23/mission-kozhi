import React, { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
    LayoutDashboard,
    Boxes,
    Pill,
    Layers,
    FileText,
    User,
    ChevronDown,
    AlertTriangle,
} from "lucide-react";
import PharmacistButton from "./PharmacistButton.jsx";

import avatarImg from "../../../assets/doc.jpg";

export default function Sidebar() {
    const location = useLocation();

    const user = {
        name: "Nirukshith Premkumar",
        role: "Pharmacist",
        day: "03 Dec",
        year: "2025",
        avatar: avatarImg,
    };

    // Routes that belong to the Inventory dropdown
    const inventoryChildren = useMemo(
        () => [
            { label: "Medicines",         icon: Pill,          path: "/medicines"         },
            { label: "Medicine Groups",   icon: Layers,        path: "/medicine-groups"   },
            { label: "Expired Medicines", icon: AlertTriangle, path: "/expired-medicines" },
        ],
        []
    );

    // Auto-open dropdown when you are inside inventory pages
    const isInventoryRoute = useMemo(() => {
        const p = location.pathname;
        return (
            p === "/inventory" ||
            inventoryChildren.some((x) => p.startsWith(x.path))
        );
    }, [location.pathname, inventoryChildren]);

    const [inventoryOpen, setInventoryOpen] = useState(isInventoryRoute);

    useEffect(() => {
        // Keep it open if user navigates to a child route
        if (isInventoryRoute) setInventoryOpen(true);
    }, [isInventoryRoute]);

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
                <p className="text-sm font-semibold text-slate-400">Monday</p>
                <p className="text-2xl font-extrabold text-slate-900 leading-tight">
                    {user.day}
                </p>
                <p className="text-sm font-semibold text-slate-500">{user.year}</p>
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

                {/* Other items */}
                <NavItem label="Report Details" icon={FileText} to="/report-details" />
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