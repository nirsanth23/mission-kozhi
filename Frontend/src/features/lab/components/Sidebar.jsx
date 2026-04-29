import React, { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import { Home, ClipboardList, Droplet, TestTube, FileText, Package,FileStack,Settings, Microscope,ClipboardPlus} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getLabProfile } from "../services/labService";

const Sidebar = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    name: "Loading...",
    assignedLab: "Loading...",
    profilePic: null
  });

  const fetchProfile = async () => {
    try {
      const data = await getLabProfile();
      setProfile(data);
    } catch (error) {
      console.error("Error fetching lab tech profile:", error);
    }
  };

  useEffect(() => {
    fetchProfile();

    // Listen for profile updates
    window.addEventListener('labProfileUpdated', fetchProfile);
    return () => window.removeEventListener('labProfileUpdated', fetchProfile);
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
    { icon: ClipboardPlus, label: "Test Orders", path: "/lab/tests" },
    { icon: Droplet, label: "Sample Collection", path: "/lab/sample-collection" },
    { icon: TestTube, label: "Test Processing", path: "/lab/test-processing" },
    { icon: FileText, label: "Report Entry", path: "/lab/upload" },
    { icon: FileStack, label: "Reports Archive", path: "/lab/reports-archive" },
    { icon: Microscope, label: "Lab Services", path: "/lab/availability" },

    // Option 1: keep it but you MUST add a route in App.jsx
    { icon: Package, label: "Inventory", path: "/lab/inventory" },
    { icon: Settings, label: "Settings", path: "/lab/settings" },

  ];

  return (
    <aside className="relative h-screen w-72 bg-[#F9F9F9] shadow-xl flex flex-col overflow-y-auto no-print">
      {/* Profile Section */}
      <div
        className="p-4 cursor-pointer hover:bg-gray-100/50 transition-colors group"
        onClick={() => navigate('/lab/settings')}
      >
        <div className="flex flex-col items-center">
          <div className="mb-2 h-[150px] w-[150px] flex-shrink-0 overflow-hidden rounded-full border-2 border-white shadow-sm bg-gray-100 group-hover:border-[#2aa7ff]/30 transition-all">
            <img
              src={profile.profilePic || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop"}
              alt={profile.name}
              className="h-full w-full object-cover"
            />
          </div>

          <h3 className="text-base font-semibold text-gray-900 group-hover:text-[#2aa7ff] transition-colors">{profile.name}</h3>
          <p className="text-sm text-gray-600">{profile.assignedLab}</p>
        </div>

        <div className="mt-2 border-y border-gray-200 pb-3 pt-3 text-left">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest leading-none mb-1">{dayName}</p>
          <p className="text-xl font-black text-gray-900 tracking-tighter">
            {day} {month}
          </p>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-0.5">{year}</p>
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
                    relative flex cursor-pointer items-center gap-3 rounded-xl px-4 py-2 transition-all
                    ${isActive ? "text-[#2aa7ff] font-bold bg-blue-50/50" : "text-gray-600"}
                    hover:text-[#2aa7ff] hover:bg-gray-100/50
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
