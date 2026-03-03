import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  BedDouble,
  Activity,
  FileText,
  ArrowRightLeft,
  ClipboardCheck,
  Siren,
  User,
  Bell,
  Settings
} from 'lucide-react';
import { useNurseProfile } from '../../context/NurseProfileContext';

const NurseSidebar = () => {
  const { profile } = useNurseProfile();

  const currentDate = new Date(2025, 11, 3);
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const dayName = dayNames[currentDate.getDay()];
  const day = currentDate.getDate().toString().padStart(2, '0');
  const month = monthNames[currentDate.getMonth()];
  const year = currentDate.getFullYear();

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/nurse', end: true },
    { icon: ClipboardList, label: 'Admissions', path: '/nurse/admissions' },
    { icon: BedDouble, label: 'Bed & Ward Management', path: '/nurse/beds' },
    { icon: Activity, label: 'Vitals & Monitoring', path: '/nurse/vitals' },
    { icon: FileText, label: 'Daily Nursing Notes', path: '/nurse/notes' },
    { icon: ArrowRightLeft, label: 'Patient Transfer', path: '/nurse/transfer' },
    { icon: ClipboardCheck, label: 'Inventory Requests', path: '/nurse/inventory' },
    { icon: Siren, label: 'Emergency Beds', path: '/nurse/emergency-beds' },
    { icon: Bell, label: 'Notifications', path: '/nurse/notifications' },
    { icon: Settings, label: 'Settings', path: '/nurse/settings' },
  ];

  return (
    <aside className="w-72 bg-[#F9F9F9] h-full shadow-xl flex flex-col">
      {/* Profile Section */}
      <div className="p-6">
        <div className="flex flex-col items-center">
          <div className="w-[120px] h-[120px] rounded-full overflow-hidden mb-3 bg-gray-100 flex items-center justify-center border-2 border-white shadow-sm">
            {profile.profileImage ? (
              <img
                src={profile.profileImage}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <User size={48} className="text-labBlue" />
            )}
          </div>
          <h3 className="text-base font-semibold text-gray-900">{profile.name}</h3>
          <p className="text-sm text-gray-600">{profile.department}</p>
        </div>

        <div className="mt-4 pt-4 pb-4 border-t border-b border-[#333333] text-left">
          <p className="text-sm text-gray-600">{dayName}</p>
          <p className="text-2xl font-bold text-gray-900">
            {day} {month}
          </p>
          <p className="text-sm text-gray-600">{year}</p>
        </div>
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto">
        <ul className="space-y-1 text-left">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.label}>
                <NavLink
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `
                    relative flex items-center gap-4 px-4 py-4 rounded-xl transition-all cursor-pointer font-medium
                    ${isActive ? "text-[#53B4E4]" : "text-gray-900"}
                    hover:text-[#53B4E4]
                  `
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 h-10 w-1.5 rounded-r bg-[#53B4E4]" />
                      )}
                      <Icon
                        className={isActive ? "text-[#53B4E4]" : "text-[#53B4E4]"}
                        size={20}
                      />
                      <span className={isActive ? "text-[#53B4E4]" : ""}>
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

export default NurseSidebar;
