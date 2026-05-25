import React, { useState, useEffect } from "react";
import { Bell, Settings, Search, StickyNote } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getLabProfile } from "../services/labService";

const Navbar = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    name: "Loading...",
    profilePic: null
  });

  const fetchProfile = async () => {
    try {
      const data = await getLabProfile();
      setProfile(data);
    } catch (error) {
      console.error("Error fetching profile for navbar:", error);
    }
  };

  useEffect(() => {
    fetchProfile();
    window.addEventListener('labProfileUpdated', fetchProfile);
    return () => window.removeEventListener('labProfileUpdated', fetchProfile);
  }, []);

  return (
    <nav className="bg-white border-b border-gray-100 px-8 py-4 no-print shadow-sm sticky top-0 z-50">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/lab/dashboard')}>
          <div className="relative flex items-center justify-center">
            <div className="w-11 h-11 bg-[#0F2E6B] rounded-2xl flex items-center justify-center shadow-lg shadow-blue-900/20">
              <div className="relative w-7 h-7">
                {/* Recreating the logo from image: Light blue heart + white heart/cross */}
                <svg viewBox="0 0 24 24" className="w-full h-full">
                  {/* Outer light blue heart */}
                  <path 
                    d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" 
                    fill="#93C5FD" 
                  />
                  {/* Inner white heart with cross cutout */}
                  <path 
                    d="M12 18l-1-0.9C7.5 14 5 11.5 5 8.5 5 6.5 6.5 5 8.5 5c1.1 0 2.1 0.5 2.8 1.4C12.1 5.5 13.1 5 14.2 5 16.2 5 17.7 8.5 17.7 8.5c0 3-2.5 5.5-6 8.6L12 18z" 
                    fill="white" 
                  />
                  {/* Cross shape knock-out/overlay */}
                  <rect x="9.5" y="8.2" width="5" height="1.6" fill="#0F2E6B" rx="0.5" />
                  <rect x="11.2" y="6.5" width="1.6" height="5" fill="#0F2E6B" rx="0.5" />
                </svg>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col">
            <h1 className="text-xl font-bold font-black tracking-tighter leading-none">
              <span className="text-[#D97706]">MEDI</span>
              <span className="text-[#0F2E6B]">CLOUD</span>
            </h1>
          </div>
        </div>

        {/* Search Bar */}
        <div className="flex-1 max-w-xl mx-12">
          <div className="relative group">
            <Search 
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#0F2E6B] transition-colors" 
              size={18} 
            />
            <input 
              type="text" 
              placeholder="Search medicines, patients, or orders..."
              className="w-full bg-[#F3F7FA] border-none rounded-full py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-[#0F2E6B]/10 transition-all outline-none text-gray-700"
            />
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-gray-500">
            <button className="relative p-2.5 hover:bg-gray-100 rounded-full transition-colors group">
              <Bell size={20} className="group-hover:text-[#0F2E6B]" />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <button className="p-2.5 hover:bg-gray-100 rounded-full transition-colors group">
              <StickyNote size={20} className="group-hover:text-[#0F2E6B]" />
            </button>
            <button className="p-2.5 hover:bg-gray-100 rounded-full transition-colors group" onClick={() => navigate('/lab/settings')}>
              <Settings size={20} className="group-hover:text-[#0F2E6B]" />
            </button>
          </div>

          <div className="h-8 w-[1px] bg-gray-200 mx-1"></div>

          {/* Profile Section */}
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate('/lab/settings')}>
            <div className="flex flex-col items-end leading-none mr-1">
              <span className="text-sm font-bold text-[#0F2E6B] group-hover:text-blue-600 transition-colors">{profile.name}</span>
              <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider mt-0.5">Lab Tech</span>
            </div>
            <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-[#0F2E6B]/10 group-hover:border-[#0F2E6B]/30 transition-all shadow-sm">
              <img 
                src={profile.profilePic || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop"} 
                alt="Profile" 
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
