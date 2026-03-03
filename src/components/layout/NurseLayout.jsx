import React from 'react';
import NurseSidebar from "./NurseSidebar";
import Topbar from "./Topbar";

const NurseLayout = ({ children, title }) => {
  return (
    <div className="flex flex-col h-screen bg-[#F9F9F9] font-[Poppins]">
      <Topbar />
      <div className="flex flex-1 overflow-hidden">
        <NurseSidebar />
        <div className="flex-1 overflow-auto bg-[#F9F9F9]">
          <div className="px-8 py-6 max-w-[1200px] mx-auto">
            {title && <h1 className="text-2xl font-bold mb-6 text-[#1D242E]">{title}</h1>}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export default NurseLayout; // <--- INTHA LINE THAAN MISSING!