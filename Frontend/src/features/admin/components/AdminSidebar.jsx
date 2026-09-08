import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Users,
  UserCog,
  DollarSign,
  Package,
  Truck,
  Activity,
  ShieldCheck,
  Droplet,
  HardDrive,
  Briefcase,
  Utensils,
  Shirt,
  Trash2,
  Settings,
  ClipboardList,
  ChevronDown,
  ChevronUp,
  UserPlus,
  Boxes,
  Clock,
  TrendingUp,
  Building2,
  Network,
  Coins,
  CalendarRange,
  Layers,
  Lock,
  BedDouble,
  FlaskConical
} from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { getAllBloodRequests, getPendingNurseSupplyRequests, getPendingPharmacySupplyRequests } from "../../../services/adminService";

export default function AdminSidebar() {
  const location = useLocation();

  const [userMenuOpen, setUserMenuOpen] = useState(
    location.pathname.startsWith("/admin/management") || location.pathname === "/admin/add-user"
  );
  const [dutyScheduleMenuOpen, setDutyScheduleMenuOpen] = useState(
    location.pathname === "/admin/settings/doctordutyfee" ||
    location.pathname === "/admin/settings/dutyschedule" ||
    location.pathname.startsWith("/admin/duty-schedule")
  );
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(
    location.pathname.startsWith("/admin/settings") &&
    location.pathname !== "/admin/settings/doctordutyfee" &&
    location.pathname !== "/admin/settings/dutyschedule" &&
    !location.pathname.startsWith("/admin/settings/department-lab")
  );
  const [inventoryMenuOpen, setInventoryMenuOpen] = useState(
    location.pathname.startsWith("/admin/inventory-control")
  );

  const [pendingCount, setPendingCount] = useState(0);
  const [bloodPendingCount, setBloodPendingCount] = useState(0);

  useEffect(() => {
    let active = true;

    const updateCount = async () => {
      let dbReqCount = 0;
      let localReqCount = 0;
      try {
        const [nurseReqs, pharmaReqs] = await Promise.all([
          getPendingNurseSupplyRequests().catch(() => []),
          getPendingPharmacySupplyRequests().catch(() => [])
        ]);
        if (Array.isArray(nurseReqs)) dbReqCount += nurseReqs.length;
        if (Array.isArray(pharmaReqs)) dbReqCount += pharmaReqs.length;
      } catch (e) {}

      try {
        const saved = localStorage.getItem("hms_pending_requests");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            localReqCount = parsed.filter(
              (r) => !r.isDbRequest && !r.isDbPharmacyRequest && r.id !== "PR-9023" && r.id !== "PR-9024"
            ).length;
          }
        }
      } catch (e) {}

      if (active) {
        setPendingCount(dbReqCount + localReqCount);
      }
    };

    const updateBloodCount = async () => {
      try {
        const reqs = await getAllBloodRequests();
        if (Array.isArray(reqs)) {
          const pending = reqs.filter(
            (r) => !r.status || r.status.toLowerCase() === "pending"
          ).length;
          if (active) {
            setBloodPendingCount(pending);
          }
        }
      } catch (e) {
        console.error("Failed to fetch blood requests count for sidebar:", e);
      }
    };

    updateCount();
    updateBloodCount();

    const interval = setInterval(() => {
      updateCount();
      updateBloodCount();
    }, 4000);

    window.addEventListener("storage", updateCount);
    window.addEventListener("hms_request_updated", updateCount);
    window.addEventListener("blood_requests_updated", updateBloodCount);
    window.addEventListener("admin_notifications_updated", () => {
      updateCount();
      updateBloodCount();
    });

    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener("storage", updateCount);
      window.removeEventListener("hms_request_updated", updateCount);
      window.removeEventListener("blood_requests_updated", updateBloodCount);
      window.removeEventListener("admin_notifications_updated", updateBloodCount);
    };
  }, []);

  const userRoleItems = [
    { icon: UserCog, label: "Doctors", path: "/admin/management/users?role=Doctor" },
    { icon: Users, label: "Nurses", path: "/admin/management/users?role=Nurse" },
    { icon: Users, label: "Receptionists", path: "/admin/management/users?role=Receptionist" },
    { icon: Users, label: "Lab Technicians", path: "/admin/management/users?role=Lab%20Technician" },
    { icon: Users, label: "Pharmacists", path: "/admin/management/users?role=Pharmacist" },
  ];

  const dutyScheduleSubItems = [
    { icon: Coins, label: "Doctor Duty & Fee", path: "/admin/settings/doctordutyfee" },
    { icon: CalendarRange, label: "Staff Duty", path: "/admin/settings/dutyschedule" }
  ];

  const settingsSubItems = [
    { icon: Building2, label: "Hospital Profile", path: "/admin/settings/hospital-profile" },
    { icon: Layers, label: "Service & Lab Pricing", path: "/admin/settings/servicelabpricing" },
    { icon: FlaskConical, label: "Lab Test Management", path: "/admin/settings/lab-tests" },
    { icon: Lock, label: "Security Settings", path: "/admin/settings/security" }
  ];

  const inventorySubItems = [
    { icon: Boxes, label: "Inventory Control", path: "/admin/inventory-control" },
    { icon: Clock, label: "Pending Requests", path: "/admin/inventory-control/pending-requests" },
    { icon: TrendingUp, label: "Stock Report & Analytics", path: "/admin/inventory-control/reports-analytics" },
    { icon: Truck, label: "Supplier Management", path: "/admin/inventory-control/suppliers" }
  ];

  const isUserSectionActive = location.pathname.startsWith("/admin/management") || location.pathname === "/admin/add-user";
  const isDutyScheduleActive =
    location.pathname === "/admin/settings/doctordutyfee" ||
    location.pathname === "/admin/settings/dutyschedule" ||
    location.pathname.startsWith("/admin/duty-schedule");
  const isDepartmentActive = location.pathname.startsWith("/admin/settings/department-lab");
  const isSettingsSectionActive =
    location.pathname.startsWith("/admin/settings") && !isDutyScheduleActive && !isDepartmentActive;
  const isInventorySectionActive = location.pathname.startsWith("/admin/inventory-control");

  return (
    <aside className="w-64 bg-[#061E8A] text-slate-300 h-full overflow-y-auto border-r border-white/10 flex flex-col select-none z-40">
      
      <div className="py-4 px-4 flex-1">
        {/* Main Menu Label */}
        <span className="text-[10px] font-bold text-blue-200/80 uppercase tracking-widest px-3 block mb-3">
          Main Menu
        </span>

        <nav className="space-y-1">
          {/* Dashboard */}
          <NavLink
            to="/admin"
            end
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? "bg-white text-[#061E8A] shadow-md shadow-black/10"
                  : "hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <LayoutDashboard size={16} />
            <span>Dashboard</span>
          </NavLink>

          {/* User & Role Management Dropdown */}
          <div>
            <div className={`flex items-center justify-between w-full rounded-xl transition-all ${
              location.pathname === "/admin/management/users"
                ? "bg-white shadow-md shadow-black/10"
                : ""
            }`}>
              <NavLink
                to="/admin/management/users"
                end
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex-1 ${
                    isActive
                      ? "text-[#0A1B44]"
                      : isUserSectionActive
                        ? "text-white hover:bg-white/5"
                        : "hover:bg-white/5 hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <UserCog size={16} className={isActive ? "text-[#0A1B44]" : isUserSectionActive ? "text-[#4FC3F7]" : ""} />
                    <span>User & Role Management</span>
                  </>
                )}
              </NavLink>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setUserMenuOpen(!userMenuOpen);
                }}
                className={`p-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center mr-1 ${
                  location.pathname === "/admin/management/users"
                    ? "text-[#0A1B44] hover:bg-[#0A1B44]/10"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                {userMenuOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
            </div>

            {userMenuOpen && (
              <ul className="mt-1 ml-4 pl-3 border-l border-blue-900/50 space-y-1">
                {userRoleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.label}>
                      <NavLink
                        to={item.path}
                        className={({ isActive }) => {
                          let isQueryMatch = false;
                          if (item.path.includes("?role=")) {
                            const roleName = item.path.split("?role=")[1];
                            const currentRole = new URLSearchParams(location.search).get("role");
                            isQueryMatch = location.pathname === "/admin/management/users" && currentRole === decodeURIComponent(roleName);
                          } else {
                            isQueryMatch = isActive;
                          }
                          return `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] font-semibold transition-all ${
                            isQueryMatch
                              ? "bg-white/10 text-white font-bold"
                              : "text-white/70 hover:bg-white/5 hover:text-white"
                          }`;
                        }}
                      >
                        <Icon size={12} />
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Department Management */}
          <NavLink
            to="/admin/settings/department-lab"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive || isDepartmentActive
                  ? "bg-white text-[#0A1B44] shadow-md shadow-black/10"
                  : "hover:bg-white/5 hover:text-white"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Network size={16} className={isActive || isDepartmentActive ? "text-[#0A1B44]" : ""} />
                <span>Department Management</span>
              </>
            )}
          </NavLink>

          {/* Ward Management */}
          <NavLink
            to="/admin/ward"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? "bg-white text-[#0A1B44] shadow-md shadow-black/10"
                  : "hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <BedDouble size={16} />
            <span>Ward Management</span>
          </NavLink>

          {/* Duty Schedule Collapsible Dropdown */}
          <div>
            <button
              type="button"
              onClick={() => setDutyScheduleMenuOpen(!dutyScheduleMenuOpen)}
              className={`flex items-center justify-between w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isDutyScheduleActive
                  ? "text-white"
                  : "hover:bg-white/5 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <CalendarRange size={16} className={isDutyScheduleActive ? "text-[#4FC3F7]" : ""} />
                <span>Duty Schedule</span>
              </div>
              {dutyScheduleMenuOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>

            {dutyScheduleMenuOpen && (
              <ul className="mt-1 ml-4 pl-3 border-l border-blue-900/50 space-y-1">
                {dutyScheduleSubItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.label}>
                      <NavLink
                        to={item.path}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] font-semibold transition-all ${
                            isActive
                              ? "bg-white/10 text-white font-bold"
                              : "text-white/70 hover:bg-white/5 hover:text-white"
                          }`
                        }
                      >
                        <Icon size={12} />
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Billing & Financial Analytics */}
          <NavLink
            to="/admin/billing"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? "bg-white text-[#061E8A] shadow-md shadow-black/10"
                  : "hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <DollarSign size={16} />
            <span>Billing & Financial Analytics</span>
          </NavLink>

          {/* Inventory Collapsible Dropdown */}
          <div>
            <button
              onClick={() => setInventoryMenuOpen(!inventoryMenuOpen)}
              className={`flex items-center justify-between w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isInventorySectionActive
                  ? "text-white"
                  : "hover:bg-white/5 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <Package size={16} />
                <span>Inventory</span>
              </div>
              <div className="flex items-center gap-2">
                {!inventoryMenuOpen && pendingCount > 0 && (
                  <span className="bg-red-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full shadow-xs">
                    {pendingCount}
                  </span>
                )}
                {inventoryMenuOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </div>
            </button>

            {inventoryMenuOpen && (
              <ul className="mt-1 ml-4 pl-3 border-l border-blue-900/50 space-y-1">
                {inventorySubItems.map((item) => {
                  const Icon = item.icon;
                  const isPendingRequests = item.label === "Pending Requests";
                  return (
                    <li key={item.label}>
                      <NavLink
                        to={item.path}
                        end={item.path === "/admin/inventory-control"}
                        className={({ isActive }) =>
                          `flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-[11px] font-semibold transition-all ${
                            isActive
                              ? "bg-white/10 text-white font-bold"
                              : "text-white/70 hover:bg-white/5 hover:text-white"
                          }`
                        }
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon size={12} />
                          <span>{item.label}</span>
                        </div>
                        {isPendingRequests && pendingCount > 0 && (
                          <span className="bg-red-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full shadow-xs">
                            {pendingCount}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Ambulance */}
          <NavLink
            to="/admin/ambulance"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? "bg-white text-[#061E8A] shadow-md shadow-black/10"
                  : "hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <Truck size={16} />
            <span>Ambulance</span>
          </NavLink>

          {/* Blood Bank */}
          <NavLink
            to="/admin/blood-bank"
            className={({ isActive }) =>
              `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? "bg-white text-[#061E8A] shadow-md shadow-black/10"
                  : "hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <div className="flex items-center gap-3">
              <Droplet size={16} />
              <span>Blood Bank</span>
            </div>
            {bloodPendingCount > 0 && (
              <span className="bg-red-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full shadow-xs">
                {bloodPendingCount}
              </span>
            )}
          </NavLink>

          {/* Assets */}
          <NavLink
            to="/admin/assets"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? "bg-white text-[#061E8A] shadow-md shadow-black/10"
                  : "hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <HardDrive size={16} />
            <span>Assets</span>
          </NavLink>

          {/* Disposal Management */}
          <NavLink
            to="/admin/disposal-dispatch"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? "bg-white text-[#061E8A] shadow-md shadow-black/10"
                  : "hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <Trash2 size={16} />
            <span>Disposal Management</span>
          </NavLink>

          {/* Settings Collapsible Dropdown */}
          <div>
            <button
              onClick={() => setSettingsMenuOpen(!settingsMenuOpen)}
              className={`flex items-center justify-between w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isSettingsSectionActive
                  ? "text-white"
                  : "hover:bg-white/5 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <Settings size={16} className={isSettingsSectionActive ? "text-[#4FC3F7]" : ""} />
                <span>Settings</span>
              </div>
              {settingsMenuOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>

            {settingsMenuOpen && (
              <ul className="mt-1 ml-4 pl-3 border-l border-blue-900/50 space-y-1">
                {settingsSubItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.label}>
                      <NavLink
                        to={item.path}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] font-semibold transition-all ${
                            isActive
                              ? "bg-white/10 text-white font-bold"
                              : "text-white/70 hover:bg-white/5 hover:text-white"
                          }`
                        }
                      >
                        <Icon size={12} />
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* System Audit Logs */}
          <NavLink
            to="/admin/audit-logs"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? "bg-white text-[#061E8A] shadow-md shadow-black/10"
                  : "hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <ClipboardList size={16} />
            <span>System Audit Logs</span>
          </NavLink>
        </nav>
      </div>

    </aside>
  );
}
