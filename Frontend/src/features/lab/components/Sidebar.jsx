import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { 
  Home, 
  ClipboardPlus, 
  Droplet, 
  TestTube, 
  FileText, 
  FileStack, 
  Microscope, 
  Package, 
  Settings, 
  HelpCircle,
  LogOut
} from "lucide-react";

const Sidebar = () => {
  const navigate = useNavigate();

  const menuItems = [
    { icon: Home, label: "Dashboard", path: "/lab/dashboard" },
    { icon: ClipboardPlus, label: "Test Orders", path: "/lab/tests" },
    { icon: Droplet, label: "Sample Collection", path: "/lab/sample-collection" },
    { icon: TestTube, label: "Test Processing", path: "/lab/test-processing" },
    { icon: FileText, label: "Report Entry", path: "/lab/upload" },
    { icon: FileStack, label: "Reports Archive", path: "/lab/reports-archive" },
    { icon: Microscope, label: "Lab Services", path: "/lab/availability" },
    { icon: Package, label: "Inventory", path: "/lab/inventory" },
  ];

  const bottomItems = [
    { icon: Settings, label: "Settings", path: "/lab/settings" },
    { icon: HelpCircle, label: "Support", path: "/lab/support" },
  ];

  const handleLogout = () => {
    localStorage.removeItem("hms_session");
    sessionStorage.removeItem("hms_session");
    navigate("/login");
  };

  return (
    <aside className="h-screen w-64 bg-[#0F2E6B] flex flex-col py-8 no-print overflow-hidden shadow-2xl">
      {/* Menu Section */}
      <nav className="flex-1">
        <ul className="space-y-0.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.label} className="pl-4">
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-4 py-2 px-6 transition-all duration-300
                    ${isActive 
                      ? "bg-white text-[#0F2E6B] rounded-l-[40px] font-bold shadow-lg" 
                      : "text-white/80 hover:text-white hover:bg-white/10 rounded-l-[40px]"}`
                  }
                >
                  <Icon size={20} />
                  <span className="text-[14px]">{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom Section */}
      <div className="mt-auto px-4 space-y-1">
        {bottomItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.label}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-4 py-3 px-6 transition-all rounded-xl
                ${isActive 
                  ? "bg-white/10 text-white font-bold" 
                  : "text-white/80 hover:text-white"}`
              }
            >
              <Icon size={22} />
              <span className="text-[15px]">{item.label}</span>
            </NavLink>
          );
        })}
        
        <button 
          onClick={handleLogout}
          className="flex items-center gap-4 py-3 px-6 text-white/80 hover:text-red-400 transition-colors w-full group"
        >
          <LogOut size={22} className="group-hover:rotate-12 transition-transform" />
          <span className="text-[15px]">Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
