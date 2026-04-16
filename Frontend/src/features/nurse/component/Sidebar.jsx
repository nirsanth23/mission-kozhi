import React from "react";
import {
  Home,
  UserPlus,
  Bed,
  Activity,
  FileText,
  ArrowRightLeft,
  ClipboardList,
  AlertTriangle,
  Bell,
  Settings,
  Pill,
  FlaskConical,
  MessageSquare,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useNurseProfile } from "../context/NurseProfileContext";

const Sidebar = () => {
  const { profile, loading } = useNurseProfile();
  const dayName = "Monday";
  const day = "03";
  const month = "Dec";
  const year = "2025";

  const menuItems = [
    { icon: Home, label: "Dashboard", path: "/nurse" },
    { icon: UserPlus, label: "Admissions", path: "/nurse/admissions" },
    { icon: Bed, label: "Bed & Ward Management", path: "/nurse/beds" },
    { icon: Activity, label: "Vitals & Monitoring", path: "/nurse/vitals" },
    { icon: Pill, label: "Medication Administration", path: "/nurse/mar" },
    { icon: FlaskConical, label: "Lab Integration", path: "/nurse/lab" },
    { icon: MessageSquare, label: "Doctor Coordination", path: "/nurse/coordination" },
    { icon: FileText, label: "Daily Nursing Notes", path: "/nurse/daily-notes" },
    { icon: ArrowRightLeft, label: "Patient Transfer", path: "/nurse/patient-transfer" },
    { icon: ClipboardList, label: "Inventory Requests", path: "/nurse/inventory" },
    { icon: AlertTriangle, label: "Emergency Beds", path: "/nurse/emergency-beds" },
    { icon: Bell, label: "Notifications", path: "/nurse/notifications" },
    { icon: Settings, label: "Settings", path: "/nurse/settings" },
  ];

  return (
    <aside className="w-72 bg-[#F9F9F9] min-h-full shadow-xl relative overflow-y-auto">
      {/* Profile Section */}
      <div className="p-6">
        <div className="flex flex-col items-center">
          <div className="w-30 h-30 rounded-full overflow-hidden mb-3 bg-gray-200">
            {profile.imageUrl ? (
              <img
                src={profile.imageUrl}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-500 font-bold text-xl uppercase">
                {profile.name?.charAt(0) || "N"}
              </div>
            )}
          </div>

          <h3 className="text-base font-semibold text-gray-900">
            {loading ? "Loading..." : profile.name}
          </h3>
        </div>

        <div className="mt-4 pt-4 pb-4 border-t border-b border-[#333333] text-left">
          <p className="text-sm text-gray-600">{dayName}</p>
          <p className="text-2xl font-bold text-gray-900">
            {day} {month}
          </p>
          <p className="text-sm text-gray-600">{year}</p>
        </div>
      </div>

      {/* Menu */}
      <nav className="">
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <li key={item.label}>
                <NavLink
                  to={item.path}
                  end={item.path === '/nurse'}
                  className={({ isActive }) =>
                    `
                    relative flex items-center gap-4 px-4 py-4 rounded-xl transition-all cursor-pointer
                    ${isActive ? "text-[#53B4E4] font-medium" : "text-gray-900"}
                    hover:text-[#53B4E4]
                  `
                  }
                >
                  {({ isActive }) => (
                    <>
                      {/* Active left bar */}
                      {isActive && (
                        <span className="absolute left-0 h-10 w-1.5 rounded-r bg-[#53B4E4]" />
                      )}

                      {/* Icon */}
                      <Icon
                        className={isActive ? "text-[#53B4E4]" : "text-[#53B4E4]"}
                        size={20}
                      />

                      {/* Label */}
                      <span className={isActive ? "text-[#53B4E4]" : "font-medium"}>
                        {item.label}
                      </span>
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

export default Sidebar;
