import React from "react";
import { Outlet } from "react-router-dom";
import AdminSidebar from "../components/AdminSidebar";
import AdminNavbar from "../components/AdminNavbar";

const AdminLayout = () => {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F0F4F8]">
      {/* Top Navbar */}
      <AdminNavbar />

      {/* Main Content Area */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Sidebar */}
        <AdminSidebar />

        {/* Page Content */}
        <main className="flex-1 min-h-0 overflow-hidden p-5">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
