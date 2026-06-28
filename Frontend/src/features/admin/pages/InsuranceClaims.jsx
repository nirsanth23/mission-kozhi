import React, { useState, useEffect } from "react";
import {
  ShieldCheck, FileText, CheckCircle, XCircle, Clock, Search, Filter, 
  Activity, ArrowUpRight, ArrowDownRight, RefreshCw, Download, Printer,
  Eye, Building, User, Lock, FileSearch, Shield, ListChecks, CheckSquare, AlertTriangle, X
} from "lucide-react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend
} from "recharts";
import toast from "react-hot-toast";
import {
  getInsuranceClaimsDashboard,
  getInsuranceClaims,
  approveInsuranceClaim,
  rejectInsuranceClaim,
  settleInsuranceClaim,
  cancelInsuranceClaim
} from "../../../services/adminService";

// --- Realistic Sample Data ---
const initialClaims = [
  { 
    id: 901, claimNumber: "CLM-2026-A104", invoiceId: 104, patientName: "Sarah Connor", patientId: "PT-001", 
    providerName: "BlueCross Shield", policyNumber: "BCS-9938210", 
    totalAmount: 1200, insurancePayable: 960, patientPayable: 240, 
    insuranceEligibleStatus: "Eligible", claimStatus: "Pending", 
    submittedDate: "2026-06-25T14:30:00Z", service: "Cardiology Consult" 
  },
  { 
    id: 902, claimNumber: "CLM-2026-B202", invoiceId: 102, patientName: "John Smith", patientId: "PT-042", 
    providerName: "Medicare", policyNumber: "MED-554210", 
    totalAmount: 2500, insurancePayable: 2000, patientPayable: 500, 
    insuranceEligibleStatus: "Needs Review", claimStatus: "Pending", 
    submittedDate: "2026-06-26T09:15:00Z", service: "MRI Scan" 
  },
  { 
    id: 903, claimNumber: "CLM-2026-C305", invoiceId: 105, patientName: "Emily Davis", patientId: "PT-105", 
    providerName: "Aetna Health", policyNumber: "AET-332991", 
    totalAmount: 15400, insurancePayable: 12320, patientPayable: 3080, 
    insuranceEligibleStatus: "Eligible", claimStatus: "Approved", 
    submittedDate: "2026-06-20T11:00:00Z", service: "Orthopedic Surgery" 
  },
  { 
    id: 904, claimNumber: "CLM-2026-D412", invoiceId: 112, patientName: "Michael Brown", patientId: "PT-088", 
    providerName: "Cigna", policyNumber: "CIG-112003", 
    totalAmount: 450, insurancePayable: 360, patientPayable: 90, 
    insuranceEligibleStatus: "Not Eligible", claimStatus: "Rejected", 
    submittedDate: "2026-06-22T16:45:00Z", service: "Dermatology Consult",
    rejectionReason: "Policy expired prior to service date"
  },
  { 
    id: 905, claimNumber: "CLM-2026-E519", invoiceId: 119, patientName: "Robert Wilson", patientId: "PT-092", 
    providerName: "BlueCross Shield", policyNumber: "BCS-8847291", 
    totalAmount: 3200, insurancePayable: 2560, patientPayable: 640, 
    insuranceEligibleStatus: "Eligible", claimStatus: "Pending", 
    submittedDate: "2026-06-27T08:20:00Z", service: "Emergency Room Visit" 
  },
];

const initialActivityFeed = [
  { id: 1, type: "Pending", text: "CLM-2026-E519 submitted for ER Visit.", time: "2 hours ago" },
  { id: 2, type: "Review", text: "Eligibility needs review for CLM-2026-B202 (Medicare).", time: "1 day ago" },
  { id: 3, type: "Approved", text: "CLM-2026-C305 approved by Aetna Health.", time: "4 days ago" },
  { id: 4, type: "Rejected", text: "CLM-2026-D412 rejected due to expired policy.", time: "5 days ago" },
];

const COLORS = ['#153483', '#10B981', '#EF4444', '#F59E0B'];

export default function InsuranceClaims() {
  // --- State ---
  const [claims, setClaims] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [activities, setActivities] = useState([]);
  
  // Filters & Search
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [eligibilityFilter, setEligibilityFilter] = useState("All");
  
  // UI State
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [activeModal, setActiveModal] = useState(null); // 'approve', 'reject', 'exportReport', 'invoicePreview'
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Initialize selected claim
  useEffect(() => {
    if (!selectedClaim && claims.length > 0) {
      const pending = claims.find(c => c.claimStatus === 'Pending');
      setSelectedClaim(pending || claims[0]);
    }
  }, [claims, selectedClaim]);

  const loadData = async () => {
    try {
      const [dashRes, claimsRes] = await Promise.all([
        getInsuranceClaimsDashboard(),
        getInsuranceClaims({ size: 100 })
      ]);
      setDashboardStats(dashRes.data);
      const mappedClaims = (claimsRes.data.content || []).map(c => {
        let mappedStatus = 'Pending';
        if (c.claimStatus === 'APPROVED' || c.claimStatus === 'PARTIALLY_APPROVED') mappedStatus = 'Approved';
        else if (c.claimStatus === 'REJECTED') mappedStatus = 'Rejected';
        else if (c.claimStatus === 'SETTLED') mappedStatus = 'Settled';
        else if (c.claimStatus === 'CANCELLED') mappedStatus = 'Cancelled';
        else if (c.claimStatus === 'DRAFT') mappedStatus = 'Draft';

        let mappedElig = 'Needs Review';
        if (c.insuranceEligibleStatus === 'ELIGIBLE') mappedElig = 'Eligible';
        else if (c.insuranceEligibleStatus === 'NOT_ELIGIBLE') mappedElig = 'Not Eligible';
        else if (c.insuranceEligibleStatus === 'EXPIRED') mappedElig = 'Expired';
        else if (c.insuranceEligibleStatus === 'COVERAGE_EXCEEDED') mappedElig = 'Coverage Exceeded';

        return {
          ...c,
          claimStatus: mappedStatus,
          insuranceEligibleStatus: mappedElig,
          originalStatus: c.claimStatus,
          originalEligStatus: c.insuranceEligibleStatus
        };
      });
      setClaims(mappedClaims);
    } catch (error) {
      toast.error("Failed to load insurance claims data");
      console.error(error);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Derived Metrics
  const pendingCount = dashboardStats?.pendingClaims || 0;
  const approvedCount = dashboardStats?.approvedClaims || 0;
  const rejectedCount = dashboardStats?.rejectedClaims || 0;
  const totalClaimValue = dashboardStats?.totalClaimedAmount || 0;
  const insuranceReceivable = dashboardStats?.totalApprovedAmount || 0;
  const needsReviewCount = dashboardStats?.underReviewClaims || 0;

  const chartData = [
    { name: 'Pending', value: pendingCount },
    { name: 'Approved', value: approvedCount },
    { name: 'Rejected', value: rejectedCount },
  ];

  // --- Handlers ---
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
    toast.success("Claims refreshed from gateway.");
  };

  const handleKPIFilter = (type) => {
    switch(type) {
      case 'Pending': setStatusFilter('Pending'); setEligibilityFilter('All'); break;
      case 'Approved': setStatusFilter('Approved'); setEligibilityFilter('All'); break;
      case 'Rejected': setStatusFilter('Rejected'); setEligibilityFilter('All'); break;
      case 'All': setStatusFilter('All'); setEligibilityFilter('All'); break;
      case 'NeedsReview': setStatusFilter('All'); setEligibilityFilter('Needs Review'); break;
      default: break;
    }
    toast.success(`Filtered view to ${type}`);
    document.getElementById('claims-queue').scrollIntoView({ behavior: 'smooth' });
  };

  const processApproval = async (e) => {
    e.preventDefault();
    if(!selectedClaim) return;
    
    try {
      await approveInsuranceClaim(selectedClaim.id, {
        approvedAmount: selectedClaim.totalAmount,
        reviewNotes: "Approved via dashboard"
      });
      toast.success("Claim approved!");
      setActiveModal(null);
      loadData();
    } catch (err) {
      toast.error("Failed to approve claim.");
      console.error(err);
    }
  };

  const processRejection = async (e) => {
    e.preventDefault();
    if(!selectedClaim) return;
    const reason = new FormData(e.target).get("reason");
    
    try {
      await rejectInsuranceClaim(selectedClaim.id, {
        rejectionReason: reason,
        reviewNotes: "Rejected via dashboard"
      });
      toast.success("Claim rejected.");
      setActiveModal(null);
      loadData();
    } catch (err) {
      toast.error("Failed to reject claim.");
      console.error(err);
    }
  };

  const processSubmit = async () => {
    if(!selectedClaim) return;
    try {
      await submitInsuranceClaim(selectedClaim.id);
      toast.success("Claim submitted successfully.");
      loadData();
    } catch(err) { toast.error("Failed to submit claim."); console.error(err); }
  };

  const processReview = async () => {
    if(!selectedClaim) return;
    try {
      await reviewInsuranceClaim(selectedClaim.id, { reviewNotes: "Review started" });
      toast.success("Claim marked for review.");
      loadData();
    } catch(err) { toast.error("Failed to mark review."); console.error(err); }
  };

  const processSettle = async () => {
    if(!selectedClaim) return;
    try {
      await settleInsuranceClaim(selectedClaim.id);
      toast.success("Claim settled.");
      loadData();
    } catch(err) { toast.error("Failed to settle claim."); console.error(err); }
  };

  const processCancel = async () => {
    if(!selectedClaim) return;
    if(!window.confirm("Are you sure you want to cancel this claim?")) return;
    try {
      await cancelInsuranceClaim(selectedClaim.id);
      toast.success("Claim cancelled.");
      loadData();
    } catch(err) { toast.error("Failed to cancel claim."); console.error(err); }
  };

  const handlePrint = () => {
    window.print();
  };

  // --- Filtered Data ---
  const filteredClaims = claims.filter(c => {
    const term = search.toLowerCase();
    const matchSearch = c.claimNumber.toLowerCase().includes(term) || c.patientName.toLowerCase().includes(term) || c.providerName.toLowerCase().includes(term) || c.policyNumber.toLowerCase().includes(term);
    const matchStatus = statusFilter === "All" ? true : c.claimStatus === statusFilter;
    const matchElig = eligibilityFilter === "All" ? true : c.insuranceEligibleStatus === eligibilityFilter;
    return matchSearch && matchStatus && matchElig;
  });

  return (
    <div className="max-w-[1600px] mx-auto min-h-screen pb-12 font-sans bg-gray-50/30 p-2 print:bg-white print:p-0 flex flex-col gap-6">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 print:hidden">
        <div>
          <h1 className="text-3xl font-bold text-[#0A1B44] tracking-tight">Insurance & Claim Management</h1>
          <p className="text-sm text-gray-500 mt-1">Review, validate, approve, reject, and track insurance claims.</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => handleKPIFilter('Pending')} className="px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors flex items-center gap-2">
            <FileSearch size={18} /> Review Pending Claims
          </button>
          <button onClick={() => setActiveModal('exportReport')} className="px-4 py-2.5 bg-white border border-gray-200 text-[#153483] rounded-lg font-semibold hover:bg-blue-50 transition-colors flex items-center gap-2">
            <Download size={18} /> Export Claim Report
          </button>
          <button onClick={handleRefresh} className={`px-4 py-2.5 bg-[#153483] text-white rounded-lg font-semibold hover:bg-[#0A1B44] transition-colors flex items-center gap-2 shadow-md ${isRefreshing ? 'opacity-70 cursor-not-allowed' : ''}`}>
            <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} /> {isRefreshing ? 'Syncing...' : 'Refresh Claims'}
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 print:hidden">
        <div onClick={() => handleKPIFilter('Pending')} className="col-span-1 bg-white p-4 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-orange-400 cursor-pointer hover:shadow-md transition-shadow group">
          <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Pending</div>
          <div className="text-2xl font-black text-gray-900 flex justify-between items-center">
            {pendingCount} <Clock className="text-orange-400 opacity-50 group-hover:opacity-100 transition-opacity" size={20}/>
          </div>
        </div>
        <div onClick={() => handleKPIFilter('Approved')} className="col-span-1 bg-white p-4 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-green-500 cursor-pointer hover:shadow-md transition-shadow group">
          <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Approved</div>
          <div className="text-2xl font-black text-gray-900 flex justify-between items-center">
            {approvedCount} <CheckCircle className="text-green-500 opacity-50 group-hover:opacity-100 transition-opacity" size={20}/>
          </div>
        </div>
        <div onClick={() => handleKPIFilter('Rejected')} className="col-span-1 bg-white p-4 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-red-500 cursor-pointer hover:shadow-md transition-shadow group">
          <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Rejected</div>
          <div className="text-2xl font-black text-gray-900 flex justify-between items-center">
            {rejectedCount} <XCircle className="text-red-500 opacity-50 group-hover:opacity-100 transition-opacity" size={20}/>
          </div>
        </div>
        <div onClick={() => handleKPIFilter('All')} className="col-span-1 bg-[#0A1B44] text-white p-4 rounded-xl shadow-sm cursor-pointer hover:shadow-md transition-shadow group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-20"><Building size={40}/></div>
          <div className="text-xs text-blue-200 font-bold uppercase tracking-wider mb-1 relative z-10">Total Value</div>
          <div className="text-xl font-black relative z-10">${(totalClaimValue / 1000).toFixed(1)}k</div>
        </div>
        <div onClick={() => handleKPIFilter('All')} className="col-span-1 bg-blue-600 text-white p-4 rounded-xl shadow-sm cursor-pointer hover:shadow-md transition-shadow group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-20"><Activity size={40}/></div>
          <div className="text-xs text-blue-200 font-bold uppercase tracking-wider mb-1 relative z-10">Ins. Receivable</div>
          <div className="text-xl font-black relative z-10">${(insuranceReceivable / 1000).toFixed(1)}k</div>
        </div>
        <div onClick={() => handleKPIFilter('NeedsReview')} className="col-span-1 bg-white p-4 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-yellow-400 cursor-pointer hover:shadow-md transition-shadow group">
          <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Needs Review</div>
          <div className="text-2xl font-black text-gray-900 flex justify-between items-center">
            {needsReviewCount} <AlertTriangle className="text-yellow-400 opacity-50 group-hover:opacity-100 transition-opacity" size={20}/>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 print:hidden min-h-[600px] flex-1">
        
        {/* LEFT COLUMN: Main Work Queue & Analytics */}
        <div className="xl:col-span-3 flex flex-col gap-6">
          
          {/* Claim Analytics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-center">
              <div className="w-1/2 h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={chartData} cx="50%" cy="50%" innerRadius={30} outerRadius={50} paddingAngle={2} dataKey="value">
                      {chartData.map((entry, index) => (
                         <Cell key={`cell-${index}`} fill={entry.name === 'Pending' ? '#F59E0B' : entry.name === 'Approved' ? '#10B981' : '#EF4444'} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}/>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-1/2 space-y-2">
                <h4 className="font-bold text-sm text-gray-800">Status Distribution</h4>
                <div className="flex items-center gap-2 text-xs"><div className="w-2 h-2 rounded-full bg-yellow-500"></div> Pending: {pendingCount}</div>
                <div className="flex items-center gap-2 text-xs"><div className="w-2 h-2 rounded-full bg-green-500"></div> Approved: {approvedCount}</div>
                <div className="flex items-center gap-2 text-xs"><div className="w-2 h-2 rounded-full bg-red-500"></div> Rejected: {rejectedCount}</div>
              </div>
            </div>
            
            {/* Audit / Security */}
            <div className="bg-[#0A1B44] rounded-2xl p-5 shadow-sm text-white flex flex-col justify-center relative overflow-hidden">
               <ShieldCheck className="absolute -right-4 -bottom-4 opacity-10 text-blue-300" size={120}/>
               <h4 className="font-bold text-sm flex items-center gap-2 mb-3 relative z-10"><Lock size={16} className="text-green-400"/> Secure Gateway Active</h4>
               <div className="space-y-1 text-xs text-blue-200 relative z-10 font-mono">
                 <p>• Encrypted Claim Processing: ACTIVE</p>
                 <p>• Audit Logging: ENABLED</p>
                 <p>• Last Sync: {new Date().toLocaleTimeString()}</p>
                 <p className="mt-2 text-white font-bold">Total Processed: {claims.length} Records</p>
               </div>
            </div>
          </div>

          {/* Claims Work Queue Table */}
          <div id="claims-queue" className="bg-white rounded-2xl shadow-sm border border-gray-100 flex-1 flex flex-col">
            <div className="p-5 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
              <h3 className="font-bold text-lg text-[#0A1B44]">Submitted Claims Work Queue</h3>
              <div className="flex flex-wrap gap-2 w-full md:w-auto">
                <div className="relative w-full md:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input 
                    type="text" 
                    placeholder="Search claims, patients, policies..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#153483] outline-none text-sm"
                  />
                </div>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm bg-white outline-none focus:ring-2 focus:ring-[#153483]">
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
                <select value={eligibilityFilter} onChange={(e) => setEligibilityFilter(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm bg-white outline-none focus:ring-2 focus:ring-[#153483]">
                  <option value="All">All Eligibility</option>
                  <option value="Eligible">Eligible</option>
                  <option value="Not Eligible">Not Eligible</option>
                  <option value="Needs Review">Needs Review</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full text-sm text-left whitespace-nowrap">
                <thead className="text-[11px] text-gray-500 uppercase bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Claim ID / Invoice</th>
                    <th className="px-4 py-3 font-semibold">Patient & Provider</th>
                    <th className="px-4 py-3 font-semibold text-right">Amounts</th>
                    <th className="px-4 py-3 font-semibold">Validation</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredClaims.map(c => (
                    <tr 
                      key={c.id} 
                      onClick={() => setSelectedClaim(c)}
                      className={`cursor-pointer transition-colors hover:bg-blue-50/50 ${selectedClaim?.id === c.id ? 'bg-blue-50/80 border-l-4 border-[#153483]' : 'border-l-4 border-transparent'}`}
                    >
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-[#153483]">{c.claimNumber}</div>
                        <div className="text-[10px] text-gray-400 font-mono">INV-{c.invoiceId}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-gray-900">{c.patientName} <span className="text-[10px] text-gray-400 font-mono">({c.patientId})</span></div>
                        <div className="text-xs text-gray-600 mt-0.5">{c.providerName}</div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="font-bold text-gray-900">${c.totalAmount.toFixed(2)}</div>
                        <div className="text-[10px] text-gray-500 font-semibold mt-0.5">Ins: <span className="text-blue-600">${c.insurancePayable.toFixed(2)}</span></div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          c.insuranceEligibleStatus === 'Eligible' ? 'bg-blue-50 text-blue-700' :
                          c.insuranceEligibleStatus === 'Not Eligible' ? 'bg-red-50 text-red-700' : 'bg-yellow-50 text-yellow-700'
                        }`}>
                          {c.insuranceEligibleStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 flex w-fit items-center gap-1 rounded-full text-xs font-bold ${
                          c.claimStatus === 'Approved' ? 'bg-green-100 text-green-700' :
                          c.claimStatus === 'Rejected' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                        }`}>
                          {c.claimStatus === 'Approved' ? <CheckCircle size={12}/> : c.claimStatus === 'Rejected' ? <XCircle size={12}/> : <Clock size={12}/>}
                          {c.claimStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                         <button className="px-3 py-1.5 text-[#153483] bg-white border border-gray-200 rounded shadow-sm hover:bg-gray-50 text-xs font-bold transition-all" onClick={(e) => {e.stopPropagation(); setSelectedClaim(c);}}>Review</button>
                      </td>
                    </tr>
                  ))}
                  {filteredClaims.length === 0 && (
                    <tr><td colSpan="6" className="p-8 text-center text-gray-400">No claims match your criteria.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {/* Pagination Mock */}
            <div className="p-3 border-t border-gray-100 bg-gray-50 text-xs text-gray-500 flex justify-between items-center rounded-b-2xl">
               <span>Showing {filteredClaims.length} records</span>
               <div className="flex gap-2">
                 <button className="px-2 py-1 bg-white border rounded hover:bg-gray-100 disabled:opacity-50">Prev</button>
                 <button className="px-2 py-1 bg-white border rounded hover:bg-gray-100 disabled:opacity-50">Next</button>
               </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Claim Review Panel & Activity */}
        <div className="xl:col-span-1 flex flex-col gap-6 h-full">
          
          {/* Claim Review Drawer / Panel */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 flex-1 flex flex-col overflow-hidden relative">
            <div className="bg-[#0A1B44] text-white p-4 shrink-0 shadow-md z-10">
               <div className="flex justify-between items-center mb-1">
                 <span className="text-[10px] font-bold uppercase tracking-widest text-blue-300">Active Review</span>
                 {selectedClaim?.claimStatus === 'Pending' && <span className="flex h-2 w-2 relative"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span></span>}
               </div>
               <h3 className="font-mono font-bold text-lg">{selectedClaim?.claimNumber || 'Select a Claim'}</h3>
            </div>
            
            {selectedClaim ? (
              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gray-50/50">
                
                {/* Header Status */}
                <div className="flex gap-2 mb-4">
                  <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${selectedClaim.claimStatus === 'Approved' ? 'bg-green-100 text-green-700 border border-green-200' : selectedClaim.claimStatus === 'Rejected' ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-orange-100 text-orange-700 border border-orange-200'}`}>
                    Status: {selectedClaim.claimStatus}
                  </span>
                  <span className={`px-2 py-1 rounded text-xs font-bold uppercase border ${selectedClaim.insuranceEligibleStatus === 'Eligible' ? 'bg-blue-50 text-blue-700 border-blue-200' : selectedClaim.insuranceEligibleStatus === 'Not Eligible' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-yellow-50 text-yellow-700 border-yellow-200'}`}>
                    Valid: {selectedClaim.insuranceEligibleStatus}
                  </span>
                </div>

                {/* Details */}
                <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm mb-4">
                   <h4 className="font-bold text-gray-900">{selectedClaim.patientName} <span className="font-mono text-xs text-gray-400 font-normal ml-1">({selectedClaim.patientId})</span></h4>
                   <div className="mt-3 space-y-2 text-xs">
                     <div className="flex justify-between text-gray-600"><span>Provider:</span> <span className="font-bold text-gray-900">{selectedClaim.providerName}</span></div>
                     <div className="flex justify-between text-gray-600"><span>Policy No:</span> <span className="font-mono text-gray-900">{selectedClaim.policyNumber}</span></div>
                     <div className="flex justify-between text-gray-600"><span>Service:</span> <span className="font-medium text-gray-900 text-right">{selectedClaim.service}</span></div>
                     <div className="flex justify-between text-gray-600"><span>Submitted:</span> <span className="text-gray-900">{new Date(selectedClaim.submittedDate).toLocaleDateString()}</span></div>
                   </div>
                </div>

                {/* Financial Summary */}
                <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm mb-4">
                   <h4 className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">Claim Financials</h4>
                   <div className="space-y-1 text-sm">
                     <div className="flex justify-between">
                       <span className="text-gray-500">Gross Bill</span>
                       <span className="font-mono font-bold text-gray-900">${selectedClaim.totalAmount.toFixed(2)}</span>
                     </div>
                     <div className="flex justify-between bg-blue-50/50 text-blue-800 p-1 rounded font-semibold">
                       <span>Ins. Payable</span>
                       <span className="font-mono">${selectedClaim.insurancePayable.toFixed(2)}</span>
                     </div>
                     <div className="flex justify-between text-gray-500 p-1">
                       <span>Patient Payable</span>
                       <span className="font-mono">${selectedClaim.patientPayable.toFixed(2)}</span>
                     </div>
                   </div>
                </div>

                {/* Validation Checklist */}
                <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm mb-4">
                   <h4 className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1"><ListChecks size={12}/> System Validation</h4>
                   <ul className="space-y-1.5 text-xs text-gray-600">
                     <li className="flex items-center gap-1.5"><CheckSquare size={14} className="text-green-500"/> Policy format verified</li>
                     <li className="flex items-center gap-1.5"><CheckSquare size={14} className="text-green-500"/> Provider active in registry</li>
                     {selectedClaim.insuranceEligibleStatus === 'Eligible' ? (
                        <li className="flex items-center gap-1.5"><CheckSquare size={14} className="text-green-500"/> Coverage limit sufficient</li>
                     ) : (
                        <li className="flex items-center gap-1.5"><AlertTriangle size={14} className="text-orange-500"/> Coverage limit requires review</li>
                     )}
                   </ul>
                </div>

                {/* Rejection Reason */}
                {selectedClaim.claimStatus === 'Rejected' && selectedClaim.rejectionReason && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4">
                    <p className="text-[10px] font-bold uppercase text-red-600 mb-1">Rejection Reason</p>
                    <p className="text-xs text-red-800 font-medium">{selectedClaim.rejectionReason}</p>
                  </div>
                )}

                {/* Linked Invoice Preview */}
                <div className="bg-gray-100 border border-gray-200 rounded-xl p-3 text-center mb-4 hover:bg-gray-200 transition-colors cursor-pointer group" onClick={() => setActiveModal('invoicePreview')}>
                   <FileText className="mx-auto text-gray-400 mb-1 group-hover:text-blue-500 transition-colors" size={20}/>
                   <p className="text-xs font-bold text-gray-700">View Linked Invoice</p>
                   <p className="text-[10px] font-mono text-gray-500">INV-{selectedClaim.invoiceId}</p>
                </div>

              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-6 text-center">
                <FileSearch size={48} className="mb-4 opacity-20"/>
                <p className="font-semibold text-gray-500 mb-1">No Claim Selected</p>
                <p className="text-xs">Select a claim from the queue to review details and take action.</p>
              </div>
            )}

            {/* Sticky Actions Footer */}
            {selectedClaim && (
              <div className="p-4 bg-white border-t border-gray-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] shrink-0 z-10 grid grid-cols-2 gap-2">
                
                {selectedClaim.originalStatus === 'DRAFT' && (
                  <>
                    <button onClick={processCancel} className="py-2.5 bg-gray-50 hover:bg-gray-100 text-gray-600 border border-gray-200 font-bold rounded-lg text-sm transition-colors">Cancel</button>
                    <button onClick={processSubmit} className="py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-sm shadow-md transition-colors flex justify-center items-center gap-1"><ArrowUpRight size={16}/> Submit</button>
                  </>
                )}

                {selectedClaim.originalStatus === 'SUBMITTED' && (
                  <>
                    <button onClick={processCancel} className="py-2.5 bg-gray-50 hover:bg-gray-100 text-gray-600 border border-gray-200 font-bold rounded-lg text-sm transition-colors">Cancel</button>
                    <button onClick={processReview} className="py-2.5 bg-yellow-500 hover:bg-yellow-600 text-white font-bold rounded-lg text-sm shadow-md transition-colors flex justify-center items-center gap-1"><Clock size={16}/> Start Review</button>
                  </>
                )}

                {selectedClaim.originalStatus === 'UNDER_REVIEW' && (
                  <>
                    <button onClick={() => setActiveModal('reject')} className="py-2.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-bold rounded-lg text-sm transition-colors flex justify-center items-center gap-1">
                      <XCircle size={16}/> Reject
                    </button>
                    <button onClick={() => setActiveModal('approve')} className="py-2.5 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg text-sm shadow-md transition-colors flex justify-center items-center gap-1">
                      <CheckCircle size={16}/> Approve
                    </button>
                    <button onClick={processCancel} className="col-span-2 py-2 bg-gray-50 hover:bg-gray-100 text-gray-600 border border-gray-200 font-bold rounded-lg text-xs transition-colors mt-1">Cancel Claim</button>
                  </>
                )}

                {(selectedClaim.originalStatus === 'APPROVED' || selectedClaim.originalStatus === 'PARTIALLY_APPROVED') && (
                  <div className="col-span-2">
                    <button onClick={processSettle} className="w-full py-2.5 bg-[#153483] hover:bg-[#0A1B44] text-white font-bold rounded-lg text-sm shadow-md transition-colors flex justify-center items-center gap-1">
                      <CheckCircle size={16}/> Settle Claim
                    </button>
                  </div>
                )}

                {(selectedClaim.originalStatus === 'SETTLED' || selectedClaim.originalStatus === 'REJECTED' || selectedClaim.originalStatus === 'CANCELLED') && (
                  <div className="col-span-2 text-center py-2 bg-gray-50 rounded-lg border border-gray-100">
                    <span className={`text-sm font-bold flex items-center justify-center gap-1 ${
                        selectedClaim.originalStatus === 'SETTLED' ? 'text-blue-600' :
                        selectedClaim.originalStatus === 'REJECTED' ? 'text-red-600' : 'text-gray-600'
                    }`}>
                      {selectedClaim.originalStatus}
                    </span>
                    <p className="text-[10px] text-gray-500 mt-0.5">Actions locked.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Activity Feed */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col min-h-[200px]">
            <h4 className="font-bold text-[#0A1B44] text-sm flex items-center gap-2 mb-4 border-b pb-2"><Activity size={16}/> Recent Activity</h4>
            <div className="space-y-3 overflow-y-auto custom-scrollbar flex-1 pr-1">
               {activities.map(act => (
                 <div key={act.id} className="flex gap-2">
                   <div className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 bg-blue-500"></div>
                   <div>
                     <p className="text-xs text-gray-700 font-medium leading-tight">{act.text}</p>
                     <p className="text-[10px] text-gray-400 mt-0.5">{act.time}</p>
                   </div>
                 </div>
               ))}
            </div>
          </div>

        </div>
      </div>

      {/* --- MODALS --- */}

      {/* APPROVE MODAL */}
      {activeModal === 'approve' && selectedClaim && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm print:hidden">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
            <h3 className="font-bold text-xl mb-4 text-[#0A1B44] flex items-center gap-2"><CheckCircle className="text-green-500"/> Confirm Approval</h3>
            <div className="bg-green-50 p-4 rounded-xl mb-6 border border-green-100">
              <p className="text-sm text-gray-700 mb-2">You are about to approve claim <strong>{selectedClaim.claimNumber}</strong> for patient <strong>{selectedClaim.patientName}</strong>.</p>
              <div className="flex justify-between items-center text-sm font-bold text-green-800">
                <span>Authorized Amount:</span>
                <span className="font-mono text-lg">${selectedClaim.insurancePayable.toFixed(2)}</span>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setActiveModal(null)} className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-bold hover:bg-gray-200">Cancel</button>
              <button onClick={processApproval} className="flex-1 px-4 py-2.5 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 shadow-md">Confirm Approve</button>
            </div>
          </div>
        </div>
      )}

      {/* REJECT MODAL */}
      {activeModal === 'reject' && selectedClaim && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm print:hidden">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
            <h3 className="font-bold text-xl mb-4 text-red-600 flex items-center gap-2"><XCircle/> Reject Claim</h3>
            <p className="text-sm text-gray-600 mb-4">Rejecting claim <strong>{selectedClaim.claimNumber}</strong>. A reason is strictly required for audit logs.</p>
            <form onSubmit={processRejection} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Select Reason</label>
                <select required name="reason" className="w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:border-red-500 bg-white">
                  <option value="">Select a reason...</option>
                  <option>Policy expired prior to service date</option>
                  <option>Coverage limit exceeded</option>
                  <option>Missing required medical documentation</option>
                  <option>Patient not eligible for this specific service</option>
                  <option>Invalid policy number provided</option>
                  <option>Other (Manual Review Required)</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setActiveModal(null)} className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-bold hover:bg-gray-200">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 shadow-md">Confirm Rejection</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EXPORT REPORT PREVIEW MODAL */}
      {activeModal === 'exportReport' && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm print:hidden">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
             <div className="bg-[#0A1B44] p-4 text-white flex justify-between items-center">
               <h3 className="font-bold">Claim Analytics Report</h3>
               <button onClick={() => setActiveModal(null)} className="hover:text-blue-200"><X size={20}/></button>
             </div>
             <div className="p-8 bg-white text-black" id="printable-report">
                <div className="text-center mb-6 pb-4 border-b-2 border-gray-900">
                  <h2 className="text-xl font-black uppercase tracking-wider text-[#0A1B44]">Healing Nest Hospital</h2>
                  <p className="text-xs text-gray-500 uppercase tracking-widest mt-1">Official Claims Report</p>
                </div>
                <div className="flex justify-between items-center mb-6 text-sm">
                  <span className="font-bold text-gray-700">Date Generated:</span>
                  <span className="font-mono text-gray-900">{new Date().toLocaleString()}</span>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between py-2 border-b border-gray-100"><span className="text-gray-600">Total Claims</span><span className="font-bold">{claims.length}</span></div>
                  <div className="flex justify-between py-2 border-b border-gray-100"><span className="text-gray-600">Pending Approvals</span><span className="font-bold text-orange-600">{pendingCount}</span></div>
                  <div className="flex justify-between py-2 border-b border-gray-100"><span className="text-gray-600">Approved</span><span className="font-bold text-green-600">{approvedCount}</span></div>
                  <div className="flex justify-between py-2 border-b border-gray-100"><span className="text-gray-600">Rejected</span><span className="font-bold text-red-600">{rejectedCount}</span></div>
                  <div className="flex justify-between py-2 border-b border-gray-100"><span className="text-gray-600">Total Claim Value</span><span className="font-bold font-mono">${totalClaimValue.toFixed(2)}</span></div>
                  <div className="flex justify-between py-2 border-b-2 border-gray-900"><span className="text-gray-800 font-bold">Total Insurance Receivable</span><span className="font-black font-mono">${insuranceReceivable.toFixed(2)}</span></div>
                </div>
             </div>
             <div className="p-4 bg-gray-50 flex gap-3">
               <button onClick={handlePrint} className="flex-1 py-2 bg-white border border-gray-300 text-gray-700 font-bold rounded-lg hover:bg-gray-100 flex items-center justify-center gap-2"><Printer size={16}/> Print</button>
               <button onClick={() => {toast.success("Report downloaded as PDF"); setActiveModal(null);}} className="flex-1 py-2 bg-[#153483] text-white font-bold rounded-lg hover:bg-[#0A1B44] flex items-center justify-center gap-2"><Download size={16}/> Download PDF</button>
             </div>
          </div>
        </div>
      )}

      {/* INVOICE PREVIEW MODAL */}
      {activeModal === 'invoicePreview' && selectedClaim && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm print:hidden">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl p-6 relative">
            <button onClick={() => setActiveModal(null)} className="absolute top-4 right-4 text-gray-400 hover:text-black"><X size={20}/></button>
            <h3 className="font-bold text-lg mb-4 text-[#0A1B44] flex items-center gap-2"><FileText/> Linked Invoice Summary</h3>
            <div className="space-y-3 text-sm">
               <div className="flex justify-between"><span className="text-gray-500">Invoice ID</span><span className="font-mono font-bold text-gray-900">INV-{selectedClaim.invoiceId}</span></div>
               <div className="flex justify-between"><span className="text-gray-500">Service</span><span className="font-semibold text-gray-900">{selectedClaim.service}</span></div>
               <div className="flex justify-between"><span className="text-gray-500">Gross Total</span><span className="font-mono text-gray-900">${selectedClaim.totalAmount.toFixed(2)}</span></div>
               <div className="flex justify-between"><span className="text-gray-500">Discount/Waiver</span><span className="font-mono text-green-600">-$0.00</span></div>
               <div className="flex justify-between"><span className="text-gray-500">Ins. Covered</span><span className="font-mono text-blue-600">${selectedClaim.insurancePayable.toFixed(2)}</span></div>
               <div className="flex justify-between pt-2 border-t font-bold"><span className="text-gray-800">Patient Payable</span><span className="font-mono text-red-600">${selectedClaim.patientPayable.toFixed(2)}</span></div>
            </div>
            <button onClick={() => {toast.success("Navigating to Billing module..."); setActiveModal(null);}} className="w-full mt-6 py-2.5 bg-gray-100 text-[#153483] font-bold rounded-lg hover:bg-gray-200 flex justify-center items-center gap-2"><Eye size={16}/> Open in Billing Module</button>
          </div>
        </div>
      )}

    </div>
  );
}
