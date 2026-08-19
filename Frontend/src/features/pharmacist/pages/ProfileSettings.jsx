import React from "react";
import { ChevronRight, Pencil, User, Camera } from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs.jsx";

export default function ProfileSettings() {
  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-800";
  const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";
  const buttonCls = "flex items-center gap-2 bg-[#061E8A] hover:bg-[#04155f] text-white px-5 py-2.5 rounded-lg text-xs font-bold shadow-md shadow-blue-900/10 hover:shadow-lg transition-all cursor-pointer";

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8 text-left">
      {/* BREADCRUMB HEADER NAV */}
      <div className="max-w-5xl">
        <Breadcrumbs
          items={[
            { label: "Settings", to: "/settings" },
            { label: "Profile Settings" },
          ]}
        />
      </div>

      {/* HEADER SECTION */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#061E8A] tracking-tight">Profile Settings</h1>
          <p className="text-slate-500 mt-1 font-medium text-sm">
            Manage your personal hospital account profile details.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 max-w-5xl">
        <div className="grid grid-cols-12 gap-8">
          
          {/* Form Fields */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            <div>
              <label className={labelCls}>
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                className={inputCls}
                placeholder="Enter full name"
              />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className={labelCls}>
                  ID <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  className={inputCls}
                  placeholder="Enter user ID"
                />
              </div>
              <div>
                <label className={labelCls}>
                  Age <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  className={inputCls}
                  placeholder="Enter age"
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>
                Address <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                className={`${inputCls} resize-none`}
                placeholder="Enter street address details"
              />
            </div>

            <div>
              <label className={labelCls}>
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                className={`${inputCls} resize-none`}
                placeholder="Enter a brief professional bio or notes"
              />
            </div>
          </div>

          {/* Profile Picture Upload Section */}
          <div className="col-span-12 lg:col-span-4 flex flex-col items-center justify-start pt-6 border-l border-slate-100 pl-8">
            <div className="relative w-40 h-40 rounded-full border-4 border-blue-50 flex items-center justify-center bg-white mb-6">
              <div className="w-32 h-32 rounded-full bg-blue-50 flex items-center justify-center overflow-hidden">
                <User size={48} className="text-slate-300" />
              </div>
            </div>
            
            <button className={buttonCls}>
              <Camera size={14} />
              Change Profile
            </button>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-8 flex justify-end">
          <button className={buttonCls}>
            Save Details
          </button>
        </div>
      </div>
    </div>
  );
}
