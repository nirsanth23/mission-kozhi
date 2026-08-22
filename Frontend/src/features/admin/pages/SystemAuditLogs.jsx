import React, { useState, useEffect, useCallback } from "react";
import {
  ShieldCheck,
  Activity,
  Clock,
  AlertTriangle,
  Search,
  SlidersHorizontal,
  Download,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  XCircle,
  AlertCircle,
  BarChart2,
  Eye,
  Calendar,
  Filter,
  UserCheck
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from "recharts";
import {
  getAuditLogs,
  getAuditStats,
  downloadAuditLogsCSV
} from "../services/auditLogService";

/* -- Inject Poppins -- */
if (typeof document !== "undefined" && !document.getElementById("poppins-font")) {
  const link = document.createElement("link");
  link.id = "poppins-font";
  link.rel = "stylesheet";
  link.href = "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap";
  document.head.appendChild(link);
}

export default function SystemAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    totalToday: 0,
    securityScore: 100,
    retentionDays: 90,
    alertCount: 0
  });

  // State Management
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [showAnalytics, setShowAnalytics] = useState(true);
  const [expandedLogId, setExpandedLogId] = useState(null);

  // Filters State
  const [usernameInput, setUsernameInput] = useState("");
  const [actionInput, setActionInput] = useState("");
  const [moduleInput, setModuleInput] = useState("");
  const [roleInput, setRoleInput] = useState("");
  const [statusInput, setStatusInput] = useState("");
  const [fromDateInput, setFromDateInput] = useState("");
  const [toDateInput, setToDateInput] = useState("");

  // Applied Filters State (what is actually sent to API)
  const [appliedFilters, setAppliedFilters] = useState({
    username: "",
    action: "",
    module: "",
    userRole: "",
    status: "",
    fromDate: "",
    toDate: ""
  });

  // Pagination State
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Dropdown options
  const actionOptions = ["LOGIN", "LOGOUT", "CREATE", "UPDATE", "DELETE", "VIEW", "WRITE"];
  
  const moduleOptions = [
    "Doctor Portal",
    "Nurse Portal",
    "Laboratory",
    "Pharmacy",
    "Receptionist Portal",
    "Patient Portal",
    "User Management",
    "Blood Bank",
    "Inventory",
    "Billing",
    "Assets",
    "Ambulance Management",
    "Ward Management",
    "Admin Portal",
    "Authentication"
  ];

  const roleOptions = [
    "ADMIN",
    "DOCTOR",
    "NURSE",
    "PHARMACIST",
    "RECEPTIONIST",
    "LAB_TECHNICIAN"
  ];

  const statusOptions = ["SUCCESS", "FAILURE"];

  // Fetch Stats
  const fetchStats = async () => {
    setStatsLoading(true);
    try {
      const data = await getAuditStats();
      setStats(data);
    } catch (err) {
      console.error("Failed to load audit stats", err);
    } finally {
      setStatsLoading(false);
    }
  };

  // Fetch Logs
  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        page,
        size,
        username: appliedFilters.username || undefined,
        action: appliedFilters.action || undefined,
        module: appliedFilters.module || undefined,
        userRole: appliedFilters.userRole || undefined,
        status: appliedFilters.status || undefined,
        fromDate: appliedFilters.fromDate || undefined,
        toDate: appliedFilters.toDate || undefined
      };
      const response = await getAuditLogs(params);
      setLogs(response.content || []);
      setTotalElements(response.totalElements || 0);
      setTotalPages(response.totalPages || 1);
    } catch (err) {
      console.error("Failed to load audit logs", err);
      setError("Failed to load audit logs. Ensure backend is running and you are authorized.");
    } finally {
      setLoading(false);
    }
  }, [page, size, appliedFilters]);

  // Initial Fetch & Refresh
  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Filter Handlers
  const handleApplyFilters = (e) => {
    if (e) e.preventDefault();
    setPage(0);
    setExpandedLogId(null);
    setAppliedFilters({
      username: usernameInput,
      action: actionInput,
      module: moduleInput,
      userRole: roleInput,
      status: statusInput,
      fromDate: fromDateInput,
      toDate: toDateInput
    });
  };

  const handleClearFilters = () => {
    setUsernameInput("");
    setActionInput("");
    setModuleInput("");
    setRoleInput("");
    setStatusInput("");
    setFromDateInput("");
    setToDateInput("");
    setPage(0);
    setExpandedLogId(null);
    setAppliedFilters({
      username: "",
      action: "",
      module: "",
      userRole: "",
      status: "",
      fromDate: "",
      toDate: ""
    });
  };

  // Export CSV Handler
  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const params = {
        username: appliedFilters.username || undefined,
        action: appliedFilters.action || undefined,
        module: appliedFilters.module || undefined,
        userRole: appliedFilters.userRole || undefined,
        status: appliedFilters.status || undefined,
        fromDate: appliedFilters.fromDate || undefined,
        toDate: appliedFilters.toDate || undefined
      };
      await downloadAuditLogsCSV(params);
    } catch (err) {
      console.error("Export failed", err);
      setError("Failed to export audit logs. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  // UI formatting helpers
  const formatTimestamp = (timestampStr) => {
    if (!timestampStr) return "—";
    try {
      const date = new Date(timestampStr);
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const day = String(date.getDate()).padStart(2, "0");
      const month = months[date.getMonth()];
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, "0");
      const minutes = String(date.getMinutes()).padStart(2, "0");
      const seconds = String(date.getSeconds()).padStart(2, "0");
      return `${day} ${month} ${year}, ${hours}:${minutes}:${seconds}`;
    } catch (e) {
      return timestampStr;
    }
  };

  const getActionBadgeClass = (action) => {
    switch (action?.toUpperCase()) {
      case "CREATE":
        return "bg-emerald-50 text-emerald-700 border border-emerald-100";
      case "UPDATE":
        return "bg-blue-50 text-blue-700 border border-blue-100";
      case "DELETE":
        return "bg-rose-50 text-rose-700 border border-rose-100";
      case "LOGIN":
        return "bg-purple-50 text-purple-700 border border-purple-100";
      case "LOGOUT":
        return "bg-slate-100 text-slate-600 border border-slate-200";
      case "VIEW":
        return "bg-amber-50 text-amber-700 border border-amber-100";
      default:
        return "bg-indigo-50 text-indigo-700 border border-indigo-100";
    }
  };

  const getStatusBadgeClass = (status) => {
    if (status?.toUpperCase() === "SUCCESS") {
      return "bg-emerald-50 text-emerald-700 border border-emerald-100";
    }
    return "bg-rose-50 text-rose-700 border border-rose-100";
  };

  const formatRole = (role) => {
    if (!role) return "—";
    return role.replace(/_/g, " ");
  };

  // Analytics Helpers
  const getModuleChartData = () => {
    const counts = {};
    logs.forEach(log => {
      counts[log.module] = (counts[log.module] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  };

  const getStatusChartData = () => {
    let success = 0;
    let failure = 0;
    logs.forEach(log => {
      if (log.status?.toUpperCase() === "SUCCESS") success++;
      else failure++;
    });
    return [
      { name: "Success", count: success },
      { name: "Failure", count: failure }
    ];
  };

  const PIE_COLORS = ["#0055ff", "#10b981", "#7e22ce", "#ec4899", "#f59e0b", "#06b6d4"];

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }} className="flex flex-col h-full p-6 animate-in fade-in slide-in-from-bottom-2 duration-500 text-slate-800">
      
      {/* Header section */}
      <div className="flex items-center justify-between mb-5 select-none">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 rounded-xl">
              <ShieldCheck className="text-[#0055ff]" size={24} />
            </div>
            <div>
              <h1 className="text-[25px] font-bold text-[#0A1B44] leading-tight">System Audit Logs</h1>
              <p className="text-xs text-slate-400 mt-0.5 font-medium">Track and monitor all operations across all modules and roles in real-time</p>
            </div>
          </div>
        </div>
        
        <div className="flex gap-2">
          {/* Toggle Analytics */}
          <button
            onClick={() => setShowAnalytics(!showAnalytics)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm transition-all border cursor-pointer ${
              showAnalytics 
                ? "bg-blue-50 border-blue-100 text-[#0055ff] hover:bg-blue-100" 
                : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            <BarChart2 size={13} />
            <span>{showAnalytics ? "Hide Analytics" : "Show Analytics"}</span>
          </button>

          {/* Refresh */}
          <button
            onClick={() => {
              fetchStats();
              fetchLogs();
            }}
            disabled={loading || statsLoading}
            className="flex items-center gap-1.5 bg-white border border-gray-200 text-gray-600 hover:text-gray-800 hover:bg-gray-50 px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer"
          >
            <RefreshCw size={12} className={loading || statsLoading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="mb-5 p-3.5 bg-[#FDECEC] border border-[#FADBD8] rounded-xl flex items-center gap-3 text-[#E74C3C] text-xs font-medium">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button onClick={() => setError("")} className="ml-auto text-[#E74C3C] hover:opacity-80">
            <XCircle size={14} />
          </button>
        </div>
      )}

      {/* Stats Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5 select-none">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-[#0055ff] rounded-2xl">
            <Activity size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Today's Activities</p>
            <h3 className="text-xl font-bold text-slate-800 mt-0.5">
              {statsLoading ? <Loader2 className="animate-spin text-slate-300" size={18} /> : stats.totalToday}
            </h3>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-500 rounded-2xl">
            <ShieldCheck size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Security Score</p>
            <h3 className="text-xl font-bold text-slate-800 mt-0.5">
              {statsLoading ? (
                <Loader2 className="animate-spin text-slate-300" size={18} />
              ) : (
                `${stats.securityScore.toFixed(1)}%`
              )}
            </h3>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 flex items-center gap-4">
          <div className="p-3 bg-purple-50 text-purple-500 rounded-2xl">
            <Clock size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Log Retention</p>
            <h3 className="text-xl font-bold text-slate-800 mt-0.5">
              {statsLoading ? <Loader2 className="animate-spin text-slate-300" size={18} /> : `${stats.retentionDays} Days`}
            </h3>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 flex items-center gap-4">
          <div className={`p-3 rounded-2xl ${stats.alertCount > 0 ? "bg-rose-50 text-rose-500" : "bg-slate-50 text-slate-400"}`}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Today's Alerts</p>
            <h3 className="text-xl font-bold text-slate-800 mt-0.5">
              {statsLoading ? <Loader2 className="animate-spin text-slate-300" size={18} /> : stats.alertCount}
            </h3>
          </div>
        </div>
      </div>

      {/* Analytics Visualization Section */}
      {showAnalytics && logs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5 animate-in slide-in-from-top-2 duration-300">
          
          {/* Module Breakdown Chart */}
          <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-sm flex flex-col h-[220px]">
            <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1 select-none">
              <Eye size={12} className="text-[#0055ff]" />
              <span>Activities by Module (Top 6)</span>
            </h4>
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={getModuleChartData()}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {getModuleChartData().map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ fontFamily: "'Poppins', sans-serif", fontSize: "10.5px", borderRadius: "8px" }}
                  />
                  <Legend 
                    layout="vertical" 
                    align="right" 
                    verticalAlign="middle"
                    iconSize={8}
                    wrapperStyle={{ fontFamily: "'Poppins', sans-serif", fontSize: "10px", color: "#64748b" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Success vs Failure Bar Chart */}
          <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-sm flex flex-col h-[220px]">
            <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1 select-none">
              <BarChart2 size={12} className="text-emerald-500" />
              <span>Operations success vs failure</span>
            </h4>
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsBarChart data={getStatusChartData()} barGap={2}>
                  <XAxis 
                    dataKey="name" 
                    tickLine={false} 
                    axisLine={false}
                    tick={{ fontFamily: "'Poppins', sans-serif", fontSize: "10.5px", fill: "#94a3b8" }}
                  />
                  <YAxis 
                    tickLine={false} 
                    axisLine={false}
                    tick={{ fontFamily: "'Poppins', sans-serif", fontSize: "10.5px", fill: "#94a3b8" }}
                  />
                  <Tooltip 
                    cursor={{ fill: "#f8fafc" }}
                    contentStyle={{ fontFamily: "'Poppins', sans-serif", fontSize: "10.5px", borderRadius: "8px" }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    <Cell fill="#10b981" />
                    <Cell fill="#ef4444" />
                  </Bar>
                </RechartsBarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      )}

      {/* Filter and Table Container */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-150 flex flex-col flex-1 overflow-hidden">
        
        {/* Advanced Filter Bar */}
        <form onSubmit={handleApplyFilters} className="p-4 border-b border-gray-100 flex flex-col gap-3 bg-white">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2.5">
            
            {/* Username Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search username..."
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                className="pl-7 pr-3 py-1.5 w-full bg-gray-50 border border-gray-200 rounded-lg text-[10.5px] focus:outline-none focus:ring-1 focus:ring-[#0055ff] transition-all"
              />
              <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>

            {/* Action Dropdown */}
            <select
              value={actionInput}
              onChange={(e) => setActionInput(e.target.value)}
              className="px-2 py-1.5 w-full bg-gray-50 border border-gray-200 rounded-lg text-[10.5px] focus:outline-none focus:ring-1 focus:ring-[#0055ff] transition-all text-gray-600 font-medium"
            >
              <option value="">All Actions</option>
              {actionOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            {/* Module Dropdown */}
            <select
              value={moduleInput}
              onChange={(e) => setModuleInput(e.target.value)}
              className="px-2 py-1.5 w-full bg-gray-50 border border-gray-200 rounded-lg text-[10.5px] focus:outline-none focus:ring-1 focus:ring-[#0055ff] transition-all text-gray-600 font-medium"
            >
              <option value="">All Modules</option>
              {moduleOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            {/* Role Dropdown */}
            <select
              value={roleInput}
              onChange={(e) => setRoleInput(e.target.value)}
              className="px-2 py-1.5 w-full bg-gray-50 border border-gray-200 rounded-lg text-[10.5px] focus:outline-none focus:ring-1 focus:ring-[#0055ff] transition-all text-gray-600 font-medium"
            >
              <option value="">All Roles</option>
              {roleOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {formatRole(opt)}
                </option>
              ))}
            </select>

            {/* Status Dropdown */}
            <select
              value={statusInput}
              onChange={(e) => setStatusInput(e.target.value)}
              className="px-2 py-1.5 w-full bg-gray-50 border border-gray-200 rounded-lg text-[10.5px] focus:outline-none focus:ring-1 focus:ring-[#0055ff] transition-all text-gray-600 font-medium"
            >
              <option value="">All Statuses</option>
              {statusOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            {/* From Date */}
            <div className="flex items-center gap-1">
              <Calendar size={10} className="text-slate-400 shrink-0" />
              <input
                type="date"
                value={fromDateInput}
                max={toDateInput || undefined}
                onChange={(e) => setFromDateInput(e.target.value)}
                className="px-2 py-1.5 w-full bg-gray-50 border border-gray-200 rounded-lg text-[10px] focus:outline-none focus:ring-1 focus:ring-[#0055ff] transition-all text-gray-600"
              />
            </div>

            {/* To Date */}
            <div className="flex items-center gap-1">
              <Calendar size={10} className="text-slate-400 shrink-0" />
              <input
                type="date"
                value={toDateInput}
                min={fromDateInput || undefined}
                onChange={(e) => setToDateInput(e.target.value)}
                className="px-2 py-1.5 w-full bg-gray-50 border border-gray-200 rounded-lg text-[10px] focus:outline-none focus:ring-1 focus:ring-[#0055ff] transition-all text-gray-600"
              />
            </div>

          </div>

          {/* Action Buttons Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-50 pt-3 mt-1 select-none">
            <div className="flex items-center gap-2">
              <span className="text-[10.5px] text-slate-400 flex items-center gap-1 font-medium">
                <SlidersHorizontal size={11} />
                <span>Filters Applied: {Object.values(appliedFilters).filter(Boolean).length}</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-[10.5px] font-bold rounded-lg transition-all cursor-pointer"
              >
                Clear
              </button>

              <button
                type="submit"
                className="px-3.5 py-1.5 bg-[#0055ff] hover:bg-blue-600 text-white text-[10.5px] font-bold rounded-lg transition-all shadow-sm shadow-blue-500/10 cursor-pointer"
              >
                Apply Filters
              </button>

              <button
                type="button"
                onClick={handleExportCSV}
                disabled={exporting}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0A1B44] hover:bg-blue-950 text-white text-[10.5px] font-bold rounded-lg transition-all shadow-sm cursor-pointer"
              >
                {exporting ? <Loader2 className="animate-spin" size={11} /> : <Download size={11} />}
                <span>Export CSV</span>
              </button>
            </div>
          </div>
        </form>

        {/* Main Table */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex flex-col h-64 items-center justify-center gap-2 text-slate-400 select-none">
              <Loader2 className="animate-spin text-[#0055ff]" size={28} />
              <span className="text-xs font-semibold">Loading audit logs...</span>
            </div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col h-64 items-center justify-center gap-2 text-slate-400 select-none">
              <Search className="text-slate-300" size={32} />
              <span className="text-xs font-bold">No audit logs found for the selected filters</span>
              <p className="text-[11px] text-slate-300 max-w-xs text-center leading-relaxed">
                Try widening your date range or adjusting the filters.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[1000px] table-auto">
              <thead>
                <tr className="bg-[#0A1B44] text-white">
                  <th className="py-2.5 px-4 font-bold text-xs uppercase tracking-wider w-[12%] whitespace-nowrap text-left select-none">
                    Username
                  </th>
                  <th className="py-2.5 px-4 font-bold text-xs uppercase tracking-wider w-[10%] whitespace-nowrap text-left select-none">
                    Role
                  </th>
                  <th className="py-2.5 px-4 font-bold text-xs uppercase tracking-wider w-[8%] whitespace-nowrap text-left select-none">
                    Action
                  </th>
                  <th className="py-2.5 px-4 font-bold text-xs uppercase tracking-wider w-[13%] whitespace-nowrap text-left select-none">
                    Module
                  </th>
                  <th className="py-2.5 px-4 font-bold text-xs uppercase tracking-wider w-[32%] whitespace-nowrap text-left font-sans select-none">
                    Description
                  </th>
                  <th className="py-2.5 px-4 font-bold text-xs uppercase tracking-wider w-[10%] whitespace-nowrap text-left select-none">
                    IP Address
                  </th>
                  <th className="py-2.5 px-4 font-bold text-xs uppercase tracking-wider w-[15%] whitespace-nowrap text-left select-none">
                    Timestamp
                  </th>
                  <th className="py-2.5 px-4 font-bold text-xs uppercase tracking-wider w-[10%] whitespace-nowrap text-left select-none">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const isExpanded = expandedLogId === log.id;
                  return (
                    <React.Fragment key={log.id}>
                      <tr 
                        onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                        className={`border-b border-slate-50 hover:bg-slate-50/70 transition-colors cursor-pointer ${
                          isExpanded ? "bg-blue-50/20" : ""
                        }`}
                      >
                        {/* Username */}
                        <td className="py-2.5 px-4 text-xs font-bold text-gray-800 whitespace-nowrap">
                          {log.username}
                        </td>

                        {/* Role */}
                        <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-650 rounded text-[10px] font-semibold border border-slate-200/60 uppercase">
                            {formatRole(log.userRole)}
                          </span>
                        </td>

                        {/* Action */}
                        <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${getActionBadgeClass(log.action)}`}>
                            {log.action}
                          </span>
                        </td>

                        {/* Module */}
                        <td className="py-2.5 px-4 text-[11px] text-gray-750 whitespace-nowrap font-bold">
                          {log.module}
                        </td>

                        {/* Description Preview */}
                        <td className="py-2.5 px-4 text-xs text-gray-600 font-medium max-w-[280px] truncate">
                          {log.description || "—"}
                        </td>

                        {/* IP Address */}
                        <td className="py-2.5 px-4 text-[11px] text-gray-500 whitespace-nowrap font-mono">
                          {log.ipAddress || "—"}
                        </td>

                        {/* Timestamp */}
                        <td className="py-2.5 px-4 text-[11px] text-gray-550 whitespace-nowrap font-mono">
                          {formatTimestamp(log.timestamp)}
                        </td>

                        {/* Status */}
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${getStatusBadgeClass(log.status)}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${log.status?.toUpperCase() === "SUCCESS" ? "bg-emerald-500" : "bg-rose-500"}`}></span>
                            {log.status}
                          </span>
                        </td>
                      </tr>

                      {/* Collapsible Details Row */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={8} className="bg-slate-50/50 p-4 border-b border-slate-100 select-all font-sans">
                            <div className="bg-white p-3.5 rounded-xl border border-slate-200 text-xs shadow-inner">
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-3 border-b border-slate-100 pb-3">
                                <div>
                                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Triggered By</span>
                                  <span className="font-semibold text-slate-700">{log.username} ({formatRole(log.userRole)})</span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Target Module</span>
                                  <span className="font-semibold text-[#0055ff]">{log.module}</span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 font-bold uppercase block">IP Address</span>
                                  <span className="font-mono text-slate-600">{log.ipAddress || "—"}</span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Time Stamp</span>
                                  <span className="font-mono text-slate-600">{formatTimestamp(log.timestamp)}</span>
                                </div>
                              </div>
                              
                              <div>
                                <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Detailed Description / Payload</span>
                                <div className="p-3 bg-slate-50 rounded-lg text-[11.5px] leading-relaxed text-slate-650 font-mono whitespace-pre-wrap break-all border border-slate-100">
                                  {log.description || "No description provided."}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Section */}
        <div className="p-3.5 border-t border-gray-150 flex justify-between items-center bg-gray-50/50 select-none">
          
          <div className="flex items-center gap-3.5">
            <span className="text-[11px] text-gray-500 font-medium">
              Showing {totalElements === 0 ? 0 : page * size + 1}-
              {Math.min((page + 1) * size, totalElements)} of {totalElements} entries
            </span>

            {/* Page Size Selector */}
            <div className="flex items-center gap-1 text-[11px] text-gray-500">
              <span>Show</span>
              <select
                value={size}
                onChange={(e) => {
                  setSize(Number(e.target.value));
                  setPage(0);
                }}
                className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[11.5px] font-bold focus:outline-none"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <span>entries</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Prev Button */}
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0 || loading}
              className="p-1 border border-gray-200 rounded-lg text-gray-500 bg-white hover:shadow-sm disabled:opacity-40 disabled:hover:shadow-none disabled:hover:bg-transparent transition-all cursor-pointer"
            >
              <ChevronLeft size={13} />
            </button>

            {/* Page indicators */}
            <div className="flex gap-1">
              {Array.from({ length: totalPages }).map((_, index) => {
                const pageNum = index + 1;
                if (
                  pageNum === 1 ||
                  pageNum === totalPages ||
                  Math.abs(pageNum - (page + 1)) <= 1
                ) {
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPage(index)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        page === index
                          ? "bg-[#0A1B44] text-white border-[#0A1B44]"
                          : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                } else if (
                  (pageNum === 2 && page > 2) ||
                  (pageNum === totalPages - 1 && page < totalPages - 3)
                ) {
                  return (
                    <span key={pageNum} className="px-1.5 py-1 text-[11px] text-gray-400 font-bold select-none">
                      ...
                    </span>
                  );
                }
                return null;
              })}
            </div>

            {/* Next Button */}
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page === totalPages - 1 || loading}
              className="p-1 border border-gray-200 rounded-lg text-gray-500 bg-white hover:shadow-sm disabled:opacity-40 disabled:hover:shadow-none disabled:hover:bg-transparent transition-all cursor-pointer"
            >
              <ChevronRight size={13} />
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
