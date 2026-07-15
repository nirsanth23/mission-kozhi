import React from "react";
import NurseLayout from "../component/layout/NurseLayout";
import { AlertTriangle, UserPlus } from "lucide-react";

export default function WardInchargeInpatientRegistration() {
  return (
    <NurseLayout>
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-6">
          <UserPlus className="w-10 h-10 text-[#061E8A]" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-3">Admission Assignment Restricted</h2>
        <div className="max-w-md p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-amber-700 text-left">
            <strong>Patient admission is handled by Head Nurse after doctor request.</strong>
            <br />
            As a Ward In-charge, you can manage patients once they have been officially assigned to your ward by the nursing administration.
          </p>
        </div>
      </div>
    </NurseLayout>
  );
}
