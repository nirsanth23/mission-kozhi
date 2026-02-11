import {
  LayoutDashboard,
  ClipboardPlus,
  BedDouble,
  Activity,
  NotebookText,
  ArrowLeftRight,
  Boxes,
  Siren,
  Bell,
  User,
} from "lucide-react";

const menu = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Admissions", icon: ClipboardPlus },
  { label: "Bed & Ward Management", icon: BedDouble },
  { label: "Vitals & Monitoring", icon: Activity },
  { label: "Daily Nursing Notes", icon: NotebookText },
  { label: "Patient Transfer", icon: ArrowLeftRight },
  { label: "Inventory Requests", icon: Boxes },
  { label: "Emergency Beds", icon: Siren },
  { label: "Notifications", icon: Bell },
  { label: "Profile & Logout", icon: User },
];


export default function NurseSidebar() {
  return (
    <aside className="w-[260px] bg-white min-h-screen shadow-sm">
      <div className="px-5 py-4 border-b">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-sky-500 inline-block" />
          <span className="w-3 h-3 rounded-full bg-blue-700 inline-block" />
          <span className="font-semibold">Nurse Portal</span>
        </div>
      </div>

      <div className="p-5 border-b">
        <div className="flex flex-col items-center gap-3">
          <div className="w-28 h-28 rounded-full bg-gray-200" />
          <div className="text-center">
            <div className="font-semibold">Nirukshith Premkumar</div>
            <div className="text-sm text-gray-500">Nurse</div>
          </div>
          <div className="w-full border-t pt-3">
            <div className="text-xs text-gray-500">Monday</div>
            <div className="text-2xl font-bold leading-none">03 Dec</div>
            <div className="text-xs text-gray-500">2025</div>
          </div>
        </div>
      </div>

      <nav className="p-3">
  {menu.map((item, idx) => {
    const Icon = item.icon;
    return (
      <button
        key={idx}
        className={[
          "w-full text-left px-4 py-2.5 rounded-xl flex items-center gap-3 text-sm transition",
          item.active
            ? "bg-sky-50 text-sky-600 border-l-4 border-sky-500"
            : "text-gray-700 hover:bg-gray-50",
        ].join(" ")}
      >
        <Icon size={18} className={item.active ? "text-sky-500" : "text-sky-400"} />
        <span className="font-medium">{item.label}</span>
      </button>
    );
  })}
</nav>

    </aside>
  );
}
