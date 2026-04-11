import React from 'react';
import { Bell, LogOut} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../../auth/services/authService';

const Navbar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };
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
            Nurse Portal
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
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors group"
          >
            <LogOut className="w-5 h-5 text-gray-700 group-hover:text-red-600 transition-colors" />
            <span className="text-sm font-semibold text-gray-900 group-hover:text-red-600 transition-colors">Logout</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;