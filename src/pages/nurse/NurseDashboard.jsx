import StatCard from "../../components/common/StatCard";
import SimpleCalendar from "../../components/common/SimpleCalendar";
import NurseSidebar from "../../components/layout/NurseSidebar";
import Topbar from "../../components/layout/Topbar";

const rows = [
  { no: 15, pid: "HMS-18", name: "Nirsanth", doctor: "Dr. Thirumaran", date: "March 26, 2025", time: "09.00" },
  { no: 22, pid: "HMS-12", name: "Harikeshan", doctor: "Dr. Thirumaran", date: "March 26, 2025", time: "14.30" },
  { no: 56, pid: "HMS-9", name: "Krishnamoorthy", doctor: "Dr. Thirumaran", date: "March 26, 2025", time: "16.00" },
  { no: 45, pid: "HMS-8", name: "Raveedramoorthy", doctor: "Dr. Thirumaran", date: "March 26, 2025", time: "10.00" },
  { no: 39, pid: "HMS-2", name: "Arulanantharasa", doctor: "Dr. Thirumaran", date: "March 29, 2025", time: "09.00" },
];

export default function NurseDashboard() {
  return (
   <div className="min-h-screen bg-bgWhite flex font-poppins text-textDark">

      <NurseSidebar />

      <div className="flex-1 flex flex-col min-h-screen">
        <Topbar />

        <main className="p-6 overflow-y-auto h-[calc(100vh-64px)]">
          <div className="max-w-[1120px] mx-auto">
            {/* Top row: 4 cards + calendar */}
            <div className="grid grid-cols-12 gap-6 items-start">
              <div className="col-span-8">
                {/* ✅ gap-6 → gap-5 */}
                <div className="grid grid-cols-2 gap-5">
                  <StatCard title="Patient Under Care" value="64" />
                  <StatCard title="Pending Vital Updates" value="64" />
                  <StatCard title="Bed Occupancy Percentage" value="64" />
                  <StatCard title="Urgent Tasks or Alerts" value="64" />
                </div>
              </div>

              <div className="col-span-4">
                <SimpleCalendar />
              </div>
            </div>

            {/* Table */}
            <div className="mt-8">
              <div className="font-semibold mb-3">Upcoming Appointment Queue – Today</div>

              <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
                <div className="px-4 py-3 bg-gray-50 text-sm font-semibold grid grid-cols-12 gap-2">
                  <div className="col-span-1">No</div>
                  <div className="col-span-2">Patient ID</div>
                  <div className="col-span-3">Patient Name</div>
                  <div className="col-span-3">Doctor Name</div>
                  <div className="col-span-2">Date</div>
                  <div className="col-span-1">Time</div>
                </div>

                {/* ✅ max-h already set to 260 */}
                <div className="max-h-[260px] overflow-y-auto">
                  {rows.map((r) => (
                    <div
                      key={r.no}
                      className="px-4 py-4 text-sm grid grid-cols-12 gap-2 border-t items-center"
                    >
                      <div className="col-span-1">{r.no}</div>
                      <div className="col-span-2">{r.pid}</div>
                      <div className="col-span-3">{r.name}</div>
                      <div className="col-span-3">{r.doctor}</div>
                      <div className="col-span-2">{r.date}</div>

                      <div className="col-span-1 flex items-center justify-between gap-2">
                        <span>{r.time}</span>
                        <span className="flex items-center gap-2">
                          <button className="text-orange-500 hover:opacity-80">✎</button>
                          <button className="text-red-500 hover:opacity-80">🗑</button>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </main>
      </div>
    </div>
  );
}
