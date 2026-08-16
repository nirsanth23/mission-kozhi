import React from "react";
import { Outlet } from "react-router-dom";
import AdminSidebar from "./AdminSidebar";
import AdminNavbar from "./AdminNavbar";
import useStaffInactivityTimer from '../../../hooks/useStaffInactivityTimer';

const AdminLayout = () => {
  useStaffInactivityTimer(undefined, '/login');
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#F4F6F9]">
      {/* Top Navbar */}
      <AdminNavbar />

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <AdminSidebar />

        {/* Page Content */}
        <main className="flex-1 p-6 overflow-y-auto bg-[#F4F6F9]">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
