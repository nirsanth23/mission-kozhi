import React from "react";
import Navbar from "../Navbar";
import Sidebar from "../Sidebar";

const NurseLayout = ({ children, sidebarVariant = "full" }) => {
  return (
    <div className="h-screen bg-[#F1F5F9] overflow-hidden flex flex-col font-sans">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar variant={sidebarVariant} className="w-64" />
        <main className="flex-1 overflow-y-auto p-6 bg-[#F8FAFC]">
          {children}
        </main>
      </div>
    </div>
  );
};

export default NurseLayout;
