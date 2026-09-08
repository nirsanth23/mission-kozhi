import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search, Shield, Save, FileText, CheckCircle, XCircle, AlertCircle, RefreshCw, ListFilter, ChevronLeft, ChevronRight, Edit3 } from "lucide-react";
import Swal from "sweetalert2";
import { getAuthHeaders } from "../services/receptionistService";

export default function Insurance() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryParams = new URLSearchParams(location.search);
  const urlPatientId = queryParams.get("patientId");
  const urlInvoiceId = queryParams.get("invoiceId");
  // --- Policy Update State ---
  const [searchNic, setSearchNic] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [patient, setPatient] = useState(null);
  const [isEditingPolicy, setIsEditingPolicy] = useState(false);
  
  const [policyForm, setPolicyForm] = useState({
    insuranceProvider: "",
    insurancePolicyNumber: ""
  });
  const [isSavingPolicy, setIsSavingPolicy] = useState(false);
  const [isInsuranceVerified, setIsInsuranceVerified] = useState(true);

  // --- Claims State ---
  const [claims, setClaims] = useState([]);
  const [isClaimsLoading, setIsClaimsLoading] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  
  // Filter States
  const [isClaimFilterOpen, setIsClaimFilterOpen] = useState(false);
  const [claimStatusFilter, setClaimStatusFilter] = useState("All");
  const [claimProviderFilter, setClaimProviderFilter] = useState("All");
  const [claimDateFilter, setClaimDateFilter] = useState("");

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;
  
  const [claimForm, setClaimForm] = useState({
    claimStatus: "Pending",
    approvedAmount: ""
  });
  const [isSavingClaim, setIsSavingClaim] = useState(false);

  // Fetch Claims
  const fetchClaims = async () => {
    setIsClaimsLoading(true);
    try {
      const res = await fetch("/api/receptionist/insurance-claims", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        setClaims(data.sort((a, b) => b.id - a.id));
      } else {
        throw new Error("Failed to fetch");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsClaimsLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims();
  }, []);

  const performSearch = async (searchTerm) => {
    if (!searchTerm.trim()) return;

    setIsSearching(true);
    setPatient(null);
    try {
      const term = searchTerm.trim().toUpperCase();
      let res = await fetch(`/api/patients/nic/${term}`, { headers: getAuthHeaders() });
      if (!res.ok) {
         res = await fetch(`/api/patients/${term}`, { headers: getAuthHeaders() });
      }

      if (res.ok) {
        const data = await res.json();
        setPatient(data);
        setPolicyForm({
          insuranceProvider: data.insuranceProvider || "",
          insurancePolicyNumber: data.insurancePolicyNumber || ""
        });
        const hasExisting = !!((data.insuranceProvider && data.insuranceProvider.trim()) || (data.insurancePolicyNumber && data.insurancePolicyNumber.trim()));
        setIsEditingPolicy(!hasExisting);
        setIsInsuranceVerified(true);
      } else {
        Swal.fire({ title: "Not Found", text: "No patient found with that NIC or ID.", icon: "warning", confirmButtonColor: "#061E8A" });
      }
    } catch (err) {
      console.error(err);
      Swal.fire({ title: "Error", text: "Failed to search patient.", icon: "error" });
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (urlPatientId) {
      setSearchNic(urlPatientId);
      performSearch(urlPatientId);
    }
  }, [urlPatientId]);

  // Handle Patient Search
  const handleSearch = (e) => {
    e.preventDefault();
    performSearch(searchNic);
  };

  // Handle Policy Save
  const handleSavePolicy = async (e) => {
    e.preventDefault();
    if (!patient) return;

    setIsSavingPolicy(true);
    try {
      const res = await fetch(`/api/patients/${patient.patientId}/insurance`, {
        method: "PUT",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(policyForm)
      });
      if (res.ok) {
        setPatient({
          ...patient,
          insuranceProvider: policyForm.insuranceProvider,
          insurancePolicyNumber: policyForm.insurancePolicyNumber
        });
        setIsEditingPolicy(false);
        setIsInsuranceVerified(true);

        if (urlInvoiceId) {
          // Trigger use-insurance for the pending bill automatically
          try {
            const billRes = await fetch(`/api/receptionist/inpatient-billing/${urlInvoiceId}/use-insurance`, {
              method: "POST",
              headers: getAuthHeaders()
            });
            if (billRes.ok) {
              Swal.fire({ title: "Success", text: "Insurance updated and claim submitted for invoice.", icon: "success", timer: 2000, showConfirmButton: false });
              setTimeout(() => navigate('/receptionist/billing?tab=inpatient'), 2000);
              return;
            } else {
              console.error("Failed to apply insurance to bill");
            }
          } catch(e) {
            console.error("Error applying insurance to bill", e);
          }
        }
        Swal.fire({ title: "Success", text: "Insurance policy updated successfully.", icon: "success", timer: 1500, showConfirmButton: false });
      } else {
        const errText = await res.text();
        throw new Error(errText || "Failed to update policy");
      }
    } catch (err) {
      console.error(err);
      Swal.fire({ title: "Error", text: err.message || "Failed to update insurance policy.", icon: "error", confirmButtonColor: "#061E8A" });
    } finally {
      setIsSavingPolicy(false);
    }
  };

  // Handle Claim Update
  const handleUpdateClaim = async (e) => {
    e.preventDefault();
    if (!selectedClaim) return;

    setIsSavingClaim(true);
    try {
      const payload = {
        claimStatus: claimForm.claimStatus,
        approvedAmount: parseFloat(claimForm.approvedAmount || 0)
      };

      const res = await fetch(`/api/receptionist/insurance-claims/${selectedClaim.claimId}`, {
        method: "PUT",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        Swal.fire({ title: "Success", text: "Claim status updated.", icon: "success", timer: 1500, showConfirmButton: false });
        setIsClaimModalOpen(false);
        fetchClaims();
      } else {
        throw new Error("Failed to update claim");
      }
    } catch (err) {
      console.error(err);
      Swal.fire({ title: "Error", text: "Failed to update insurance claim.", icon: "error", confirmButtonColor: "#061E8A" });
    } finally {
      setIsSavingClaim(false);
    }
  };

  const openClaimModal = (claim) => {
    setSelectedClaim(claim);
    const initialStatus = claim.claimStatus === "Pending" ? "Approved" : (claim.claimStatus || "Approved");
    let initialAmount = "";
    if (initialStatus === "Approved") {
      initialAmount = claim.totalBill || 0;
    } else if (initialStatus === "Partially Approved") {
      initialAmount = claim.approvedAmount && Number(claim.approvedAmount) > 0 ? claim.approvedAmount : "";
    } else if (initialStatus === "Rejected") {
      initialAmount = 0;
    }
    setClaimForm({
      claimStatus: initialStatus,
      approvedAmount: initialAmount
    });
    setIsClaimModalOpen(true);
  };

  // --- Filtering & Pagination Logic ---
  
  // Filter Claims
  const filteredClaims = claims.filter(claim => {
    const matchesStatus = claimStatusFilter === "All" || claim.claimStatus === claimStatusFilter;
    const matchesProvider = claimProviderFilter === "All" || claim.insuranceCompany === claimProviderFilter;
    const matchesDate = !claimDateFilter || claim.claimDate === claimDateFilter;
    return matchesStatus && matchesProvider && matchesDate;
  });

  // Calculate Pagination
  const totalPages = Math.ceil(filteredClaims.length / rowsPerPage);
  const paginatedClaims = filteredClaims.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  // Reset page to 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [claimStatusFilter, claimProviderFilter, claimDateFilter]);

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen p-8 font-['Inter',sans-serif]">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] font-['Inter',sans-serif] mb-2">Insurance Management</h1>
          <p className="text-[#6B7280] text-[14px] font-normal leading-[20px] font-['Inter',sans-serif]">Update patient policies and manage automated billing claims.</p>
        </div>
      </div>

      <div className="flex flex-col gap-8">
        
        {/* Top Section: Search and Details Side by Side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          
          {/* Top Left Column: Search Patient */}
          <div className="bg-white border border-[#C5C5D4] rounded-[12px] shadow-sm overflow-hidden flex flex-col h-full">
            <div className="p-6 border-b border-[#C5C5D4] bg-[#F8FAFC]">
              <h2 className="text-[18px] font-semibold text-[#0B1C30] flex items-center gap-2">
                <Search size={18} className="text-[#061E8A]"/> Search Patient
              </h2>
            </div>
            <div className="p-6 flex-1">
              <form onSubmit={handleSearch} className="flex gap-3 mb-6">
                <input
                  type="text"
                  placeholder="Enter Patient ID or NIC..."
                  value={searchNic}
                  onChange={(e) => setSearchNic(e.target.value)}
                  className="flex-1 h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]"
                  required
                />
                <button 
                  type="submit" 
                  disabled={isSearching}
                  className="h-11 px-6 bg-[#061E8A] hover:bg-[#0A2BA8] disabled:bg-gray-400 text-white font-bold rounded-lg text-[14px] transition-colors shadow-sm whitespace-nowrap cursor-pointer"
                >
                  {isSearching ? "Searching..." : "Search"}
                </button>
              </form>

              {patient ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex justify-between items-center pb-3 border-b border-slate-200">
                    <span className="text-gray-500 text-[12px] font-bold uppercase tracking-wider">Patient Info</span>
                    <span className="bg-green-100 text-green-700 text-[11px] px-2 py-0.5 rounded-full font-bold">Active</span>
                  </div>
                  <div>
                    <p className="text-[14px] font-bold text-gray-900">{patient.name}</p>
                    <p className="text-[12px] text-gray-500">ID: {patient.patientId} • NIC: {patient.nic}</p>
                  </div>
                  <div className="flex gap-4 pt-2">
                    <div>
                      <p className="text-[11px] text-gray-400 font-bold uppercase">Age / Gender</p>
                      <p className="text-[13px] font-semibold text-gray-700">{patient.age} Y / {patient.gender}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-gray-400 font-bold uppercase">Mobile</p>
                      <p className="text-[13px] font-semibold text-gray-700">{patient.mobileNumber || "N/A"}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 h-[190px]">
                  <Shield className="text-slate-300 mb-3" size={40} />
                  <p className="text-slate-500 font-medium text-[14px]">Search for a patient to view or update their insurance details.</p>
                </div>
              )}
            </div>
          </div>

          {/* Top Right Column: Insurance Details */}
          <div className="bg-white border border-[#C5C5D4] rounded-[12px] shadow-sm overflow-hidden flex flex-col h-full opacity-100 transition-opacity">
            <div className="p-6 border-b border-[#C5C5D4] bg-[#F8FAFC]">
              <h2 className="text-[18px] font-semibold text-[#0B1C30] flex items-center gap-2">
                <Shield size={18} className="text-[#061E8A]"/> Insurance Details
              </h2>
            </div>
            <div className="p-6 flex-1 flex flex-col">
              {!patient ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-gray-400 text-[14px]">
                  Select a patient first to update their policy details.
                </div>
              ) : (
                <form onSubmit={handleSavePolicy} className="space-y-6 flex flex-col h-full">
                  <div className="space-y-4 flex-1">
                    <div className="space-y-1.5">
                      <label className="text-[12px] font-bold tracking-wider text-[#64748B] uppercase block">Insurance Provider</label>
                      <select 
                        disabled={!isEditingPolicy}
                        value={policyForm.insuranceProvider} 
                        onChange={(e) => {
                          setPolicyForm({...policyForm, insuranceProvider: e.target.value});
                          setIsInsuranceVerified(false);
                        }}
                        style={{ color: '#0F172A', WebkitTextFillColor: '#0F172A', opacity: 1 }}
                        className={`w-full h-11 px-4 border rounded-lg text-sm transition-all font-semibold ${
                          !isEditingPolicy
                            ? "bg-[#F8FAFC] text-[#0F172A] border-[#CBD5E1] cursor-not-allowed opacity-100"
                            : "bg-white text-[#0F172A] border-[#CBD5E1] outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] cursor-pointer"
                        }`} 
                      >
                        <option value="">Select Provider...</option>
                        <option value="Aetna">Aetna</option>
                        <option value="Medicare">Medicare</option>
                        <option value="Sri Lanka Insurance">Sri Lanka Insurance</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[12px] font-bold tracking-wider text-[#64748B] uppercase block">Policy Number</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          disabled={!isEditingPolicy}
                          value={policyForm.insurancePolicyNumber} 
                          onChange={(e) => {
                            setPolicyForm({...policyForm, insurancePolicyNumber: e.target.value});
                            setIsInsuranceVerified(false);
                          }}
                          placeholder="e.g. POL-123456789"
                          style={{ color: '#0F172A', WebkitTextFillColor: '#0F172A', opacity: 1 }}
                          className={`w-full h-11 pl-4 pr-24 border rounded-lg text-sm transition-all font-semibold ${
                            !isEditingPolicy
                              ? "bg-[#F8FAFC] text-[#0F172A] border-[#CBD5E1] cursor-not-allowed opacity-100"
                              : "bg-white text-[#0F172A] border-[#CBD5E1] outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A]"
                          }`} 
                        />
                        {isInsuranceVerified && policyForm.insurancePolicyNumber ? (
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                            VERIFIED
                          </span>
                        ) : isEditingPolicy ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (policyForm.insurancePolicyNumber) {
                                setIsInsuranceVerified(true);
                                Swal.fire({ title: "Verified", text: "Policy verified successfully.", icon: "success", timer: 1500, showConfirmButton: false });
                              } else {
                                Swal.fire({ title: "Warning", text: "Please enter a policy number first.", icon: "warning", confirmButtonColor: "#061E8A" });
                              }
                            }}
                            className="absolute right-1 top-1 bottom-1 px-4 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#061E8A] text-[12px] font-bold rounded-md transition-colors border border-gray-200 cursor-pointer"
                          >
                            Verify
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  
                  <div className="pt-4 mt-auto">
                    {!isEditingPolicy ? (
                      <button 
                        type="button" 
                        onClick={() => setIsEditingPolicy(true)}
                        className="w-full px-6 py-3 bg-[#061E8A] hover:bg-[#0A2BA8] text-white font-bold rounded-lg text-[14px] transition-colors shadow-sm cursor-pointer flex items-center justify-center gap-2"
                      >
                        <Edit3 size={16} /> Edit Policy Details
                      </button>
                    ) : (
                      <div className="flex items-center gap-3">
                        {((patient.insuranceProvider && patient.insuranceProvider.trim()) || (patient.insurancePolicyNumber && patient.insurancePolicyNumber.trim())) && (
                          <button 
                            type="button"
                            onClick={() => {
                              setPolicyForm({
                                insuranceProvider: patient.insuranceProvider || "",
                                insurancePolicyNumber: patient.insurancePolicyNumber || ""
                              });
                              setIsInsuranceVerified(true);
                              setIsEditingPolicy(false);
                            }}
                            className="px-5 py-3 bg-white border border-[#CBD5E1] hover:bg-slate-50 text-[#334155] font-bold rounded-lg text-[14px] transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                        <button 
                          type="submit" 
                          disabled={isSavingPolicy || !isInsuranceVerified}
                          className="flex-1 px-6 py-3 bg-[#061E8A] hover:bg-[#0A2BA8] disabled:bg-gray-400 text-white font-bold rounded-lg text-[14px] transition-colors shadow-sm cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Save size={16} /> {isSavingPolicy ? "Saving..." : "Save Policy Details"}
                        </button>
                      </div>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>

        </div>

        {/* Bottom Section: Claims Table */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] shadow-sm flex flex-col">
          <div className="p-6 border-b border-[#C5C5D4] flex justify-between items-center bg-[#F8FAFC] rounded-t-[12px]">
            <div>
              <h2 className="text-[18px] font-semibold text-[#0B1C30]">Automated Claims List</h2>
              <p className="text-[13px] text-gray-500 mt-1">Claims automatically generated from inpatient bills.</p>
            </div>
            <div className="relative">
              <button 
                onClick={() => setIsClaimFilterOpen(!isClaimFilterOpen)}
                className="flex items-center gap-2 px-4 py-2 border border-[#C5C5D4] rounded-[8px] bg-white text-[#0B1C30] hover:bg-gray-50 transition cursor-pointer text-[13px] font-semibold"
              >
                <ListFilter size={14} /> Filter
              </button>
              
              {isClaimFilterOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg py-3 px-4 z-50">
                  <div className="mb-3">
                    <label className="text-[11px] font-bold text-gray-500 uppercase block mb-1">Status</label>
                    <select 
                      value={claimStatusFilter} 
                      onChange={(e) => setClaimStatusFilter(e.target.value)}
                      className="w-full h-8 px-2 border border-gray-300 rounded text-[12px] outline-none focus:border-[#061E8A] bg-white"
                    >
                      <option value="All">All Statuses</option>
                      <option value="Pending">Pending</option>
                      <option value="Partially Approved">Partially Approved</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="text-[11px] font-bold text-gray-500 uppercase block mb-1">Provider</label>
                    <select 
                      value={claimProviderFilter} 
                      onChange={(e) => setClaimProviderFilter(e.target.value)}
                      className="w-full h-8 px-2 border border-gray-300 rounded text-[12px] outline-none focus:border-[#061E8A] bg-white"
                    >
                      <option value="All">All Providers</option>
                      <option value="Aetna">Aetna</option>
                      <option value="Medicare">Medicare</option>
                      <option value="Sri Lanka Insurance">Sri Lanka Insurance</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-gray-500 uppercase block mb-1">Date</label>
                    <input 
                      type="date"
                      value={claimDateFilter}
                      onChange={(e) => setClaimDateFilter(e.target.value)}
                      className="w-full h-8 px-2 border border-gray-300 rounded text-[12px] outline-none focus:border-[#061E8A] bg-white"
                    />
                    {claimDateFilter && (
                      <button 
                        onClick={() => setClaimDateFilter("")}
                        className="text-[11px] text-red-500 mt-1 hover:underline cursor-pointer"
                      >
                        Clear Date
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#001261] text-white">
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-wider whitespace-nowrap">Claim ID</th>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-wider whitespace-nowrap">Date</th>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-wider whitespace-nowrap">Patient Name</th>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-wider whitespace-nowrap">Provider</th>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-wider text-right whitespace-nowrap">Total Bill</th>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-wider whitespace-nowrap">Status</th>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-wider text-center whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {isClaimsLoading ? (
                   <tr><td colSpan="7" className="text-center py-10 text-gray-500">Loading claims...</td></tr>
                ) : paginatedClaims.length === 0 ? (
                   <tr><td colSpan="7" className="text-center py-10 text-gray-500">No claims found.</td></tr>
                ) : (
                  paginatedClaims.map(claim => (
                    <tr key={claim.id} className="hover:bg-slate-50 transition-colors text-[13px]">
                      <td className="px-6 py-4 font-bold text-[#061E8A] whitespace-nowrap">
                        {claim.claimId}
                        <span className="block text-[11px] text-gray-500 font-normal mt-0.5">Inv: {claim.invoiceId}</span>
                      </td>
                      <td className="px-6 py-4 font-semibold text-gray-600 whitespace-nowrap">
                        {claim.claimDate ? new Date(claim.claimDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                      </td>
                      <td className="px-6 py-4 font-semibold text-[#0B1C30] whitespace-nowrap">{claim.patientName}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="block font-medium">{claim.insuranceCompany}</span>
                        <span className="text-[11px] text-gray-500">Pol: {claim.policyNumber}</span>
                      </td>
                      <td className="px-6 py-4 font-bold text-gray-900 text-right whitespace-nowrap">
                        Rs. {(() => {
                          if (claim.claimStatus === "Partially Approved") {
                            return (claim.approvedAmount !== undefined && claim.approvedAmount !== null ? Number(claim.approvedAmount) : 0).toFixed(2);
                          }
                          if (claim.claimStatus === "Approved") {
                            return (claim.approvedAmount && Number(claim.approvedAmount) > 0 ? Number(claim.approvedAmount) : (claim.totalBill || 0)).toFixed(2);
                          }
                          return (claim.totalBill || 0).toFixed(2);
                        })()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center justify-center min-w-[64px] px-2.5 h-[22px] rounded-full text-[10px] font-bold uppercase tracking-wide ${
                          claim.claimStatus === "Approved" ? "bg-[#DCFCE7] text-[#15803D]" :
                          claim.claimStatus === "Partially Approved" ? "bg-blue-100 text-blue-700" :
                          claim.claimStatus === "Pending" ? "bg-[#FEF3C7] text-[#B45309]" :
                          "bg-red-100 text-red-700"
                        }`}>
                          {claim.claimStatus === "Partially Approved" ? "PAR APPROVED" : claim.claimStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <button
                          onClick={() => openClaimModal(claim)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0F172A] text-[12px] font-semibold rounded-lg transition-colors cursor-pointer border border-gray-200"
                        >
                          Update Status
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-100 bg-[#F8FAFC] flex items-center justify-between rounded-b-[12px]">
              <p className="text-[13px] text-gray-500 font-medium">
                Showing <span className="font-bold text-gray-900">{(currentPage - 1) * rowsPerPage + 1}</span> to <span className="font-bold text-gray-900">{Math.min(currentPage * rowsPerPage, filteredClaims.length)}</span> of <span className="font-bold text-gray-900">{filteredClaims.length}</span> claims
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrevPage}
                  disabled={currentPage === 1}
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                <div className="text-[13px] font-semibold text-[#0B1C30] px-3 bg-white border border-gray-200 rounded-lg h-8 flex items-center justify-center">
                  {currentPage} / {totalPages}
                </div>
                <button
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages}
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Claim Update Modal */}
      {isClaimModalOpen && selectedClaim && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[16px] shadow-2xl w-full max-w-[450px] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#F8FAFC]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
                  <FileText size={18} className="text-blue-600" />
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-[#0F172A]">Update Claim</h3>
                  <p className="text-[12px] text-gray-500 font-medium">Claim #{selectedClaim.claimId}</p>
                </div>
              </div>
              <button onClick={() => setIsClaimModalOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-200 transition text-[#64748B] cursor-pointer">
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateClaim} className="p-6 space-y-5">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-[13px]">
                  <span className="text-gray-500">Invoice:</span>
                  <span className="font-bold">{selectedClaim.invoiceId}</span>
                </div>
                <div className="flex justify-between text-[13px]">
                  <span className="text-gray-500">Total Bill Amount:</span>
                  <span className="font-bold text-gray-900">Rs. {selectedClaim.totalBill?.toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">Provider Response Status</label>
                <select 
                  value={claimForm.claimStatus} 
                  onChange={(e) => {
                    const newStatus = e.target.value;
                    let newAmount = "";
                    if (newStatus === "Approved") {
                      newAmount = selectedClaim?.totalBill || 0;
                    } else if (newStatus === "Partially Approved") {
                      newAmount = ""; // Leave blank so user can enter the partial amount
                    } else if (newStatus === "Rejected") {
                      newAmount = 0;
                    }
                    setClaimForm({ ...claimForm, claimStatus: newStatus, approvedAmount: newAmount });
                  }}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A] cursor-pointer" 
                >
                  <option value="Pending">Pending (No Response Yet)</option>
                  <option value="Approved">Approved (Full Amount)</option>
                  <option value="Partially Approved">Partially Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              {(claimForm.claimStatus === "Approved" || claimForm.claimStatus === "Partially Approved") && (
                <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2">
                  <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">Approved Amount (Rs.)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    max={selectedClaim.totalBill}
                    value={claimForm.approvedAmount}
                    onChange={(e) => setClaimForm({...claimForm, approvedAmount: e.target.value})}
                    placeholder="Enter amount covered by insurance"
                    className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]"
                    required
                  />
                  <p className="text-[11px] text-gray-500 mt-1 flex items-center gap-1">
                    <AlertCircle size={12}/> The remaining balance will automatically be billed to the patient.
                  </p>
                </div>
              )}

              <div className="pt-2">
                <button 
                  type="submit" 
                  disabled={isSavingClaim}
                  className="w-full h-11 bg-[#061E8A] hover:bg-[#0A2BA8] disabled:bg-gray-400 text-white font-bold rounded-lg text-[14px] transition-colors shadow-sm cursor-pointer"
                >
                  {isSavingClaim ? "Processing..." : "Confirm Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
