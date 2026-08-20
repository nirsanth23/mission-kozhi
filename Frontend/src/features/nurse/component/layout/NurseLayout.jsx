import React from "react";
import { useLocation, Link } from "react-router-dom";
import Navbar from "../Navbar";
import Sidebar from "../Sidebar";
import { useNurseProfile } from "../../context/NurseProfileContext";
import { canAccessNurseRoute } from "../../utils/nurseAccess";
import { AlertCircle } from "lucide-react";
import useStaffInactivityTimer from '../../../../hooks/useStaffInactivityTimer';

const NurseLayout = ({ children, sidebarVariant = "full" }) => {
  const location = useLocation();
  const { assignmentType, hasReliableContext } = useNurseProfile();
  useStaffInactivityTimer(undefined, '/login');

  const isAllowed = canAccessNurseRoute(location.pathname, assignmentType, hasReliableContext);

  return (
    <div className="h-screen bg-[#F2F4F7] overflow-hidden flex flex-col font-sans">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar variant={sidebarVariant} className="w-64" />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-[#F2F4F7]">
          {!isAllowed ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="bg-white p-8 rounded-2xl shadow-xl flex flex-col items-center max-w-md w-full">
                <div className="h-16 w-16 bg-red-100 text-red-500 flex items-center justify-center rounded-full mb-4">
                  <AlertCircle size={32} />
                </div>
                <h2 className="text-xl font-bold text-gray-800 mb-2">Not available for your assignment</h2>
                <p className="text-gray-500 mb-6 text-sm">
                  This section is not enabled for your current nurse assignment.
                </p>
                <Link to="/nurse" className="px-6 py-2.5 bg-[#061E8A] text-white rounded-xl text-sm font-semibold hover:bg-[#041B83] transition-colors">
                  Back to Dashboard
                </Link>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
};

export default NurseLayout;
