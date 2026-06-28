import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    Users,
    Stethoscope,
    FlaskConical,
    Pill,
    ChevronRight,
    BedDouble,
    ClipboardList,
    TriangleAlert,
    UserRound,
    UserPlus,
    DollarSign,
    TrendingUp,
    MoreVertical,
    AlertCircle,
    CheckCircle2,
    Clock,
    Activity,
} from "lucide-react";
import { getDoctors } from "../services/doctorService";
import {
    getAllNurses,
    getAllReceptionists,
    getAllLabTechnicians,
    getAllPharmacists,
    getAllBeds,
    getAllReports,
    getAllInpatients,
    getLabDashboardStats,
} from "../../../services/adminService";
import { useMedicines } from "../../pharmacist/context/MedicineContext.jsx";

/* ── Inject Poppins once ── */
if (!document.getElementById("poppins-font")) {
    const link = document.createElement("link");
    link.id = "poppins-font";
    link.rel = "stylesheet";
    link.href =
        "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(link);
}

/* ═══════════════════════════════════════════
   Inline Resource Utilization Chart Card
 ═══════════════════════════════════════════ */
function ResourceUtilizationChart() {
    const pts = [60, 65, 105, 95, 120, 115, 140];
    const W = 320, H = 100;
    const max = 160, min = 40;
    const norm = (v) => H - ((v - min) / (max - min)) * (H * 0.75) - H * 0.1;
    const coords = pts.map((v, i) => ({ x: (i / (pts.length - 1)) * W, y: norm(v) }));
    const linePath = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const areaPath = linePath + ` L${W},${H} L0,${H} Z`;
    const peakI = 4;
    const px = coords[peakI].x, py = coords[peakI].y;

    return (
        <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-6">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-extrabold text-slate-800 text-sm">Resource Utilization</h3>
                <select className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-600 outline-none cursor-pointer">
                    <option>Last 24 Hours</option>
                    <option>Last 7 Days</option>
                    <option>Last 30 Days</option>
                </select>
            </div>

            <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block", overflow: "visible" }}>
                <defs>
                    <linearGradient id="resourceGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#061E8A" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#061E8A" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <path d={areaPath} fill="url(#resourceGrad)" />
                <path d={linePath} fill="none" stroke="#061E8A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                {coords.map((c, i) => (
                    <circle key={i} cx={c.x} cy={c.y} r={i === peakI ? 5 : 3} fill={i === peakI ? "#061E8A" : "#ffffff"} stroke="#061E8A" strokeWidth={2} />
                ))}
            </svg>

            <div className="flex justify-between mt-3 pt-2 border-t border-slate-50 text-[10px] font-bold text-slate-400">
                {["01 May", "05 May", "10 May", "15 May", "20 May", "25 May", "31 May"].map((l) => (
                    <span key={l}>{l}</span>
                ))}
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════
   AdminDashboard Main Component
 ═══════════════════════════════════════════ */
export default function AdminDashboard() {
    const { medicines } = useMedicines();
    const [staffCounts, setStaffCounts] = useState({
        doctors: 0,
        nurses: 0,
        receptionists: 0,
        labTechnicians: 0,
        pharmacists: 0,
    });
    const [operationalCounts, setOperationalCounts] = useState({
        currentInpatients: 0,
        pendingLabReports: 0,
        vacantBeds: 0,
    });
    const [alerts, setAlerts] = useState([
        {
            id: 1,
            title: "Blood Bank: Type O- critically low",
            message: "Emergency supply required for Trauma Ward.",
            severity: "critical",
            acknowledged: false,
        },
        {
            id: 2,
            title: "OT Room 4: HVAC Maintenance Required",
            message: "Temperature variance detected (+2.4°C).",
            severity: "warning",
            acknowledged: false,
        },
    ]);

    const activeAlertsCount = useMemo(
        () => alerts.filter((a) => !a.acknowledged).length,
        [alerts]
    );

    const handleAcknowledgeAlert = (id) => {
        setAlerts((prev) =>
            prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a))
        );
    };

    useEffect(() => {
        let active = true;

        const readSettledData = (result, fallback) =>
            result?.status === "fulfilled" ? result.value : fallback;

        async function fetchCounts() {
            const [
                doctorsResult,
                nursesResult,
                receptionistsResult,
                labTechniciansResult,
                pharmacistsResult,
                inpatientsResult,
                labDashboardResult,
                bedsResult,
                reportsResult,
            ] = await Promise.allSettled([
                getDoctors(),
                getAllNurses(),
                getAllReceptionists(),
                getAllLabTechnicians(),
                getAllPharmacists(),
                getAllInpatients(),
                getLabDashboardStats(),
                getAllBeds(),
                getAllReports(),
            ]);

            if (!active) return;

            const doctors = readSettledData(doctorsResult, []);
            const nurses = readSettledData(nursesResult, []);
            const receptionists = readSettledData(receptionistsResult, []);
            const labTechnicians = readSettledData(labTechniciansResult, []);
            const pharmacists = readSettledData(pharmacistsResult, []);
            const inpatients = readSettledData(inpatientsResult, []);
            const labDashboard = readSettledData(labDashboardResult, null);
            const beds = readSettledData(bedsResult, []);
            const reports = readSettledData(reportsResult, []);

            setStaffCounts({
                doctors: Array.isArray(doctors) ? doctors.length : 0,
                nurses: Array.isArray(nurses) ? nurses.length : 0,
                receptionists: Array.isArray(receptionists) ? receptionists.length : 0,
                labTechnicians: Array.isArray(labTechnicians) ? labTechnicians.length : 0,
                pharmacists: Array.isArray(pharmacists) ? pharmacists.length : 0,
            });

            const pendingLabFromDashboard = Number(labDashboard?.pendingTests);
            const pendingLabFallback = Array.isArray(reports) ? reports.length : 0;

            const vacantBeds = Array.isArray(beds)
                ? beds.filter((bed) => String(bed?.status || "").toLowerCase() === "available").length
                : 0;

            setOperationalCounts({
                currentInpatients: Array.isArray(inpatients) ? inpatients.length : 0,
                pendingLabReports: Number.isFinite(pendingLabFromDashboard)
                    ? pendingLabFromDashboard
                    : pendingLabFallback,
                vacantBeds,
            });
        }

        fetchCounts();

        return () => {
            active = false;
        };
    }, []);

    const totalStaffCount = useMemo(() => {
        return (
            staffCounts.doctors +
            staffCounts.nurses +
            staffCounts.receptionists +
            staffCounts.labTechnicians +
            staffCounts.pharmacists
        );
    }, [staffCounts]);

    const departmentPerformances = [
        { name: "Emergency Department", inOut: "14 / 82", physicians: "8 Active", waitTime: "24m", badgeBg: "bg-red-50 text-red-600 border border-red-100" },
        { name: "Cardiology Unit", inOut: "22 / 18", physicians: "5 Active", waitTime: "12m", badgeBg: "bg-slate-100 text-slate-600" },
        { name: "Neurology Centre", inOut: "31 / 12", physicians: "4 Active", waitTime: "18m", badgeBg: "bg-slate-100 text-slate-600" },
        { name: "Orthopedics", inOut: "18 / 44", physicians: "6 Active", waitTime: "8m", badgeBg: "bg-emerald-50 text-emerald-600 border border-emerald-100" },
        { name: "ICU / Intensive Care", inOut: "12 / 0", physicians: "12 Active", waitTime: "2m", badgeBg: "bg-emerald-50 text-emerald-600 border border-emerald-100" },
    ];

    return (
        <div style={{ fontFamily: "'Poppins', sans-serif" }} className="space-y-6">
            {/* Top Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight">Dashboard</h1>
                    <p className="text-sm font-medium text-slate-400 mt-0.5">Welcome back! Here's what's happening today across the hospital.</p>
                </div>

                <Link
                    to="/admin/add-user"
                    className="flex items-center gap-2 bg-[#061E8A] text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-lg shadow-[#061E8A]/15 hover:bg-[#04155f] transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer w-fit"
                >
                    <UserPlus size={16} />
                    <span>Add User Role</span>
                </Link>
            </div>

            {/* ── SECTION 1: TOP 4 METRIC CARDS ── */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                {/* Card 1: TOTAL ADMISSIONS */}
                <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-6 flex flex-col justify-between relative overflow-hidden group hover:border-blue-200 transition-all">
                    <div>
                        <div className="flex justify-between items-start mb-3">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">TOTAL ADMISSIONS</span>
                            <div className="p-2 bg-blue-50 text-[#061E8A] rounded-xl"><UserPlus size={18} /></div>
                        </div>
                        <p className="text-3xl font-black text-slate-800 tracking-tight">1,284</p>
                    </div>
                    <div className="mt-4">
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-[#061E8A] h-full rounded-full w-[72%]" />
                        </div>
                    </div>
                </div>

                {/* Card 2: BED OCCUPANCY */}
                <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-6 flex flex-col justify-between relative overflow-hidden group hover:border-emerald-200 transition-all">
                    <div>
                        <div className="flex justify-between items-start mb-3">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">BED OCCUPANCY</span>
                            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><BedDouble size={18} /></div>
                        </div>
                        <p className="text-3xl font-black text-slate-800 tracking-tight">84.2%</p>
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-2">
                        {operationalCounts.vacantBeds || 42} beds remaining
                    </p>
                </div>

                {/* Card 3: DAILY REVENUE */}
                <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-6 flex flex-col justify-between relative overflow-hidden group hover:border-emerald-200 transition-all">
                    <div>
                        <div className="flex justify-between items-start mb-3">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">DAILY REVENUE</span>
                            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><DollarSign size={18} /></div>
                        </div>
                        <p className="text-3xl font-black text-slate-800 tracking-tight">$42.5k</p>
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-2">Target: $40,000</p>
                </div>

                {/* Card 4: PENDING LAB REPORTS */}
                <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-6 flex flex-col justify-between relative overflow-hidden group hover:border-purple-200 transition-all">
                    <div>
                        <div className="flex justify-between items-start mb-2">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">PENDING LAB REPORTS</span>
                            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl"><FlaskConical size={18} /></div>
                        </div>
                        <div className="flex items-baseline gap-4 mt-2">
                            <div>
                                <span className="text-2xl font-black text-red-500 block leading-none">12</span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Urgent</span>
                            </div>
                            <div className="h-6 w-px bg-slate-100" />
                            <div>
                                <span className="text-2xl font-black text-[#061E8A] block leading-none">{operationalCounts.pendingLabReports || 48}</span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Routine</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── SECTION 2: ALERTS & LIVE RESOURCE STATUS ── */}
            <div className="grid grid-cols-12 gap-6">
                {/* Critical System Alerts (Col 7) */}
                <div className="col-span-12 lg:col-span-7 bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-50">
                            <div className="flex items-center gap-2">
                                <TriangleAlert size={18} className="text-red-500" />
                                <h3 className="font-extrabold text-slate-800 text-sm">Critical System Alerts</h3>
                            </div>
                            <span className="bg-red-600 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                                {activeAlertsCount} ACTIVE
                            </span>
                        </div>

                        <div className="space-y-3">
                            {alerts.map((alert) => (
                                <div
                                    key={alert.id}
                                    className={`p-4 rounded-xl border flex items-start justify-between gap-4 transition-all ${alert.acknowledged
                                        ? "bg-slate-50 border-slate-100 opacity-60"
                                        : alert.severity === "critical"
                                            ? "bg-red-50/40 border-red-100"
                                            : "bg-amber-50/40 border-amber-100"
                                        }`}
                                >
                                    <div className="flex items-start gap-3">
                                        <div
                                            className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${alert.acknowledged
                                                ? "bg-slate-300"
                                                : alert.severity === "critical"
                                                    ? "bg-red-500 animate-pulse"
                                                    : "bg-amber-500"
                                                }`}
                                        />
                                        <div>
                                            <p className="text-xs font-extrabold text-slate-800">{alert.title}</p>
                                            <p className="text-xs font-semibold text-slate-500 mt-0.5">{alert.message}</p>
                                        </div>
                                    </div>
                                    {!alert.acknowledged && (
                                        <button
                                            onClick={() => handleAcknowledgeAlert(alert.id)}
                                            className="text-xs font-bold text-[#061E8A] hover:underline shrink-0 cursor-pointer pt-0.5"
                                        >
                                            Acknowledge
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Live Resource Status (Col 5) */}
                <div className="col-span-12 lg:col-span-5 bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col justify-between">
                    <div>
                        <h3 className="font-extrabold text-slate-400 text-[11px] uppercase tracking-wider mb-5">LIVE RESOURCE STATUS</h3>

                        <div className="space-y-6">
                            {/* On-duty Staff */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-xs font-bold text-slate-700">On-duty Staff</span>
                                    <span className="text-lg font-black text-[#061E8A]">{totalStaffCount || 142}</span>
                                </div>
                                <div className="flex gap-1.5 h-2 w-full rounded-full overflow-hidden bg-slate-100">
                                    <div className="bg-[#061E8A] w-[40%] rounded-l-full" />
                                    <div className="bg-[#4FC3F7] w-[35%]" />
                                    <div className="bg-slate-200 w-[25%] rounded-r-full" />
                                </div>
                            </div>

                            {/* Active Lab Tests */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-xs font-bold text-slate-700">Active Lab Tests</span>
                                    <span className="text-lg font-black text-emerald-600">38</span>
                                </div>
                                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                    <div className="bg-emerald-600 h-full rounded-full w-[65%]" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── SECTION 3: RESOURCE UTILIZATION CHART & DEPARTMENT PERFORMANCE TABLE ── */}
            <div className="grid grid-cols-12 gap-6">
                {/* Resource Utilization (Col 5) */}
                <div className="col-span-12 lg:col-span-5">
                    <ResourceUtilizationChart />
                </div>

                {/* Department Performance (Col 7) */}
                <div className="col-span-12 lg:col-span-7 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col justify-between">
                    <div>
                        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="font-extrabold text-slate-800 text-sm">Department Performance</h3>
                            <button className="text-slate-400 hover:text-slate-600 cursor-pointer"><MoreVertical size={16} /></button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-xs text-left">
                                <thead className="bg-[#061E8A] text-white font-extrabold text-[10px] uppercase tracking-wider">
                                    <tr>
                                        <th className="py-3.5 px-6">DEPARTMENT NAME</th>
                                        <th className="py-3.5 px-6">IN/OUT PATIENTS</th>
                                        <th className="py-3.5 px-6">PHYSICIANS</th>
                                        <th className="py-3.5 px-6 text-right">AVG WAIT TIME</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                                    {departmentPerformances.map((dept, idx) => (
                                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="py-3.5 px-6 text-[#061E8A] font-extrabold">{dept.name}</td>
                                            <td className="py-3.5 px-6 text-slate-600">{dept.inOut}</td>
                                            <td className="py-3.5 px-6 text-slate-500 font-semibold">{dept.physicians}</td>
                                            <td className="py-3.5 px-6 text-right">
                                                <span className={`inline-block text-[10px] font-black px-2.5 py-0.5 rounded-md ${dept.badgeBg}`}>
                                                    {dept.waitTime}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
