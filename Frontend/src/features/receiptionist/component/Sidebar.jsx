import React, { useState, useEffect } from "react";
import {
  Home,
  UserPlus,
  Calendar,
  Stethoscope,
  Users,
  CreditCard,
  Settings,
  ChevronDown,
  AlertCircle,
  Activity,
  User
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { getReceptionistProfile } from "../services/receptionistService";

const Sidebar = () => {
  const currentDate = new Date();
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  
  const dayName = dayNames[currentDate.getDay()];
  const day = currentDate.getDate().toString().padStart(2, "0");
  const month = monthNames[currentDate.getMonth()];
  const year = currentDate.getFullYear();

  // Profile State
  const [profile, setProfile] = useState({
    name: "Loading...",
    profilePic: null
  });

  const fetchProfile = async () => {
    try {
      const data = await getReceptionistProfile();
      setProfile({
        name: data.name || "Receptionist",
        profilePic: data.profilePic
      });
    } catch (error) {
      console.error("Error fetching receptionist profile in sidebar:", error);
      // Fallback or handle error
    }
  };

  useEffect(() => {
    fetchProfile();

    // Listen for profile update event from Settings page
    window.addEventListener('receptionistProfileUpdated', fetchProfile);
    return () => {
      window.removeEventListener('receptionistProfileUpdated', fetchProfile);
    };
  }, []);

  const menuItems = [
    { icon: Home, label: "Dashboard", path: "/receptionist" },
    { icon: UserPlus, label: "Registration", path: "/receptionist/registration" },
    { icon: Calendar, label: "Appointments", path: "/receptionist/appointments" },
    { icon: Stethoscope, label: "Doctors schedule", path: "/receptionist/doctors-schedule" },
    { icon: Users, label: "Inpatient", path: "/receptionist/inpatient" },
    { icon: CreditCard, label: "Payments", path: "/payments", hasDropdown: true },
    { icon: Settings, label: "Settings", path: "/receptionist/settings" },
  ];

  const [paymentsOpen, setPaymentsOpen] = useState(false);
  const paymentSubItems = [
    { label: "General Fee", path: "/receptionist/payments/general-fee" },
    { label: "Lab & Extra Services", path: "/receptionist/payments/lab-services" },
  ];

  return (
    <aside className="w-72 bg-[#F9F9F9] min-h-full shadow-xl relative overflow-y-hidden hover:overflow-y-auto">
      {/* Profile Section */}
      <div className="p-4">
        <div className="flex flex-col items-center">
          <div className="w-28 h-28 rounded-full overflow-hidden mb-2 bg-gray-100 flex items-center justify-center">
            {profile.profilePic ? (
              <img
                src={profile.profilePic}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <User size={48} className="text-gray-400" />
            )}
          </div>

          <h3 className="text-base font-semibold text-gray-900">{profile.name}</h3>
          <p className="text-sm text-gray-600">Receptionist</p>
        </div>

        <div className="mt-2 pt-2 pb-2 border-t border-b border-[#333333] text-left">
          <p className="text-sm text-gray-600">{dayName}</p>
          <p className="text-2xl font-bold text-gray-900">
            {day} {month}
          </p>
          <p className="text-sm text-gray-600">{year}</p>
        </div>
      </div>

      {/* Menu */}
      <nav className="-mt-2 text-left">
        <ul className="space-y-0">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isPayments = item.label === "Payments";

            // Payments item: toggle dropdown (no navigation)
            if (isPayments) {
              return (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => setPaymentsOpen((v) => !v)}
                    className={`
                      relative flex items-center gap-4 px-4 py-2 rounded-xl transition-all cursor-pointer
                      w-full text-left text-gray-900 hover:text-primary
                    `}
                  >
                    <Icon className="text-[#53B4E4]" size={20} />
                    <span className="font-medium">{item.label}</span>

                    <span className="ml-auto">
                      <ChevronDown
                        className={`text-gray-400 transition-transform ${paymentsOpen ? "rotate-180" : ""
                          }`}
                        size={18}
                      />
                    </span>
                  </button>

                  {paymentsOpen && (
                    <div className="ml-12 mt-1 space-y-3 pb-1">
                      {paymentSubItems.map((sub) => (
                        <NavLink
                          key={sub.label}
                          to={sub.path}
                          className={({ isActive }) =>
                            `flex items-center gap-2 text-sm cursor-pointer transition ${isActive ? "text-[#53B4E4] font-medium" : "text-gray-900"
                            }`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              {isActive && (
                                <span className="absolute left-0 h-10 w-1.5 rounded-r bg-[#53B4E4]" />
                              )}

                              {/* Arrow */}
                              <span className={isActive ? "text-[#53B4E4]" : "text-gray-700"}>▶</span>

                              {/* Label */}
                              <span>{sub.label}</span>
                            </>
                          )}
                        </NavLink>
                      ))}

                    </div>
                  )}
                </li>
              );
            }

            // Normal item: navigate + active styles
            return (
              <li key={item.label}>
                <NavLink
                  to={item.path}
                  end={item.path === "/receptionist"}
                  className={({ isActive }) =>
                    `
                    relative flex items-center gap-4 px-4 py-2 rounded-xl transition-all cursor-pointer
                    ${isActive ? "text-primary font-medium" : "text-gray-900"}
                    hover:text-primary
                  `
                  }
                >
                  {({ isActive }) => (
                    <>
                      {/* Active left bar */}
                      {isActive && (
                        <span className="absolute left-0 h-10 w-1.5 rounded-r bg-[#53B4E4]" />
                      )}

                      {/* Icon */}
                      <Icon
                        className={isActive ? "text-[#53B4E4]" : "text-[#53B4E4]"}
                        size={20}
                      />

                      {/* Label */}
                      <span className={isActive ? "text-[#53B4E4]" : "font-medium"}>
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
