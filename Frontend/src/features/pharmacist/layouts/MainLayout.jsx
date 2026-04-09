import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";
import Topbar from "../components/Topbar.jsx";

export default function MainLayout() {
  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      {/* TOP BAR — full width */}
      <Topbar />

      <div className="flex">
        {/* SIDEBAR — fixed left */}
        <Sidebar />

        {/* MAIN CONTENT — pushed right by sidebar width */}
        <main className="flex-1 ml-[280px] pt-20 px-10 pb-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
