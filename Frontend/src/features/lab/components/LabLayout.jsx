import React from "react";
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import useStaffInactivityTimer from '../../../hooks/useStaffInactivityTimer';

/**
 * LabLayout — persistent shell for all lab portal pages.
 *
 * Navbar and Sidebar are mounted exactly once at this level and stay alive
 * across every sidebar navigation, eliminating the profile-picture / name
 * "loading flash" that occurred when each individual page re-mounted its own
 * copies of those components on every route change.
 *
 * Each page component is responsible for rendering its own content wrapper
 * (flex-1 overflow-auto) so the Outlet here sits directly inside the flex row.
 */
const LabLayout = () => {
  useStaffInactivityTimer(undefined, '/login');
  return (
    <div className="flex flex-col h-screen bg-[#F8F9FB] font-['Poppins',sans-serif]">
      <Navbar />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        {/* Each child page provides its own flex-1 overflow-auto content div */}
        <Outlet />
      </div>
    </div>
  );
};

export default LabLayout;
