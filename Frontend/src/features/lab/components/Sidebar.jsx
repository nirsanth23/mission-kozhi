import React, { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import { Home, ClipboardList, Droplet, TestTube, FileText, Package, Settings2 } from "lucide-react";
import { Home, ClipboardList, Droplet, TestTube, FileText, Package } from "lucide-react";
import { getLabProfile } from "../services/labService";

const Sidebar = () => {
  const [profile, setProfile] = useState({
    name: "Loading...",
    assignedLab: "Loading...",
    profilePic: null
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await getLabProfile();
        setProfile(data);
      } catch (error) {
        console.error("Error fetching lab tech profile:", error);
      }
    };
    fetchProfile();
  }, []);

  const currentDate = new Date();
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const dayName = dayNames[currentDate.getDay()];
  const day = currentDate.getDate().toString().padStart(2, "0");
  const month = monthNames[currentDate.getMonth()];
  const year = currentDate.getFullYear();

  // ✅ UPDATED: all lab routes are under /lab/...
  const menuItems = [
    { icon: Home, label: "Dashboard", path: "/lab/dashboard" },
    { icon: ClipboardList, label: "Test Orders", path: "/lab/tests" },
    { icon: Droplet, label: "Sample Collection", path: "/lab/sample-collection" },
    { icon: TestTube, label: "Test Processing", path: "/lab/test-processing" },
    { icon: FileText, label: "Report Entry", path: "/lab/upload" },

    // Option 1: keep it but you MUST add a route in App.jsx
    { icon: Package, label: "Inventory", path: "/lab/inventory" },
    { icon: Settings2, label: "Settings", path: "/lab/settings" },

  ];

  return (
    <aside className="relative min-h-screen w-72 bg-[#F9F9F9] shadow-xl">
      {/* Profile Section */}
      <div className="p-6">
        <div className="flex flex-col items-center">
          <div className="mb-3 h-30 w-30 overflow-hidden rounded-full">
            <img
              src={profile.profilePic || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop"}
              alt={profile.name}
              className="h-full w-full object-cover"
            />
          </div>

          <h3 className="text-base font-semibold text-gray-900">{profile.name}</h3>
          <p className="text-sm text-gray-600">{profile.assignedLab}</p>
        </div>

        <div className="mt-4 border-y border-[#333333] pb-4 pt-4 text-left">
          <p className="text-sm text-gray-600">{dayName}</p>
          <p className="text-2xl font-bold text-gray-900">
            {day} {month}
          </p>
          <p className="text-sm text-gray-600">{year}</p>
        </div>
      </div>

      {/* Menu */}
      <nav>
        <ul className="space-y-0">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <li key={item.label}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `
                    relative flex cursor-pointer items-center gap-4 rounded-xl px-4 py-2.5 transition-all
                    ${isActive ? "text-primary font-medium" : "text-gray-900"}
                    hover:text-primary
                  `
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span className="absolute left-0 h-8 w-1 rounded-r bg-[#2aa7ff]" />}

                      <Icon className={isActive ? "text-[#2aa7ff]" : "text-gray-700"} size={20} />

                      <span
                        className={
                          isActive ? "font-semibold text-[#2aa7ff]" : "font-medium text-gray-900"
                        }
                      >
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
