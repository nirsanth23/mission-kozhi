import React from "react";
import NurseLayout from "../component/layout/NurseLayout";
import { AlertTriangle, FileEdit } from "lucide-react";

export default function PatientAdmissionIntake() {
  return (
    <NurseLayout>
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-6">
          <FileEdit className="w-10 h-10 text-[#061E8A]" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-3">Admission Process Restricted</h2>
        <div className="max-w-md p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-amber-700 text-left">
            <strong>Direct patient admission is no longer permitted.</strong>
            <br />
            All patient admissions and transfers must now be assigned by the Head Nurse based on approved Doctor Requests. Please refer to the Nursing Administration for pending assignments.
          </p>
        </div>
      </div>
    </NurseLayout>
  );
}
