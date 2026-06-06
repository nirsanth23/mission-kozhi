import React, { useState } from "react";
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
} from "lucide-react";

export default function Sidebar() {
    const { pathname } = useLocation();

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
        <aside className="fixed left-0 top-0 h-screen w-[240px] bg-[#0F2E6B] text-white shadow-xl flex flex-col justify-between z-50">
            <div>
                {/* Brand Spacer Area aligned cleanly beneath full-width Topbar wrapper */}
                <div className="h-20 flex items-center px-6 border-b border-white/5 bg-[#0A224F]">
                    <span className="text-[10px] font-black tracking-widest text-white/40 uppercase">Main Menu</span>
                </div>

                <nav className="flex flex-col gap-1 pt-4 pr-0">
                    <SidebarItem
                        label="Dashboard"
                        icon={LayoutGrid}
                        to="/pharmacist"
                    />

                    <div className="flex flex-col">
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
                    </div>

                    <SidebarItem
                        label="Prescription"
                        icon={ClipboardList}
                        to="/prescriptions"
                    />
                    <SidebarItem
                        label="Reports"
                        icon={BarChart3}
                        to="/report-details"
                    />
                    <SidebarItem
                        label="Suppliers"
                        icon={Truck}
                        to="/inventory/suppliers"
                    />
                    <SidebarItem
                        label="Configuration"
                        icon={Settings}
                        to="/settings"
                    />
                </nav>
            </div>

            {/* SIDEBAR FOOTER USER PROFILE FOOTPRINT */}
            <div className="p-4 bg-[#0A224F] border-t border-white/5 flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-slate-200 border border-white/20 overflow-hidden flex items-center justify-center shrink-0">
                    <div className="bg-gradient-to-tr from-orange-400 to-amber-300 w-full h-full flex items-center justify-center text-xs font-black text-white">
                        AP
                    </div>
                </div>
                <div className="truncate text-left">
                    <p className="text-xs font-black tracking-wide truncate">Anjali Perera</p>
                    <p className="text-[10px] text-white/50 font-medium tracking-wider uppercase mt-0.5">Pharmacist</p>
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
                    "flex items-center gap-3 py-3 px-6 transition-all duration-200 select-none text-left",
                    (isActive || forceActive)
                        ? "bg-[#F2F4F7] text-[#0F2E6B] rounded-l-full ml-4 shadow-inner"
                        : "text-white/70 hover:text-white hover:bg-white/5"
                ].join(" ")
            }
        >
            {({ isActive }) => {
                const active = isActive || forceActive;
                return (
                    <>
                        <Icon size={18} strokeWidth={active ? 2.5 : 2} className="shrink-0" />
                        <span className="text-xs font-bold flex-1 tracking-wide">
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
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-bold tracking-wide transition-all duration-200 text-left",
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