import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Plus, Calendar, FileText, ChevronDown, Check, X, ShieldAlert, Eye, Edit2 } from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import axios from "axios";

export default function PatientAdmissions() {
  const navigate = useNavigate();
  const [admissions, setAdmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter states
  const [hospital, setHospital] = useState("Central Hospital - Main");
  const [wardFilter, setWardFilter] = useState("All Wards");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [consultantFilter, setConsultantFilter] = useState("All Consultants");
  const [searchTerm, setSearchTerm] = useState("");

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  const fetchAdmissions = async () => {
    setLoading(true);
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const response = await axios.get(`${API_BASE_URL}/api/inpatient`, { headers });
      setAdmissions(response.data);
    } catch (error) {
      console.error("Error fetching admissions:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmissions();
  }, []);

  const handleExportCSV = () => {
    const headers = "Admission No,Patient Name,Age/Gender,Date of Admission,Location/Ward/Bed,Discharge Date,Status\n";
    const rows = filteredAdmissions.map(a => 
      `ADM-2026-${a.id},${a.patientName},"${a.patientId}",${a.admissionDate},"${a.ward} / Bed ${a.room}",${a.dischargeDate || 'Expected: N/A'},${a.status}`
    ).join("\n");
    
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "patient_admissions.csv");
    link.click();
  };

  // Unique lists for filtering dropdowns
  const uniqueWards = useMemo(() => {
    const wards = Array.from(new Set(admissions.map(a => a.ward).filter(Boolean)));
    return ["All Wards", ...wards];
  }, [admissions]);

  const uniqueConsultants = useMemo(() => {
    const docs = Array.from(new Set(admissions.map(a => a.doctorName).filter(Boolean)));
    return ["All Consultants", ...docs];
  }, [admissions]);

  const filteredAdmissions = useMemo(() => {
    return admissions.filter(a => {
      const matchWard = wardFilter === "All Wards" || a.ward === wardFilter;
      const matchConsultant = consultantFilter === "All Consultants" || a.doctorName === consultantFilter;
      const matchSearch = !searchTerm.trim() || 
        (a.patientName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (a.patientId || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (a.diagnosis || "").toLowerCase().includes(searchTerm.toLowerCase());
      
      return matchWard && matchConsultant && matchSearch;
    });
  }, [admissions, wardFilter, consultantFilter, searchTerm]);

  // Statistics
  const bedOccupancy = 84; 
  const pendingClearances = {
    billing: 12,
    pharmacy: 8,
    lab: 5
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-6 py-4">
        {/* Header Breadcrumb */}
        <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest text-left">
          Registration / Admission List
        </div>

        {/* Title Block */}
        <div className="flex justify-between items-center">
          <div className="text-left">
            <h1 className="text-3xl font-black text-gray-900">Patient Admission</h1>
            <p className="text-sm text-gray-500 mt-1">Manage and track hospital inpatient admissions and movements.</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={handleExportCSV}
              className="flex items-center gap-2 border border-gray-300 rounded-xl px-5 py-2.5 bg-white text-gray-700 text-sm font-semibold hover:bg-gray-50 active:scale-95 transition"
            >
              Export CSV
            </button>
            <button 
              onClick={() => navigate("/nurse/admissions/intake")}
              className="flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-2.5 text-white text-sm font-bold shadow-md hover:bg-blue-800 active:scale-95 transition"
            >
              <Plus size={16} strokeWidth={2.5} />
              Admit Patient
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm grid grid-cols-1 md:grid-cols-6 gap-4 text-left">
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Hospital</label>
            <select 
              value={hospital} 
              onChange={(e) => setHospital(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none"
            >
              <option>Central Hospital - Main</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Ward/Location</label>
            <select 
              value={wardFilter} 
              onChange={(e) => setWardFilter(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none"
            >
              {uniqueWards.map(w => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">From Date</label>
            <input 
              type="date" 
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">To Date</label>
            <input 
              type="date" 
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Admitting Consultant</label>
            <select 
              value={consultantFilter} 
              onChange={(e) => setConsultantFilter(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none"
            >
              {uniqueConsultants.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button 
              type="button"
              className="w-full bg-blue-900 text-white rounded-xl py-2.5 text-xs font-bold shadow-sm hover:bg-blue-800 transition active:scale-95 h-[42px]"
            >
              Filter Results
            </button>
          </div>
        </div>


        {/* Table & Data */}
        <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.02)] border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-blue-900/5 border-b border-gray-100 text-left text-xs font-bold text-blue-950 uppercase tracking-widest">
                  <th className="py-4 px-6">Admission No</th>
                  <th className="py-4 px-6">Patient Name</th>
                  <th className="py-4 px-6">Age/Gender</th>
                  <th className="py-4 px-6">Date of Admission</th>
                  <th className="py-4 px-6">Location/Ward/Bed</th>
                  <th className="py-4 px-6">Discharge Date</th>
                  <th className="py-4 px-6 text-center">Status</th>
                  <th className="py-4 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-sm font-medium text-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-400 italic">
                      Loading admissions data...
                    </td>
                  </tr>
                ) : filteredAdmissions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-400 italic">
                      No matching patient admissions found.
                    </td>
                  </tr>
                ) : (
                  filteredAdmissions.map((a) => (
                    <tr key={a.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-5 px-6 font-bold text-blue-900">
                        ADM-2026-{String(a.id).padStart(4, "0")}
                      </td>
                      <td className="py-5 px-6">
                        <div>
                          <p className="font-bold text-gray-900">{a.patientName}</p>
                          <p className="text-xs text-gray-400 mt-0.5">MRN: {a.patientId}</p>
                        </div>
                      </td>
                      <td className="py-5 px-6">{a.age || "N/A"} Y / {a.gender || "N/A"}</td>
                      <td className="py-5 px-6">
                        <div>
                          <p className="font-semibold text-gray-800">{a.admissionDate}</p>
                          <p className="text-xs text-gray-400 mt-0.5">09:15 AM</p>
                        </div>
                      </td>
                      <td className="py-5 px-6">
                        <div className="flex items-center gap-2 text-gray-700">
                          <span>🛏️</span>
                          <span>{a.ward} / Bed {a.room}</span>
                        </div>
                      </td>
                      <td className="py-5 px-6 text-gray-600">
                        {a.dischargeDate ? a.dischargeDate : <span className="text-gray-400">Not scheduled</span>}
                      </td>
                      <td className="py-5 px-6 text-center">
                        <span className={`inline-flex px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                          (a.status || 'admitted').toLowerCase() === 'critical' ? 'bg-red-50 text-red-600' :
                          (a.status || 'admitted').toLowerCase() === 'discharged' ? 'bg-gray-100 text-gray-500' :
                          'bg-green-50 text-green-700'
                        }`}>
                          {a.status || 'ADMITTED'}
                        </span>
                      </td>
                      <td className="py-5 px-6 text-center">
                        <div className="flex justify-center gap-3">
                          <button 
                            className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-blue-600 transition"
                            title="View Patient Chart"
                          >
                            <Eye size={16} />
                          </button>
                          <button 
                            onClick={() => navigate(`/nurse/discharge-management`)}
                            className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-amber-600 transition"
                            title="Discharge Checklist"
                          >
                            <Edit2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom Panel Widgets */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
          {/* Total Admissions Today */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center flex-shrink-0">
              <Plus size={24} />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Admissions Today</p>
              <p className="text-2xl font-black text-blue-950 mt-0.5">12</p>
              <p className="text-[10px] text-green-600 font-bold mt-0.5">+2 vs yesterday</p>
            </div>
          </div>

          {/* Total Discharges Today */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-green-50 text-green-700 flex items-center justify-center flex-shrink-0">
              <Check size={24} />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Discharges Today</p>
              <p className="text-2xl font-black text-blue-950 mt-0.5">8</p>
              <p className="text-[10px] text-gray-500 font-semibold mt-0.5">5 cleared, 3 pending</p>
            </div>
          </div>

          {/* Emergency Admissions */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center flex-shrink-0">
              <ShieldAlert size={24} />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Emergency Admissions</p>
              <p className="text-2xl font-black text-red-650 mt-0.5">5</p>
              <p className="text-[10px] text-red-600 font-bold mt-0.5">Requires immediate triage</p>
            </div>
          </div>

          {/* Bed Occupancy Rate */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex flex-col justify-between">
            <div className="flex justify-between items-center">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Bed Occupancy Rate</p>
              <span className="text-lg font-black text-blue-900">{bedOccupancy}%</span>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mt-3">
              <div className="bg-blue-900 h-full rounded-full" style={{ width: `${bedOccupancy}%` }}></div>
            </div>
            <p className="text-[10px] text-gray-405 mt-2 font-medium">40 of 48 beds occupied</p>
          </div>
        </div>
      </div>
    </NurseLayout>

  );
}
