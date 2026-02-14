import NurseSidebar from "./NurseSidebar";
import Topbar from "./Topbar";

export default function NurseLayout({ title, children }) {
  return (
    <div className="min-h-screen bg-[#F9F9F9] flex font-[Poppins] text-[#1D242E]">
      <NurseSidebar />

      <div className="flex-1 flex flex-col min-h-screen">
        <Topbar />

        <main className="p-6 overflow-y-auto h-[calc(100vh-64px)]">
          <div className="max-w-[1120px] mx-auto">
            {title ? <h1 className="text-3xl font-extrabold mb-6">{title}</h1> : null}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
