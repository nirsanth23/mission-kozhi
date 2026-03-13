import React, { useState } from "react";
import {
  Home,
  Users,
  Stethoscope,
  UserCheck,
  FlaskConical,
  Pill,
  UserRound,
  FileText,
  BedDouble,
  Settings,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";

const AdminSidebar = () => {
  const location = useLocation();
  const [managementOpen, setManagementOpen] = useState(
    location.pathname.startsWith("/admin/management")
  );

  const managementItems = [
    { icon: Stethoscope, label: "Doctor", path: "/admin/management/doctors" },
    { icon: UserCheck, label: "Nurse", path: "/admin/management/nurses" },
    { icon: UserRound, label: "Receptionist", path: "/admin/management/receptionists" },
    { icon: FlaskConical, label: "Lab Technician", path: "/admin/management/lab-technicians" },
    { icon: Pill, label: "Pharmacist", path: "/admin/management/pharmacists" },
    { icon: Users, label: "Patient", path: "/admin/management/patients" },
  ];

  const mainMenuItems = [
    { icon: FileText, label: "Report Details", path: "/admin/reports" },
    { icon: BedDouble, label: "Ward", path: "/admin/ward" },
    { icon: Settings, label: "Settings", path: "/admin/settings" },
  ];

  const isManagementActive = location.pathname.startsWith("/admin/management");

  return (
    <aside className="w-56 bg-white min-h-screen border-r border-gray-200 flex flex-col">
      <nav className="flex-1 py-4">
        <ul className="space-y-0.5">
          {/* Dashboard */}
          <li>
            <NavLink
              to="/admin"
              end
              className={({ isActive }) =>
                `relative flex items-center gap-3 px-5 py-3 text-[14px] transition-all cursor-pointer
                ${isActive ? "text-[#4FC3F7] font-medium" : "text-gray-700 hover:text-[#4FC3F7]"}`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 h-8 w-1 rounded-r bg-[#4FC3F7]" />
                  )}
                  <Home size={18} className="text-[#4FC3F7]" />
                  <span>Dashboard</span>
                </>
              )}
            </NavLink>
          </li>

          {/* Management Dropdown */}
          <li>
            <button
              onClick={() => setManagementOpen(!managementOpen)}
              className={`relative flex items-center gap-3 px-5 py-3 text-[14px] w-full text-left transition-all cursor-pointer
                ${isManagementActive ? "text-[#4FC3F7] font-medium" : "text-gray-700 hover:text-[#4FC3F7]"}`}
            >
              <Users size={18} className="text-[#4FC3F7]" />
              <span className="flex-1">Management</span>
              {managementOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {managementOpen && (
              <ul className="ml-6 space-y-0.5">
                {managementItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.label}>
                      <NavLink
                        to={item.path}
                        className={({ isActive }) =>
                          `relative flex items-center gap-3 px-4 py-2.5 text-[14px] transition-all cursor-pointer
                          ${isActive ? "text-[#4FC3F7] font-medium" : "text-gray-600 hover:text-[#4FC3F7]"}`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <span className="absolute left-0 h-7 w-1 rounded-r bg-[#4FC3F7]" />
                            )}
                            <Icon size={16} className="text-[#4FC3F7]" />
                            <span>{item.label}</span>
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>

          {/* Main Menu Items */}
          {mainMenuItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.label}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `relative flex items-center gap-3 px-5 py-3 text-[14px] transition-all cursor-pointer
                    ${isActive ? "text-[#4FC3F7] font-medium" : "text-gray-700 hover:text-[#4FC3F7]"}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 h-8 w-1 rounded-r bg-[#4FC3F7]" />
                      )}
                      <Icon size={18} className="text-[#4FC3F7]" />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
};

export default AdminSidebar;
