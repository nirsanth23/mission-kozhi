import React from "react";
import { ChevronRight, Pencil } from "lucide-react";
import PharmacistButton from "../components/PharmacistButton.jsx";

export default function ProfileSettings() {
  return (
    // Keep this screen ready for profile editing flow without changing navigation context.
    <div className="p-6">
      {/* Breadcrumb Header */}
      <div className="flex items-center gap-2 mb-8">
        <span className="text-2xl font-bold text-slate-400">Settings</span>
        <ChevronRight size={20} className="text-slate-400" />
        <h1 className="text-2xl font-bold text-slate-900">Profile Settings</h1>
      </div>

      <div className="bg-white rounded-[32px] shadow-card p-10">
        <div className="grid grid-cols-12 gap-10">
          
          {/* Form Fields */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                className="w-full px-4 py-3 bg-[#E8F1F9] border-none rounded-lg focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  ID <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-3 bg-[#E8F1F9] border-none rounded-lg focus:ring-2 focus:ring-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  Age <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  className="w-full px-4 py-3 bg-[#E8F1F9] border-none rounded-lg focus:ring-2 focus:ring-primary outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Address <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                className="w-full px-4 py-3 bg-[#E8F1F9] border-none rounded-lg focus:ring-2 focus:ring-primary outline-none resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                className="w-full px-4 py-3 bg-[#E8F1F9] border-none rounded-lg focus:ring-2 focus:ring-primary outline-none resize-none"
              />
            </div>
          </div>

          {/* Profile Picture Upload Section */}
          <div className="col-span-12 lg:col-span-4 flex flex-col items-center justify-start pt-6 border-l border-slate-100 pl-10">
            <div className="relative w-40 h-40 rounded-full border-4 border-blue-50 flex items-center justify-center bg-white mb-6">
              <div className="w-32 h-32 rounded-full bg-blue-50 flex items-center justify-center overflow-hidden">
                {/* SVG Placeholder matching your screenshot */}
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#0F2E6B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
            </div>
            
            <PharmacistButton variant="primary" className="bg-[#0F2E6B] font-bold hover:bg-primary">
              <Pencil size={16} />
              Change Profile
            </PharmacistButton>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-10 flex justify-end">
          <PharmacistButton variant="primary" size="lg" className="bg-[#0F2E6B] font-extrabold shadow-lg hover:bg-primary transition-all">
            Save Details
          </PharmacistButton>
        </div>
      </div>
    </div>
  );
}