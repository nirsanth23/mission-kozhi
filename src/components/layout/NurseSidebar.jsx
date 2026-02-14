import { NavLink } from "react-router-dom";

const linkBase =
  "flex items-center gap-4 px-5 py-3 rounded-xl transition";
const active =
  "bg-[#EAF6FD] text-[#53B4E4] font-semibold";
const inactive =
  "text-[#1D242E] hover:bg-[#F1F1F1]";

function Item({ to, label, icon }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `${linkBase} ${isActive ? active : inactive}`
      }
    >
      <span className="text-[#53B4E4]">{icon}</span>
      <span>{label}</span>
    </NavLink>
  );
}

export default function NurseSidebar() {
  return (
    <aside className="w-[280px] bg-white border-r min-h-screen px-4 py-6">
      <div className="flex items-center gap-2 mb-6 px-3">
        <span className="h-3 w-3 rounded-full bg-[#53B4E4]" />
        <span className="h-3 w-3 rounded-full bg-[#53B4E4]" />
        <div className="font-bold">Nurse Portal</div>
      </div>

      {/* Profile block */}
      <div className="px-3 mb-6">
        <div className="h-28 w-28 rounded-full bg-gray-200 mb-3" />
        <div className="font-semibold">Nirukshith Premkumar</div>
        <div className="mt-3 border-t pt-3 text-sm text-gray-600">
          Monday
          <div className="text-3xl font-extrabold text-black leading-none">03 Dec</div>
          <div>2025</div>
        </div>
      </div>

      <nav className="flex flex-col gap-2">
        <Item to="/nurse" label="Dashboard" icon="🏠" />
        <Item to="/nurse/admissions" label="Admissions" icon="🧾" />
        <Item to="/nurse/beds" label="Bed & Ward Management" icon="🛏️" />
        <Item to="/nurse/vitals" label="Vitals & Monitoring" icon="📈" />
        <Item to="/nurse/notes" label="Daily Nursing Notes" icon="📝" />
        <Item to="/nurse/transfer" label="Patient Transfer" icon="🔁" />
        <Item to="/nurse/inventory" label="Inventory Requests" icon="📦" />
        <Item to="/nurse/emergency-beds" label="Emergency Beds" icon="🚑" />
        <Item to="/nurse/notifications" label="Notifications" icon="🔔" />
        <Item to="/nurse/settings" label="Settings" icon="⚙️" />


        {/* Settings excluded by your request */}
      </nav>
    </aside>
  );
}
