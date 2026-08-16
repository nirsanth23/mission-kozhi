import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";
import Topbar from "../components/Topbar.jsx";
import useStaffInactivityTimer from '../../../hooks/useStaffInactivityTimer';

export default function MainLayout() {
  useStaffInactivityTimer(undefined, '/login');
  return (
    // Keep shared shell here so pharmacist pages stay consistent without repeating layout code.
    <div className="min-h-screen bg-[#E6E8EB80]">
      {/* TOP BAR — full width */}
      <Topbar />

      <div className="flex">
        {/* SIDEBAR — fixed left */}
        <Sidebar />

        {/* MAIN CONTENT — pushed right by sidebar width */}
        <main className="flex-1 ml-[240px]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
