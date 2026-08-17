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
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [timeSinceUpdate, setTimeSinceUpdate] = useState("Just now");
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [hasFetchError, setHasFetchError] = useState(false);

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

                        <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                            {alerts.length === 0 ? (
                                <div className="p-4 text-center rounded-xl border border-dashed border-slate-200 text-xs font-semibold text-slate-400">
                                    No active system alerts.
                                </div>
                            ) : (
                                alerts.map((alert) => (
                                    <div
                                        key={`${alert.source}-${alert.id}`}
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
                                                onClick={() => handleAcknowledgeAlert(alert.id, alert.source)}
                                                className="text-xs font-bold text-[#061E8A] hover:underline shrink-0 cursor-pointer pt-0.5"
                                            >
                                                Acknowledge
                                            </button>
                                        )}
                                    </div>
                                ))
                            )}

                            {/* Equipment / OT Monitoring */}
                            {otStats ? (
                                <Link 
                                    to="/admin/operation-theatre"
                                    className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-all ${
                                        (otStats.pendingClearance > 0 || otStats.emergencySurgeries > 0)
                                            ? "bg-amber-50/40 border-amber-100 hover:bg-amber-50"
                                            : "bg-slate-50/50 border-slate-100 hover:bg-slate-50"
                                    }`}
                                >
                                    <div className="flex items-start gap-3">
                                        <div className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                                            (otStats.pendingClearance > 0 || otStats.emergencySurgeries > 0)
                                                ? "bg-amber-500 animate-pulse"
                                                : "bg-blue-400"
                                        }`} />
                                        <div>
                                            <p className={`text-xs font-extrabold ${
                                                (otStats.pendingClearance > 0 || otStats.emergencySurgeries > 0)
                                                    ? "text-slate-800"
                                                    : "text-slate-700"
                                            }`}>Facilities & OT Monitoring</p>
                                            <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                                                {(otStats.totalOTRooms || 0) - (otStats.availableOTRooms || 0)}/{otStats.totalOTRooms || 0} rooms occupied • {otStats.pendingClearance || 0} pending clearance
                                                {otStats.emergencySurgeries > 0 && ` • ${otStats.emergencySurgeries} emergencies active`}
                                            </p>
                                        </div>
                                    </div>
                                    <ChevronRight size={16} className="text-slate-400" />
                                </Link>
                            ) : (
                                <div className="p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 opacity-60 flex items-center justify-between gap-4">
                                    <div className="flex items-start gap-3">
                                        <div className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 bg-slate-300" />
                                        <div>
                                            <p className="text-xs font-extrabold text-slate-400">Facilities & OT monitoring</p>
                                            <p className="text-[11px] font-semibold text-slate-400 mt-0.5">Loading data...</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Live Resource Status (Col 5) */}
                <div className="col-span-12 lg:col-span-5 bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col justify-between">
                    <div>
                        <h3 className="font-extrabold text-slate-400 text-[11px] uppercase tracking-wider mb-5">LIVE RESOURCE STATUS</h3>

                        <div className="space-y-6">
                            {/* On-duty Staff -> Relabeled to Total Active Staff */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-bold text-slate-700">Total Active Staff</span>
                                        <span className="text-[9px] font-black text-slate-400 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded uppercase">Staff Profile Count</span>
                                    </div>
                                    <span className="text-lg font-black text-[#061E8A]">{totalStaffCount || 0}</span>
                                </div>
                                <div className="flex gap-1.5 h-2 w-full rounded-full overflow-hidden bg-slate-100">
                                    <div className="bg-[#061E8A] rounded-l-full" style={{ width: `${staffProportions.clinicalPct}%` }} title={`Clinical: ${staffProportions.clinicalPct}%`} />
                                    <div className="bg-[#4FC3F7]" style={{ width: `${staffProportions.supportPct}%` }} title={`Support: ${staffProportions.supportPct}%`} />
                                    <div className="bg-slate-200 rounded-r-full" style={{ width: `${staffProportions.adminPct}%` }} title={`Admin: ${staffProportions.adminPct}%`} />
                                </div>
                            </div>

                            {/* Active Lab Tests */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-xs font-bold text-slate-700">Active Lab Tests</span>
                                    <span className="text-lg font-black text-emerald-600">{summaryData.activeLabTests || 0}</span>
                                </div>
                                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                    <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${labTestPct}%` }} title={`${labTestPct}% of pending lab requests`} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── SECTION 3: REVENUE TREND CHART & DEPARTMENT PERFORMANCE TABLE ── */}
            <div className="grid grid-cols-12 gap-6">
                {/* Resource Utilization (Col 5) -> Revenue Trend Chart */}
                <div className="col-span-12 lg:col-span-5">
                    <RevenueTrendChart revenueTrends={billingStats.revenueTrends} />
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
                                        <th className="py-3.5 px-6 cursor-help" title="Approximate — based on department name matching.">
                                            IN/OUT PATIENTS <span className="opacity-70 ml-0.5">ⓘ</span>
                                        </th>
                                        <th className="py-3.5 px-6 cursor-help" title="Approximate — based on department name matching.">
                                            PHYSICIANS <span className="opacity-70 ml-0.5">ⓘ</span>
                                        </th>
                                        <th className="py-3.5 px-6 text-right">
                                            AVG WAIT TIME <span className="text-[8px] font-black bg-white/20 text-white px-1.5 py-0.5 rounded uppercase ml-1">COMING SOON</span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                                    {Array.isArray(summaryData.departments) && summaryData.departments.length > 0 ? (
                                        summaryData.departments.map((dept, idx) => (
                                            <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="py-3.5 px-6 text-[#061E8A] font-extrabold">{dept.name}</td>
                                                <td className="py-3.5 px-6 text-slate-600">{dept.inPatients} / {dept.outPatients}</td>
                                                <td className="py-3.5 px-6 text-slate-500 font-semibold">{dept.physicians} Active</td>
                                                <td className="py-3.5 px-6 text-right">
                                                    <span className="inline-block text-[10px] font-black px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-400 border border-slate-200">
                                                        {dept.waitTime || "N/A"}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="4" className="py-8 text-center text-slate-400 font-semibold">
                                                Loading department data...
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
