import React from "react";
import { Link } from "react-router-dom";
import { UserPlus } from "lucide-react";

const AdminDashboard = () => {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="text-[24px] font-bold text-gray-900">Dashboard</h1>
          <p className="text-[14px] text-gray-500">Welcome to the Admin Dashboard. Select a menu item from the sidebar.</p>
        </div>

        <Link
          to="/admin/add-user"
          className="flex items-center gap-2 bg-[#4FC3F7] text-white px-5 py-2.5 rounded-full text-[14px] font-medium shadow-sm hover:bg-[#39B0E6] hover:shadow-md transition-all active:scale-95"
        >
          <UserPlus size={16} />
          Add User Role
        </Link>
      </div>

      {/* Placeholder stats */}
      <div className="grid grid-cols-4 gap-4 mt-6">
        {[
          { label: "Doctors", value: "345", color: "#4FC3F7" },
          { label: "Nurses", value: "194", color: "#81C784" },
          { label: "Patients", value: "143", color: "#FFB74D" },
          { label: "Lab Technicians", value: "87", color: "#E57373" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col items-center"
          >
            <span className="text-[24px] font-bold" style={{ color: stat.color }}>
              {stat.value}
            </span>
            <span className="text-[14px] text-gray-500 mt-1">{stat.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
