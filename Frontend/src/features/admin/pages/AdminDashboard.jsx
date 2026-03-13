import React, { useState } from "react";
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
} from "lucide-react";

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
   Inline CalendarCard
 ═══════════════════════════════════════════ */
function CalendarCard() {
    const [cur, setCur] = useState({ month: 4, year: 2025 });
    const MONTHS = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December",
    ];
    const daysInMonth = new Date(cur.year, cur.month, 0).getDate();
    const firstDay = new Date(cur.year, cur.month - 1, 1).getDay();
    const todayNum = cur.month === 4 && cur.year === 2025 ? 20 : -1;

    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);

    const prev = () =>
        setCur((p) =>
            p.month === 1 ? { month: 12, year: p.year - 1 } : { month: p.month - 1, year: p.year }
        );
    const next = () =>
        setCur((p) =>
            p.month === 12 ? { month: 1, year: p.year + 1 } : { month: p.month + 1, year: p.year }
        );

    return (
        <div className="rounded-2xl bg-white shadow-card p-5">
            <div className="flex items-center justify-between mb-4">
                <span className="font-semibold text-sm text-slate-900">
                    {MONTHS[cur.month - 1]} {cur.year}{" "}
                    <span className="text-primary ml-1">›</span>
                </span>
                <div className="flex gap-1">
                    <button onClick={prev} className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:bg-slate-100 text-sm">‹</button>
                    <button onClick={next} className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:bg-slate-100 text-sm">›</button>
                </div>
            </div>

            <div className="grid grid-cols-7 mb-1">
                {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                    <div key={d} className="text-center text-[10px] font-semibold text-slate-400 pb-1">{d}</div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-y-0.5">
                {cells.map((day, i) => (
                    <div
                        key={i}
                        className={[
                            "flex items-center justify-center h-7 w-7 mx-auto rounded-full text-xs select-none",
                            day === todayNum
                                ? "bg-primary text-white font-bold"
                                : day
                                    ? "text-slate-700 hover:bg-slate-100 cursor-pointer"
                                    : "",
                        ].join(" ")}
                    >
                        {day ?? ""}
                    </div>
                ))}
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════
   Inline PatientChartCard
 ═══════════════════════════════════════════ */
function PatientChartCard() {
    const pts = [30, 50, 65, 85, 110, 92, 72, 105, 88, 62, 78, 95, 82, 68];
    const W = 260, H = 80;
    const max = Math.max(...pts), min = Math.min(...pts);
    const norm = (v) => H - ((v - min) / (max - min)) * (H * 0.8) - H * 0.1;
    const coords = pts.map((v, i) => ({ x: (i / (pts.length - 1)) * W, y: norm(v) }));
    const linePath = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const areaPath = linePath + ` L${W},${H} L0,${H} Z`;
    const peakI = pts.indexOf(max);
    const px = coords[peakI].x, py = coords[peakI].y;

    return (
        <div className="rounded-2xl bg-white shadow-card p-5">
            <div className="flex justify-between items-start mb-3">
                <p className="text-xs text-slate-500">
                    Last Week Patients:{" "}
                    <span className="font-semibold text-slate-800">17,896</span>
                </p>
                <p className="text-[10px] text-slate-400 text-right leading-relaxed">
                    7 days ▾<br />12.09.2025 – 19.09.2025
                </p>
            </div>

            <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block", overflow: "visible" }}>
                <defs>
                    <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#29B6F6" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#29B6F6" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <path d={areaPath} fill="url(#chartGrad)" />
                <path d={linePath} fill="none" stroke="#29B6F6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={px} cy={py} r={4} fill="#29B6F6" />
                <rect x={px - 22} y={py - 22} width={44} height={16} rx={4} fill="#1e293b" />
                <text x={px} y={py - 9} textAnchor="middle" fill="#fff" fontSize="9" fontWeight="600" fontFamily="Poppins, sans-serif">
                    2,212
                </text>
            </svg>

            <div className="flex justify-between mt-2">
                {["M-14", "T-15", "W-16", "T-17", "F-18", "S-19", "S-20"].map((l) => (
                    <span key={l} className="text-[9px] text-slate-400">{l}</span>
                ))}
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════
   AdminDashboard
 ═══════════════════════════════════════════ */
export default function AdminDashboard() {
    const cards = [
        { title: "345", subtitle: "Doctors", icon: Stethoscope, to: "/admin/management/doctors", iconBg: "bg-[#E8F6FD]", iconColor: "text-primary" },
        { title: "784", subtitle: "Nurses", icon: Users, to: "/admin/management/nurses", iconBg: "bg-[#E8F6FD]", iconColor: "text-primary" },
        { title: "19", subtitle: "Receptionists", icon: UserRound, to: "/admin/management/receptionists", iconBg: "bg-[#E8F6FD]", iconColor: "text-primary" },
        { title: "143", subtitle: "Lab Technicians", icon: FlaskConical, to: "/admin/management/lab-technicians", iconBg: "bg-[#E8F6FD]", iconColor: "text-primary" },
        { title: "67", subtitle: "Pharmacists", icon: Pill, to: "/admin/management/pharmacists", iconBg: "bg-[#E8F6FD]", iconColor: "text-primary" },
    ];

    const metrics = [
        { label: "Current Inpatients", value: "45", icon: BedDouble, iconBg: "bg-[#E8F6FD]", iconColor: "text-primary" },
        { label: "Pending Lab Reports", value: "12", icon: ClipboardList, iconBg: "bg-[#E8F6FD]", iconColor: "text-primary" },
        { label: "Medicine Stock-Outs", value: "04", icon: TriangleAlert, iconBg: "bg-[#FDECEC]", iconColor: "text-[#E74C3C]" },
        { label: "Vacant Beds", value: "23", icon: BedDouble, iconBg: "bg-[#E8F6FD]", iconColor: "text-primary" },
    ];

    const rows = [
        { pid: 1, name: "Kumar", nic: "200225600153", mobile: "0750937666" },
        { pid: 2, name: "Vetri", nic: "20034567658", mobile: "0750937666" },
        { pid: 3, name: "Ravi", nic: "199812345678", mobile: "0771234567" },
        { pid: 4, name: "Priya", nic: "200112987654", mobile: "0762345678" },
        { pid: 5, name: "Anand", nic: "199511223344", mobile: "0780011223" },
    ];

    const tableCols = [
        { key: "pid", label: "Patient ID" },
        { key: "name", label: "Name" },
        { key: "nic", label: "NIC" },
        { key: "mobile", label: "Mobile Number" },
    ];

    return (
        <div style={{ fontFamily: "'Poppins', sans-serif" }}>
            <div className="flex items-center justify-between mb-5">
                <div>
                    <h1 className="text-[26px] font-extrabold text-slate-900 mb-1">Dashboard</h1>
                    <p className="text-sm text-slate-400">Welcome back! Here's what's happening today.</p>
                </div>

                <Link
                    to="/admin/add-user"
                    className="flex items-center gap-2 bg-[#4FC3F7] text-white px-5 py-2.5 rounded-full text-[14px] font-medium shadow-sm hover:bg-[#39B0E6] hover:shadow-md transition-all active:scale-95"
                >
                    <UserPlus size={16} />
                    Add User Role
                </Link>
            </div>

            {/* ── Stat Cards (5 columns) ── */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
                {cards.map((c) => {
                    const Icon = c.icon;
                    return (
                        <Link
                            key={c.subtitle}
                            to={c.to}
                            className="rounded-2xl bg-white shadow-card p-5 transition hover:-translate-y-[2px] hover:shadow-md"
                        >
                            <div className="flex items-start justify-between">
                                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${c.iconBg}`}>
                                    <Icon size={20} className={c.iconColor} />
                                </div>
                                <ChevronRight size={16} className="text-slate-300" />
                            </div>
                            <div className="mt-4">
                                <p className="text-2xl font-extrabold text-slate-900">{c.title}</p>
                                <p className="mt-0.5 text-xs font-medium text-slate-500">{c.subtitle}</p>
                            </div>
                        </Link>
                    );
                })}
            </div>

            {/* ── Main content grid ── */}
            <div className="mt-5 grid grid-cols-12 gap-5 items-start">

                {/* Left column */}
                <div className="col-span-12 xl:col-span-8 space-y-5">

                    {/* Metric 2×2 */}
                    <div className="grid grid-cols-2 gap-4">
                        {metrics.map((m) => {
                            const Icon = m.icon;
                            return (
                                <div key={m.label} className="rounded-2xl bg-white shadow-card p-6">
                                    <div className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${m.iconBg} mb-3`}>
                                        <Icon size={18} className={m.iconColor} />
                                    </div>
                                    <p className="text-sm font-medium text-slate-500">{m.label}</p>
                                    <p className="text-[40px] font-extrabold text-slate-900 leading-tight mt-1">{m.value}</p>
                                </div>
                            );
                        })}
                    </div>

                    {/* Emergency Patients Table */}
                    <section>
                        <h2 className="mb-3 text-base font-bold text-slate-900">Emergency Patients</h2>
                        <div className="rounded-2xl bg-white shadow-card">
                            {/* Header row */}
                            <div className="px-6 py-4">
                                <div className="grid grid-cols-[70px_1fr_1fr_1fr] text-sm font-semibold text-slate-600">
                                    {tableCols.map((col) => (
                                        <div key={col.key}>{col.label}</div>
                                    ))}
                                </div>
                            </div>
                            <div className="h-px bg-slate-100" />
                            {/* Data rows */}
                            <div className="px-6 py-2 max-h-[280px] overflow-y-auto">
                                {rows.map((r, idx) => (
                                    <div
                                        key={idx}
                                        className="grid grid-cols-[70px_1fr_1fr_1fr] items-center py-3 text-sm text-slate-700 border-b border-slate-50 last:border-0"
                                    >
                                        <div className="font-semibold text-slate-800">{r.pid}</div>
                                        <div>{r.name}</div>
                                        <div className="text-slate-500">{r.nic}</div>
                                        <div className="text-slate-500">{r.mobile}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                </div>

                {/* Right column — Calendar + Chart */}
                <section className="col-span-12 xl:col-span-4 space-y-5">
                    <CalendarCard />
                    <PatientChartCard />
                </section>
            </div>
        </div>
    );
}
