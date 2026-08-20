import React from "react";
import NurseLayout from "../component/layout/NurseLayout";
import { AlertTriangle, FileEdit } from "lucide-react";
import NurseEmptyState from "../components/common/NurseEmptyState";

export default function PatientAdmissionIntake() {
  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto items-center justify-center min-h-[60vh] px-4">
        <NurseEmptyState 
          icon={FileEdit}
          title="Admission Process Restricted"
          description={
            <span className="flex flex-col gap-2 items-center text-center">
              <strong className="text-rose-600">Direct patient admission is no longer permitted.</strong>
              <span>
                All patient admissions and transfers must now be assigned by the Head Nurse based on approved Doctor Requests. Please refer to the Nursing Administration for pending assignments.
              </span>
            </span>
          }
        />
      </div>
    </NurseLayout>
  );
}
