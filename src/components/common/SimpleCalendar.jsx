export default function SimpleCalendar() {
  const days = Array.from({ length: 30 }, (_, i) => i + 1);

  return (
    <div className="bg-[#FFFFFF] rounded-2xl border shadow-sm p-4 font-poppins text-[#1D242E]">
      
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="font-semibold text-[15px]">April 2025</div>

        <div className="flex items-center gap-2 text-lg">
          <button className="px-2 rounded hover:bg-gray-100">‹</button>
          <button className="px-2 rounded hover:bg-gray-100">›</button>
        </div>
      </div>

      {/* Week days */}
      <div className="grid grid-cols-7 text-xs text-gray-400 mb-2">
        {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((d) => (
          <div key={d}
           onClick={() => console.log("Clicked day", d)} 
            className="text-center py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Days */}
      <div className="grid grid-cols-7 gap-1 text-sm">
        {days.map((d) => (
          <div
            key={d}
            className={`h-9 flex items-center justify-center rounded-full cursor-pointer
              ${
                d === 1
                  ? "bg-[#53B4E4] text-white font-semibold"
                  : "hover:bg-gray-100"
              }
            `}
          >
            {d}
          </div>
        ))}
      </div>
    </div>
  );
}
