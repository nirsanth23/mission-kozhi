import React from "react";
import { Bell, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { logout } from "../../auth/services/authService";

const AdminNavbar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-3">
      <div className="flex items-center justify-between">
        {/* Logo Section */}
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <div className="w-3 h-3 bg-[#4FC3F7] rounded-full"></div>
            <div className="w-3 h-3 bg-[#4FC3F7] rounded-full"></div>
          </div>
          <span className="text-[16px] font-semibold text-gray-900">
            Admin Logo
          </span>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-4">
          {/* Notification Bell */}
          <button className="p-2 hover:bg-gray-100 rounded-[10px] transition-colors">
            <Bell className="w-5 h-5 text-gray-700" />
          </button>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 rounded-[10px] text-[14px] font-medium transition-colors"
          >
            <LogOut className="w-4 h-4 text-gray-700" />
            <span className="text-gray-900">Logout</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default AdminNavbar;
