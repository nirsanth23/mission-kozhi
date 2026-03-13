import React from "react";
import { Link } from "react-router-dom";
import { Users } from "lucide-react";

export default function Settings() {
  return (
    <div className="p-6">
      <h1 className="text-3xl font-extrabold text-slate-900 mb-8">Settings</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          to="/settings/profile"
          className="group flex flex-col items-start p-8 bg-white rounded-[32px] shadow-card transition-all hover:shadow-lg border border-transparent hover:border-primary/10"
        >
          <div className="p-3 bg-blue-50 rounded-2xl mb-4 group-hover:scale-110 transition-transform">
            <Users className="text-primary" size={28} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Profile Settings</h2>
          <p className="text-sm font-medium text-slate-500 leading-relaxed">
            Update user details, logo, address, contact info
          </p>
        </Link>
      </div>
    </div>
  );
}