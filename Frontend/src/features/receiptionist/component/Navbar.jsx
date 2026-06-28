import React, { useEffect, useState } from 'react';
import { Bell, MessageSquare, Search } from 'lucide-react';
import { useNavigate } from "react-router-dom";
import { getReceptionistProfile } from "../services/receptionistService";
import { useHospitalLogo } from "../../../hooks/useHospitalLogo";

const Navbar = () => {
  const navigate = useNavigate();
  const { logo: hospitalLogo, name: hospitalName } = useHospitalLogo();
  const [profile, setProfile] = useState({
    name: "Loading...",
    profilePic: null,
  });

  const fetchProfile = async () => {
    try {
      const data = await getReceptionistProfile();
      setProfile({
        name: data.name || "Receptionist",
        profilePic: data.profilePic || null,
      });
    } catch (error) {
      console.error("Error fetching profile for receptionist navbar:", error);
    }
  };

  useEffect(() => {
    fetchProfile();
    window.addEventListener("receptionistProfileUpdated", fetchProfile);

    return () => window.removeEventListener("receptionistProfileUpdated", fetchProfile);
  }, []);

  return (
    <nav className="bg-white border-b border-gray-100 px-8 py-1 no-print shadow-sm sticky top-0 z-50">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/receptionist')}>
          <img
            src={hospitalLogo}
            alt={`${hospitalName} Logo`}
            className="object-contain"
            style={{ width: "110px", height: "62px" }}
          />
          <div className="hidden lg:flex items-center border-l border-gray-150 pl-3 h-8">
            <span className="text-[15px] font-bold text-[#0F2E6B] truncate max-w-[180px]" title={hospitalName}>{hospitalName}</span>
          </div>
        </div>

        <div className="flex-1 max-w-xl mx-12">
          <div className="relative group">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#061E8A] transition-colors"
              size={18}
            />
            <input
              type="text"
              placeholder="Search patients, appointments, doctors..."
              className="w-full bg-[#F3F7FA] border-none rounded-full py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-[#061E8A]/10 transition-all outline-none text-gray-700"
            />
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3 text-gray-500">
            <button className="relative p-2.5 hover:bg-gray-100 rounded-full transition-colors group">
              <Bell size={20} className="group-hover:text-[#061E8A]" />
              <span className="absolute top-1.5 right-1.5 bg-red-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-white">
                5
              </span>
            </button>
            <button className="relative p-2.5 hover:bg-gray-100 rounded-full transition-colors group">
              <MessageSquare size={20} className="group-hover:text-[#061E8A]" />
              <span className="absolute top-1.5 right-1.5 bg-red-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-white">
                2
              </span>
            </button>
          </div>

          <div className="flex items-center cursor-pointer group" onClick={() => navigate('/receptionist/settings')}>
            <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-[#061E8A]/10 group-hover:border-[#061E8A]/30 transition-all shadow-sm">
              <img
                src={profile.profilePic || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop"}
                alt={profile.name}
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