import React from "react";
import { NavLink } from "react-router-dom";
import {
    LayoutGrid,
    Box,
    ClipboardList,
    BarChart3,
    Settings,
} from "lucide-react";

export default function Sidebar() {
    return (
        <aside className="fixed left-0 top-0 h-screen w-[280px] bg-[#0F2E6B] text-white shadow-card flex flex-col">
            <div className="h-28 flex items-center px-6">
                {/* If you have a logo, place it here to prevent tabs from starting too high */}
            </div>

            <nav className="flex-1 flex flex-col gap-2 pt-4">
                <SidebarItem 
                    label="Dashboard" 
                    icon={LayoutGrid} 
                    to="/pharmacist" 
                />
                <SidebarItem 
                    label="Inventory" 
                    icon={Box} 
                    to="/inventory" 
                />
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
                    label="Configuration" 
                    icon={Settings} 
                    to="/settings" 
                />
            </nav>
        </aside>
    );
}

function SidebarItem({ label, icon: Icon, to }) {
    return (
        <NavLink
            to={to}
            className={({ isActive }) =>
                [
                    "flex items-center gap-3 py-3.5 px-6 transition-all duration-200",
                    isActive
                        ? "bg-[#F2F4F7] text-[#0F2E6B] rounded-l-full ml-4 shadow-sm" 
                        : "text-white/70 hover:text-white hover:bg-white/5"
                ].join(" ")
            }
        >
            {({ isActive }) => (
                <>
                    <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                    <span className="text-[14px] font-semibold">
                        {label}
                    </span>
                </>
            )}
        </NavLink>
    );
}