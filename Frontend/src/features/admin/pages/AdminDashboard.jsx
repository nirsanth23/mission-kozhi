import React, { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
    Users,
    Stethoscope,
    FlaskConical,
    Pill,
    ChevronRight,
    BedDouble,
    ClipboardList,
    AlertTriangle,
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
    RefreshCw,
    X,
    Calendar,
    TestTube2,
    ShieldCheck,
} from "lucide-react";
import { getDoctors } from "../services/doctorService";
import {
    getAllNurses,
    getAllReceptionists,
    getAllLabTechnicians,
    getAllPharmacists,
    getAllBeds,
    getAdminDashboardSummary,
    getAdminDashboardAlerts,
    acknowledgeLabAlert,
    getAdminSettings,
    markNotificationRead,
    getBillingDashboardStats,
    getOTDashboardStats,
    getAppointmentDashboardSummary,
    getLabDashboardSummary,
    getNursingCoverageSummary,
    getRecentActivity,
    getStaffAvailability,
    getAdmissionsTrend,
    getRevenueByMethod,
    getBloodStockByGroup,
} from "../../../services/adminService";
import { AreaChart, Area, PieChart, Pie, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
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
   Inline Revenue Trend Chart Card
 ═══════════════════════════════════════════ */
function RevenueTrendChart({ revenueTrends = [] }) {
    const [timeframe, setTimeframe] = useState("Last 6 Months");

    const slicedTrends = useMemo(() => {
        if (!Array.isArray(revenueTrends) || revenueTrends.length === 0) return [];
        const count = timeframe === "Last 6 Months" ? 6 : timeframe === "Last 12 Months" ? 12 : 24;
        return revenueTrends.slice(-count);
    }, [revenueTrends, timeframe]);

    const W = 320, H = 100;
    const pts = useMemo(() => slicedTrends.map(t => t.revenue || 0), [slicedTrends]);
    const labels = useMemo(() => {
        return slicedTrends.map(t => {
            // Shorten "January 2024" to "Jan 24" or use as is
            const parts = (t.month || "").split(" ");
            if (parts.length === 2 && parts[0].length > 3) {
                return parts[0].substring(0, 3) + " " + parts[1].substring(2);
            }
            return t.month || "";
        });
    }, [slicedTrends]);

    const { linePath, areaPath, coords, peakI } = useMemo(() => {
        if (pts.length === 0) {
            return { linePath: "", areaPath: "", coords: [], peakI: -1 };
        }
        const maxVal = Math.max(...pts, 1000);
        const minVal = Math.min(...pts, 0);
        const norm = (v) => {
            const range = maxVal - minVal;
            if (range === 0) return H / 2;
            return H - ((v - minVal) / range) * (H * 0.7) - H * 0.15;
        };
        const c = pts.map((v, i) => ({
            x: pts.length > 1 ? (i / (pts.length - 1)) * W : W / 2,
            y: norm(v)
        }));
        const lp = c.map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
        const ap = lp ? lp + ` L${W},${H} L0,${H} Z` : "";

        // Find index of maximum value
        let maxIdx = 0;
        for (let i = 1; i < pts.length; i++) {
            if (pts[i] > pts[maxIdx]) maxIdx = i;
        }
        return { linePath: lp, areaPath: ap, coords: c, peakI: maxIdx };
    }, [pts]);

    const displayLabels = useMemo(() => {
        if (labels.length === 0) return [];
        if (labels.length <= 5) return labels;
        return [
            labels[0],
            labels[Math.floor(labels.length * 0.25)],
            labels[Math.floor(labels.length * 0.5)],
            labels[Math.floor(labels.length * 0.75)],
            labels[labels.length - 1]
        ];
    }, [labels]);

    return (
        <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-6">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-extrabold text-slate-800 text-sm">Revenue Trend</h3>
                <select
                    value={timeframe}
                    onChange={(e) => setTimeframe(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-600 outline-none cursor-pointer"
                >
                    <option>Last 6 Months</option>
                    <option>Last 12 Months</option>
                    <option>Last 24 Months</option>
                </select>
            </div>

            {pts.length === 0 ? (
                <div className="h-[100px] flex items-center justify-center text-xs font-bold text-slate-400">
                    No revenue data available
                </div>
            ) : (
                <>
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
                        {displayLabels.map((l, idx) => (
                            <span key={idx}>{l}</span>
                        ))}
                    </div>
                </>
            )}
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
    const [summaryData, setSummaryData] = useState({
        totalAdmissions: 0,
        pendingLabUrgent: 0,
        pendingLabRoutine: 0,
        activeLabTests: 0,
        departments: [],
    });
    const [billingStats, setBillingStats] = useState({
        dailyCollections: 0.0,
        revenueTrends: [],
    });
    const [settings, setSettings] = useState({
        dailyRevenueTarget: 40000.0,
    });
    const [bedsData, setBedsData] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [otStats, setOtStats] = useState(null);
    const [appointmentKpi, setAppointmentKpi] = useState(null);
    const [labKpi, setLabKpi] = useState(null);
    const [nursingKpi, setNursingKpi] = useState(null);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [timeSinceUpdate, setTimeSinceUpdate] = useState("Just now");
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [hasFetchError, setHasFetchError] = useState(false);
    const [recentActivity, setRecentActivity] = useState([]);
    const [staffAvailability, setStaffAvailability] = useState({ total: { available: 0, unavailable: 0, total: 0 }, byRole: [] });
    
    // Analytics Card State
    const [analyticsTab, setAnalyticsTab] = useState('Admissions');
    const [admissionsTrend, setAdmissionsTrend] = useState([]);
    const [revenueMethod, setRevenueMethod] = useState({ cash: 0, card: 0 });
    const [bloodStock, setBloodStock] = useState([]);

    const activeAlertsCount = useMemo(
        () => alerts.filter((a) => !a.acknowledged).length,
        [alerts]
    );

    const totalStaffCount = useMemo(() => {
        return (
            staffCounts.doctors +
            staffCounts.nurses +
            staffCounts.receptionists +
            staffCounts.labTechnicians +
            staffCounts.pharmacists
        );
    }, [staffCounts]);

    const staffProportions = useMemo(() => {
        const total = totalStaffCount || 1; // avoid division by zero
        const clinical = staffCounts.doctors + staffCounts.nurses;
        const support = staffCounts.labTechnicians + staffCounts.pharmacists;
        const admin = staffCounts.receptionists;
        
        return {
            clinicalPct: ((clinical / total) * 100).toFixed(1),
            supportPct: ((support / total) * 100).toFixed(1),
            adminPct: ((admin / total) * 100).toFixed(1)
        };
    }, [staffCounts, totalStaffCount]);

    const labTestPct = useMemo(() => {
        // Pending requests (urgent + routine) are treated as total lab queue. 
        // If 0, use a baseline capacity of 50 to avoid division by zero.
        const totalPending = (summaryData.pendingLabUrgent || 0) + (summaryData.pendingLabRoutine || 0);
        const denominator = totalPending > 0 ? totalPending : 50;
        const ratio = ((summaryData.activeLabTests || 0) / denominator) * 100;
        return Math.min(ratio, 100).toFixed(1);
    }, [summaryData]);

    const bedStats = useMemo(() => {
        const total = bedsData.length;
        const vacant = bedsData.filter(bed => String(bed?.status || "").toLowerCase() === "available").length;
        const occupied = total - vacant;
        const pct = total > 0 ? ((occupied / total) * 100).toFixed(1) : "0.0";
        return { total, vacant, occupied, pct };
    }, [bedsData]);

    const handleAcknowledgeAlert = async (id, source) => {
        try {
            if (source === "LAB") {
                await acknowledgeLabAlert(id);
            } else {
                await markNotificationRead(id);
            }
            // Update local state immediately or re-fetch alerts
            setAlerts((prev) =>
                prev.map((a) => (a.id === id && a.source === source ? { ...a, acknowledged: true } : a))
            );
        } catch (err) {
            console.error("Failed to acknowledge alert:", err);
        }
    };

    const fetchCounts = useCallback(async (isInitialLoad = false) => {
        if (isInitialLoad) setLoading(true);
        else setIsRefreshing(true);

        const readSettledData = (result, fallback) =>
            result?.status === "fulfilled" ? result.value : fallback;

        try {
            const [
                doctorsResult,
                nursesResult,
                receptionistsResult,
                labTechniciansResult,
                pharmacistsResult,
                bedsResult,
                summaryResult,
                alertsResult,
                billingResult,
                settingsResult,
                otStatsResult,
                appointmentKpiResult,
                labKpiResult,
                nursingKpiResult,
                recentActivityResult,
                staffAvailabilityResult,
                admissionsTrendResult,
                revenueMethodResult,
                bloodStockResult,
            ] = await Promise.allSettled([
                getDoctors(),
                getAllNurses(),
                getAllReceptionists(),
                getAllLabTechnicians(),
                getAllPharmacists(),
                getAllBeds(),
                getAdminDashboardSummary(),
                getAdminDashboardAlerts(),
                getBillingDashboardStats(),
                getAdminSettings(),
                getOTDashboardStats(),
                getAppointmentDashboardSummary(),
                getLabDashboardSummary(),
                getNursingCoverageSummary(),
                getRecentActivity(8),
                getStaffAvailability(),
                getAdmissionsTrend(30),
                getRevenueByMethod(),
                getBloodStockByGroup(),
            ]);

            const doctors = readSettledData(doctorsResult, []);
            const nurses = readSettledData(nursesResult, []);
            const receptionists = readSettledData(receptionistsResult, []);
            const labTechnicians = readSettledData(labTechniciansResult, []);
            const pharmacists = readSettledData(pharmacistsResult, []);
            const beds = readSettledData(bedsResult, []);
            const summary = readSettledData(summaryResult, { data: { totalAdmissions: 0, pendingLabUrgent: 0, pendingLabRoutine: 0, activeLabTests: 0, departments: [] } });
            const alertsList = readSettledData(alertsResult, { data: [] });
            const billing = readSettledData(billingResult, { data: { dailyCollections: 0.0, revenueTrends: [] } });
            const settingsObj = readSettledData(settingsResult, { data: { dailyRevenueTarget: 40000.0 } });
            const ot = readSettledData(otStatsResult, { data: null });
            const apptRaw = readSettledData(appointmentKpiResult, null);
            const labRaw = readSettledData(labKpiResult, null);
            const nursingRaw = readSettledData(nursingKpiResult, null);
            const activity = readSettledData(recentActivityResult, { data: [] });
            const availability = readSettledData(staffAvailabilityResult, { data: { total: { available: 0, unavailable: 0, total: 0 }, byRole: [] } });
            const admissionsRaw = readSettledData(admissionsTrendResult, { data: [] });
            const revMethodRaw = readSettledData(revenueMethodResult, { data: { cash: 0, card: 0 } });
            const bloodRaw = readSettledData(bloodStockResult, { data: [] });

            const anyCriticalError = [summaryResult, billingResult, alertsResult].some(r => r.status === "rejected");
            setHasFetchError(anyCriticalError);

            setStaffCounts({
                doctors: Array.isArray(doctors) ? doctors.length : 0,
                nurses: Array.isArray(nurses) ? nurses.length : 0,
                receptionists: Array.isArray(receptionists) ? receptionists.length : 0,
                labTechnicians: Array.isArray(labTechnicians) ? labTechnicians.length : 0,
                pharmacists: Array.isArray(pharmacists) ? pharmacists.length : 0,
            });

            setBedsData(Array.isArray(beds) ? beds : []);
            setSummaryData(summary?.data || summary);
            setAlerts(alertsList?.data || alertsList);
            setOtStats(ot?.data || ot);
            setBillingStats(billing?.data || billing);
            setSettings(settingsObj?.data || settingsObj);
            setAppointmentKpi(apptRaw?.data ?? apptRaw);
            setLabKpi(labRaw?.data ?? labRaw);
            setNursingKpi(nursingRaw?.data ?? nursingRaw);
            setRecentActivity(activity?.data || activity);
            setStaffAvailability(availability?.data || availability);
            setAdmissionsTrend(admissionsRaw?.data || admissionsRaw);
            setRevenueMethod(revMethodRaw?.data || revMethodRaw);
            setBloodStock(bloodRaw?.data || bloodRaw);

            setLastUpdated(new Date());
        } catch (error) {
            console.error("Failed to fetch dashboard data:", error);
        } finally {
            if (isInitialLoad) setLoading(false);
            else setIsRefreshing(false);
        }
    }, []);

    // Initial load
    useEffect(() => {
        fetchCounts(true);
    }, [fetchCounts]);

    // Polling every 60 seconds
    useEffect(() => {
        const intervalId = setInterval(() => {
            if (document.visibilityState !== "hidden") {
                fetchCounts(false);
            }
        }, 60000);
        return () => clearInterval(intervalId);
    }, [fetchCounts]);

    // Update 'timeSinceUpdate' string
    useEffect(() => {
        if (!lastUpdated) return;

        const updateString = () => {
            const seconds = Math.floor((new Date() - lastUpdated) / 1000);
            if (seconds < 60) {
                setTimeSinceUpdate(`Updated ${seconds}s ago`);
            } else {
                const minutes = Math.floor(seconds / 60);
                setTimeSinceUpdate(`Updated ${minutes}m ago`);
            }
        };

        updateString(); // initial update
        const intervalId = setInterval(updateString, 5000); // update string every 5 seconds
        return () => clearInterval(intervalId);
    }, [lastUpdated]);

    const formatRevenue = (val) => {
        return typeof val === 'number'
            ? val.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
            : "$0";
    };

    const formatTarget = (val) => {
        return typeof val === 'number'
            ? val.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
            : "$40,000";
    };

    const formatRelativeTime = (dateStr) => {
        if (!dateStr) return "";
        const date = new Date(dateStr);
        const diffInSeconds = Math.floor((new Date() - date) / 1000);
        if (diffInSeconds < 60) return "Just now";
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
        return `${Math.floor(diffInSeconds / 86400)}d ago`;
    };

    return (
        <div style={{ fontFamily: "'Poppins', sans-serif" }} className="space-y-6">
            {hasFetchError && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <AlertCircle size={18} className="text-red-500" />
                        <p className="text-sm font-semibold text-red-800">
                            Some dashboard data failed to load — showing partial results.
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={() => fetchCounts(false)}
                            className="text-xs font-bold bg-white text-red-700 px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                            Retry
                        </button>
                        <button 
                            onClick={() => setHasFetchError(false)}
                            className="text-red-400 hover:text-red-600 transition-colors cursor-pointer"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>
            )}

            {/* Top Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <div className="flex items-center gap-3">
                        <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight">Dashboard</h1>
                        <button 
                            onClick={() => fetchCounts(false)}
                            disabled={isRefreshing}
                            className={`p-1.5 rounded-lg text-slate-400 hover:text-[#061E8A] hover:bg-blue-50 transition-colors ${isRefreshing ? "animate-spin text-[#061E8A]" : "cursor-pointer"}`}
                            title="Refresh dashboard"
                        >
                            <RefreshCw size={18} />
                        </button>
                        {lastUpdated && (
                            <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                                {timeSinceUpdate}
                            </span>
                        )}
                    </div>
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
                        <p className="text-3xl font-black text-slate-800 tracking-tight">
                            {summaryData.totalAdmissions !== undefined ? summaryData.totalAdmissions.toLocaleString() : 0}
                        </p>
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-2">
                        Admitted this month ({new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })})
                    </p>
                </div>

                {/* Card 2: BED OCCUPANCY */}
                <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-6 flex flex-col justify-between relative overflow-hidden group hover:border-emerald-200 transition-all">
                    <div>
                        <div className="flex justify-between items-start mb-3">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">BED OCCUPANCY</span>
                            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><BedDouble size={18} /></div>
                        </div>
                        <p className="text-3xl font-black text-slate-800 tracking-tight">{bedStats.pct}%</p>
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-2">
                        {bedStats.vacant} beds remaining
                    </p>
                </div>

                {/* Card 3: DAILY REVENUE */}
                <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-6 flex flex-col justify-between relative overflow-hidden group hover:border-emerald-200 transition-all">
                    <div>
                        <div className="flex justify-between items-start mb-3">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">DAILY REVENUE</span>
                            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><DollarSign size={18} /></div>
                        </div>
                        <p className="text-3xl font-black text-slate-800 tracking-tight">
                            {formatRevenue(billingStats.dailyCollections)}
                        </p>
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-2">Target: {formatTarget(settings.dailyRevenueTarget)}</p>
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
                                <span className="text-2xl font-black text-red-500 block leading-none">
                                    {summaryData.pendingLabUrgent || 0}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Urgent</span>
                            </div>
                            <div className="h-6 w-px bg-slate-100" />
                            <div>
                                <span className="text-2xl font-black text-[#061E8A] block leading-none">
                                    {summaryData.pendingLabRoutine || 0}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Routine</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── KPI ROW: Today's Queue | Lab Turnaround | Nursing Coverage ── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

                {/* Tile 1: Today's Queue */}
                <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-6 flex flex-col justify-between relative overflow-hidden group hover:border-sky-200 transition-all">
                    <div>
                        <div className="flex justify-between items-start mb-3">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">TODAY'S QUEUE</span>
                            <div className="p-2 bg-sky-50 text-sky-600 rounded-xl"><Calendar size={18} /></div>
                        </div>
                        {appointmentKpi !== null ? (
                            <div className="flex items-baseline gap-4 mt-2">
                                <div>
                                    <span className="text-3xl font-black text-slate-800 tracking-tight block leading-none">
                                        {Array.isArray(appointmentKpi.todayAppointments) ? appointmentKpi.todayAppointments.length : "—"}
                                    </span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">Appointments</span>
                                </div>
                                <div className="h-6 w-px bg-slate-100" />
                                <div>
                                    <span className="text-2xl font-black text-sky-600 block leading-none">
                                        {appointmentKpi.queueStatus?.waitingCount ?? "—"}
                                    </span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">Waiting</span>
                                </div>
                            </div>
                        ) : (
                            <p className="text-3xl font-black text-slate-300 tracking-tight mt-2">—</p>
                        )}
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-2">Live appointment queue</p>
                </div>

                {/* Tile 2: Lab Turnaround */}
                <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-6 flex flex-col justify-between relative overflow-hidden group hover:border-violet-200 transition-all">
                    <div>
                        <div className="flex justify-between items-start mb-3">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">LAB TURNAROUND</span>
                            <div className="p-2 bg-violet-50 text-violet-600 rounded-xl"><TestTube2 size={18} /></div>
                        </div>
                        {labKpi !== null ? (
                            <>
                                <p className="text-3xl font-black text-slate-800 tracking-tight mt-2">
                                    {labKpi.weeklyCompletedTests ?? "—"}
                                </p>
                                <p className={`text-xs font-bold mt-1 ${
                                    typeof labKpi.weeklyChangePercentage === "number"
                                        ? labKpi.weeklyChangePercentage >= 0 ? "text-emerald-600" : "text-red-500"
                                        : "text-slate-400"
                                }`}>
                                    {typeof labKpi.weeklyChangePercentage === "number"
                                        ? `${labKpi.weeklyChangePercentage >= 0 ? "+" : ""}${labKpi.weeklyChangePercentage.toFixed(1)}% vs last week`
                                        : "No comparison data"}
                                </p>
                            </>
                        ) : (
                            <p className="text-3xl font-black text-slate-300 tracking-tight mt-2">—</p>
                        )}
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-2">Tests completed this week</p>
                </div>

                {/* Tile 3: Nursing Coverage */}
                <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-6 flex flex-col justify-between relative overflow-hidden group hover:border-teal-200 transition-all">
                    <div>
                        <div className="flex justify-between items-start mb-3">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">NURSING COVERAGE</span>
                            <div className="p-2 bg-teal-50 text-teal-600 rounded-xl"><ShieldCheck size={18} /></div>
                        </div>
                        {nursingKpi !== null ? (
                            nursingKpi.wardsWithoutIncharge === 0 && nursingKpi.unassignedNurses === 0 ? (
                                <div className="mt-2">
                                    <div className="flex items-center gap-2">
                                        <CheckCircle2 size={20} className="text-emerald-500" />
                                        <span className="text-lg font-black text-emerald-600">Full coverage</span>
                                    </div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">All wards staffed</p>
                                </div>
                            ) : (
                                <div className="flex items-baseline gap-4 mt-2">
                                    <div>
                                        <span className="text-2xl font-black text-amber-500 block leading-none">
                                            {nursingKpi.wardsWithoutIncharge}
                                        </span>
                                        <span className="text-[10px] font-bold text-slate-400 uppercase">Wards w/o incharge</span>
                                    </div>
                                    <div className="h-6 w-px bg-slate-100" />
                                    <div>
                                        <span className="text-2xl font-black text-slate-600 block leading-none">
                                            {nursingKpi.unassignedNurses}
                                        </span>
                                        <span className="text-[10px] font-bold text-slate-400 uppercase">Unassigned nurses</span>
                                    </div>
                                </div>
                            )
                        ) : (
                            <p className="text-3xl font-black text-slate-300 tracking-tight mt-2">—</p>
                        )}
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-2">Hospital-wide shift coverage</p>
                </div>

            </div>

            {/* ── SECTION 2: ALERTS & LIVE RESOURCE STATUS ── */}
            <div className="grid grid-cols-12 gap-6">
                {/* Critical System Alerts */}
                <div className="col-span-12 bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-50">
                            <div className="flex items-center gap-2">
                                <div className="p-1.5 bg-red-50 text-red-500 rounded-lg">
                                    <AlertTriangle size={16} />
                                </div>
                                <h3 className="font-extrabold text-slate-800 text-sm">System Alerts</h3>
                            </div>
                            <span className="text-[10px] font-black bg-red-100 text-red-600 px-2 py-0.5 rounded-full uppercase tracking-wider">
                                {activeAlertsCount} Action Req.
                            </span>
                        </div>

                        <div className="space-y-3">
                            {alerts.length === 0 ? (
                                <div className="text-center py-6 text-slate-400 font-semibold text-xs">
                                    No active alerts
                                </div>
                            ) : (
                                alerts.map((alert) => (
                                    <div
                                        key={`${alert.source}-${alert.id}`}
                                        className={`p-3.5 rounded-xl border flex items-start justify-between gap-4 transition-all ${alert.acknowledged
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
                                                onClick={() => handleAcknowledgeAlert(alert.id, alert.source)}
                                                className="text-xs font-bold text-[#061E8A] hover:underline shrink-0 cursor-pointer pt-0.5"
                                            >
                                                Acknowledge
                                            </button>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Live Resource Status */}
                <div className="col-span-12 bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col">
                    <div>
                        <h3 className="font-extrabold text-slate-400 text-[11px] uppercase tracking-wider mb-5">LIVE RESOURCE STATUS</h3>

                        <div className="space-y-8">
                            {/* Donut Chart for Staff Availability */}
                            <div>
                                <div className="flex justify-between items-center mb-4">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-slate-700">Total Active Staff</span>
                                        <span className="text-[9px] font-black text-slate-400 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded uppercase">Staff Profile Count</span>
                                    </div>
                                </div>
                                
                                {/* Main Donut */}
                                <div className="flex items-center gap-8 justify-center mb-8">
                                    <div className="relative w-44 h-44 shrink-0">
                                        <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                                            {/* Background ring (Unavailable) */}
                                            <circle cx="50" cy="50" r="40" fill="transparent" stroke="#e2e8f0" strokeWidth="12" />
                                            {/* Foreground ring (Available) */}
                                            <circle 
                                                cx="50" cy="50" r="40" 
                                                fill="transparent" 
                                                stroke="#10b981" 
                                                strokeWidth="12" 
                                                strokeDasharray="251.2" 
                                                strokeDashoffset={251.2 - (251.2 * (staffAvailability.total?.total > 0 ? staffAvailability.total.available / staffAvailability.total.total : 0))}
                                                strokeLinecap="round"
                                            />
                                        </svg>
                                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                                            <span className="text-4xl font-black text-[#061E8A] leading-none">{staffAvailability.total?.total || 0}</span>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase mt-1">Total</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-4">
                                        <div>
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <div className="w-4 h-4 rounded-full bg-emerald-500" />
                                                <span className="text-xl font-extrabold text-slate-700 leading-none">{staffAvailability.total?.available || 0}</span>
                                            </div>
                                            <span className="text-[11px] font-bold text-slate-400 uppercase pl-6">Available</span>
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <div className="w-4 h-4 rounded-full bg-slate-200" />
                                                <span className="text-xl font-extrabold text-slate-700 leading-none">{staffAvailability.total?.unavailable || 0}</span>
                                            </div>
                                            <span className="text-[11px] font-bold text-slate-400 uppercase pl-6">Unavailable</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Small Donuts Grid */}
                                <div className="grid grid-cols-3 md:grid-cols-5 gap-6 pt-6 border-t border-slate-100">
                                    {(staffAvailability.byRole || []).map((roleData, idx) => (
                                        <div key={idx} className="flex flex-col items-center">
                                            <span className="text-xs font-bold text-slate-700 mb-4 text-center h-8 flex items-center justify-center">{roleData.role}</span>
                                            
                                            <div className="relative w-24 h-24 mb-4">
                                                <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                                                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#e2e8f0" strokeWidth="12" />
                                                    <circle 
                                                        cx="50" cy="50" r="40" 
                                                        fill="transparent" 
                                                        stroke="#10b981" 
                                                        strokeWidth="12" 
                                                        strokeDasharray="251.2" 
                                                        strokeDashoffset={251.2 - (251.2 * (roleData.total > 0 ? roleData.available / roleData.total : 0))}
                                                        strokeLinecap="round"
                                                    />
                                                </svg>
                                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                                    <span className="text-xl font-black text-[#061E8A] leading-none">{roleData.total}</span>
                                                </div>
                                            </div>
                                            
                                            <div className="flex flex-col items-start gap-2 w-full max-w-[100px]">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                                                    <span className="text-[11px] font-extrabold text-slate-700">{roleData.available} <span className="text-[9px] font-bold text-slate-400 uppercase">Avail</span></span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <div className="w-2.5 h-2.5 rounded-full bg-slate-200 shrink-0" />
                                                    <span className="text-[11px] font-extrabold text-slate-700">{roleData.unavailable} <span className="text-[9px] font-bold text-slate-400 uppercase">Unavail</span></span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>            {/* ── SECTION 3: ANALYTICS ── */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col mt-6">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <TrendingUp size={18} className="text-[#061E8A]" />
                        <h3 className="font-extrabold text-slate-800 text-sm">Analytics</h3>
                    </div>
                    
                    {/* Tab Toggles */}
                    <div className="flex bg-slate-100 rounded-lg p-0.5 self-start sm:self-auto">
                        {['Admissions', 'Revenue', 'Blood Bank'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setAnalyticsTab(tab)}
                                className={`px-4 py-1.5 text-[12px] font-bold rounded-md transition cursor-pointer ${
                                    analyticsTab === tab
                                        ? 'bg-white text-[#061E8A] shadow-sm'
                                        : 'text-slate-400 hover:text-slate-600'
                                }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="p-6">
                    {analyticsTab === 'Admissions' && (
                        <div className="w-full" style={{ minHeight: '256px' }}>
                            <ResponsiveContainer width="100%" height={256}>
                                <AreaChart data={admissionsTrend}>
                                    <defs>
                                        <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#061E8A" stopOpacity={0.3}/>
                                            <stop offset="95%" stopColor="#061E8A" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis 
                                        dataKey="date" 
                                        tickFormatter={(date) => {
                                            const d = new Date(date);
                                            return `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;
                                        }}
                                        tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 600}}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <YAxis 
                                        tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 600}}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <Tooltip 
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        labelStyle={{ fontWeight: 'bold', color: '#334155', marginBottom: '4px' }}
                                        itemStyle={{ fontWeight: 'bold', color: '#061E8A' }}
                                    />
                                    <Area type="monotone" dataKey="count" name="Admissions" stroke="#061E8A" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    )}

                    {analyticsTab === 'Revenue' && (
                        <div className="w-full flex items-center justify-center relative" style={{ minHeight: '256px' }}>
                            <ResponsiveContainer width="100%" height={256}>
                                <PieChart>
                                    <Pie
                                        data={[
                                            { name: 'Cash', value: revenueMethod.cash },
                                            { name: 'Card', value: revenueMethod.card }
                                        ]}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        <Cell fill="#10b981" />
                                        <Cell fill="#061E8A" />
                                    </Pie>
                                    <Tooltip 
                                        formatter={(value) => formatRevenue(value)}
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        itemStyle={{ fontWeight: 'bold' }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Cash vs Card</span>
                            </div>
                        </div>
                    )}

                    {analyticsTab === 'Blood Bank' && (
                        <div className="w-full" style={{ minHeight: '256px' }}>
                            <ResponsiveContainer width="100%" height={256}>
                                <BarChart data={bloodStock} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis 
                                        dataKey="group" 
                                        tick={{fontSize: 11, fill: '#64748b', fontWeight: 800}}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <YAxis 
                                        tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 600}}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <Tooltip 
                                        cursor={{fill: '#f8fafc'}}
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        itemStyle={{ fontWeight: 'bold', color: '#ef4444' }}
                                    />
                                    <Bar dataKey="count" name="Available Units" radius={[4, 4, 0, 0]}>
                                        {bloodStock.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.count > 0 ? '#ef4444' : '#f1f5f9'} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>
            </div>

            {/* ── SECTION 4: RECENT ACTIVITY ── */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col mt-6">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Activity size={18} className="text-[#061E8A]" />
                        <h3 className="font-extrabold text-slate-800 text-sm">Recent Activity</h3>
                    </div>
                </div>
                <div className="max-h-[350px] overflow-y-auto">
                    {recentActivity.length === 0 ? (
                        <div className="p-6 text-center text-xs font-semibold text-slate-400">
                            No recent activity found.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-50">
                            {recentActivity.map((log) => (
                                <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/50 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-2 h-2 rounded-full shrink-0 ${log.status === 'SUCCESS' ? 'bg-emerald-500' : 'bg-red-500'}`} title={log.status} />
                                        <div>
                                            <p className="text-xs font-extrabold text-slate-800">
                                                {log.username} <span className="font-semibold text-slate-500 px-1">—</span> {log.action}
                                            </p>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">{log.module}</p>
                                        </div>
                                    </div>
                                    <div className="text-[11px] font-bold text-slate-400 shrink-0 sm:text-right flex items-center gap-1">
                                        <Clock size={12} />
                                        {formatRelativeTime(log.timestamp)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
