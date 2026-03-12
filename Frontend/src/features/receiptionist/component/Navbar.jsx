import React from 'react';
import { Bell, LogOut} from 'lucide-react';

const Navbar = () => {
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
          <button className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors">
            <LogOut className="w-4 h-4 text-[#000000] font-bold" />

              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" 
              />
            <span className="text-sm font-medium text-gray-900">Logout</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;