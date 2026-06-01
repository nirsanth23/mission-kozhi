import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";
import Topbar from "../components/Topbar.jsx";

export default function MainLayout() {
  return (
    // Keep shared shell here so pharmacist pages stay consistent without repeating layout code.
    <div className="min-h-screen bg-[#E6E8EB80]">
      {/* TOP BAR — full width */}
      <Topbar />

      <div className="flex">
        {/* SIDEBAR — fixed left */}
        <Sidebar />

        {/* MAIN CONTENT — pushed right by sidebar width */}
        <main className="flex-1 ml-[280px] pt-12 px-10 pb-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
