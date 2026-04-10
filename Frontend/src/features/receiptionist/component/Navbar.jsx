import React from 'react';
import { Bell, LogOut} from 'lucide-react';
import { useNavigate } from "react-router-dom";

const Navbar = () => {
  const navigate = useNavigate();

  return (
    <nav className="bg-[#F9F9F9] border-b border-gray-200 px-6 py-2">
      <div className="flex items-center justify-between">
        {/* Logo Section */}
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
            <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
          </div>
          <span className="text-lg font-semibold text-gray-900">
            Receptionist Portal
          </span>
        </div>

        {/* Right Section - Notifications & Logout */}
        <div className="flex items-center gap-4">
          {/* Notification Bell */}
          <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <Bell className="w-5 h-5 text-[#000000] font-bold" />
          </button>

          {/* Logout Button */}
          <button 
            onClick={() => navigate("/")}
            className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-[#000000] font-bold" />
            <span className="text-sm font-medium text-gray-900">Logout</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;