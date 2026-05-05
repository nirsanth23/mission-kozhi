import React from "react";
import { Bell, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Navbar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    // Clear session
    localStorage.removeItem("hms_session");
    sessionStorage.removeItem("hms_session");

    // Redirect to login
    navigate("/login", { replace: true });
  };

  return (
    <nav className="border-b border-gray-200 bg-[#F9F9F9] px-6 py-2 no-print">
      <div className="flex items-center justify-between">
        {/* Logo Section */}
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <div className="h-3 w-3 rounded-full bg-blue-600"></div>
            <div className="h-3 w-3 rounded-full bg-blue-600"></div>
          </div>
          <span className="text-lg font-semibold text-gray-900">
            Lab Tech Portal
          </span>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-4">
          {/* Notification */}
          <button className="rounded-lg p-2 transition-colors hover:bg-gray-100">
            <Bell className="h-5 w-5 text-black" />
          </button>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg px-4 py-2 transition-colors hover:bg-gray-100"
          >
            <LogOut className="h-4 w-4 text-black" />
            <span className="text-sm font-medium text-gray-900">
              Logout
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
