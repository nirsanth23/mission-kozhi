import { useState, useRef } from "react";
import { User, Shield, CheckCircle } from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import { useNurseProfile } from "../context/NurseProfileContext";

export default function HeadNurseSettings() {
  const { profile } = useNurseProfile();

  // Head Nurse Settings are currently read-only to emphasize their administrative role
  // in the actual DB/API flow, the Head Nurse role is assigned by HR or super admin.
  return (
    <NurseLayout title="Settings">
      <div className="max-w-4xl mx-auto py-8">
        <h1 className="text-3xl font-black text-[#041B83] mb-6">Account Settings</h1>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
          <div className="flex flex-col-reverse lg:flex-row gap-10">
            {/* Left Column: Form Info */}
            <div className="flex-1 space-y-6">
              
              <div>
                <h3 className="text-sm font-black text-gray-400 tracking-widest uppercase mb-4">Professional Profile</h3>
                
                <div className="grid grid-cols-2 gap-5 mb-5">
                  <Field label="Full Name">
                    <div className="font-semibold text-gray-800 bg-gray-50 px-4 py-2.5 rounded-lg border border-gray-200">{profile.name}</div>
                  </Field>
                  <Field label="Employee ID">
                    <div className="font-semibold text-gray-500 bg-gray-50 px-4 py-2.5 rounded-lg border border-gray-200">{profile.nurseId}</div>
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-5 mb-5">
                  <Field label="Department">
                    <div className="font-semibold text-gray-800 bg-gray-50 px-4 py-2.5 rounded-lg border border-gray-200">Nursing Administration</div>
                  </Field>
                  <Field label="Role Designation">
                    <div className="font-semibold text-[#061E8A] bg-blue-50 px-4 py-2.5 rounded-lg border border-blue-100 flex items-center gap-2">
                      <Shield size={16} /> Head Nurse
                    </div>
                  </Field>
                </div>

                <Field label="Email Contact">
                  <div className="font-semibold text-gray-800 bg-gray-50 px-4 py-2.5 rounded-lg border border-gray-200">{profile.email || "Not Provided"}</div>
                </Field>
              </div>

              <div className="h-px bg-gray-100 my-6"></div>

              <div>
                <h3 className="text-sm font-black text-gray-400 tracking-widest uppercase mb-4">Notification Preferences</h3>
                <div className="space-y-3">
                  <label className="flex items-center justify-between p-4 rounded-xl border border-gray-200 bg-gray-50 cursor-not-allowed opacity-70">
                    <div>
                      <div className="font-bold text-gray-800">Critical Staffing Alerts</div>
                      <div className="text-xs text-gray-500">Receive alerts when wards have 0 assigned staff</div>
                    </div>
                    <div className="w-10 h-5 bg-[#061E8A] rounded-full relative">
                      <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full"></div>
                    </div>
                  </label>

                  <label className="flex items-center justify-between p-4 rounded-xl border border-gray-200 bg-gray-50 cursor-not-allowed opacity-70">
                    <div>
                      <div className="font-bold text-gray-800">Missing In-charge Alerts</div>
                      <div className="text-xs text-gray-500">Receive alerts when active shifts lack an in-charge nurse</div>
                    </div>
                    <div className="w-10 h-5 bg-[#061E8A] rounded-full relative">
                      <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full"></div>
                    </div>
                  </label>
                </div>
                <p className="text-[10px] text-gray-400 font-semibold mt-3 flex items-center gap-1.5 uppercase tracking-wider">
                  <CheckCircle size={12} /> Preferences are centrally managed by system administrators.
                </p>
              </div>

            </div>

            {/* Right Column: Profile Picture */}
            <div className="w-full lg:w-64 flex flex-col items-center pt-4 border-l border-gray-100 pl-8">
              <div className="relative mb-5">
                <div className="w-36 h-36 rounded-full bg-gray-100 flex items-center justify-center border-4 border-white shadow-md overflow-hidden ring-4 ring-blue-50">
                  {profile.imageUrl ? (
                    <img src={profile.imageUrl} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <User size={56} className="text-blue-900/20" />
                  )}
                </div>
              </div>

              <div className="text-center mt-2">
                <div className="font-black text-gray-900 text-lg">{profile.name}</div>
                <div className="text-xs font-bold text-[#061E8A] bg-blue-50 px-3 py-1 rounded-full mt-2 inline-block uppercase tracking-wider">
                  Nursing Administration
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <div className="text-xs font-black tracking-wider text-gray-400 uppercase mb-1.5">
        {label}
      </div>
      {children}
    </div>
  );
}
