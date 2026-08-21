import React from "react";
import NurseLayout from "../component/layout/NurseLayout";
import { AlertTriangle, UserPlus } from "lucide-react";
import NurseEmptyState from "../components/common/NurseEmptyState";

export default function WardInchargeInpatientRegistration() {
  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto items-center justify-center min-h-[60vh] px-4">
        <NurseEmptyState 
          icon={UserPlus}
          title="Admission Assignment Restricted"
          description={
            <span className="flex flex-col gap-2 items-center text-center">
              <strong className="text-amber-600">Patient admission is handled by Head Nurse after doctor request.</strong>
              <span>
                As a Ward In-charge, you can manage patients once they have been officially assigned to your ward by the nursing administration.
              </span>
            </span>
          }
        />
      </div>
    </NurseLayout>
  );
}
