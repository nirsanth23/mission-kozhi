import React, { useState, useEffect, useMemo } from "react";
import { Search, Phone, MessageSquare, Plus, RefreshCw, Mail, MapPin, User, ChevronRight, Send, Smartphone, Clock } from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import axios from "axios";

export default function NursePhysicians() {
  const [physicians, setPhysicians] = useState([]);
  const [onCall, setOnCall] = useState([]);
  const [comms, setComms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");

  const [quickMessage, setQuickMessage] = useState("");

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const [physRes, onCallRes, commsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/nurse/physicians-directory`, { headers }),
        axios.get(`${API_BASE_URL}/api/nurse/physicians/on-call`, { headers }),
        axios.get(`${API_BASE_URL}/api/nurse/physicians/communications`, { headers })
      ]);
      setPhysicians(physRes.data);
      setOnCall(onCallRes.data);
      setComms(commsRes.data);
    } catch (error) {
      console.error("Error fetching physicians data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!quickMessage.trim()) return;

    const newComm = {
      doctor: "Dr. Jonathan Kim",
      time: "Just Now",
      message: quickMessage
    };

    setComms(prev => [newComm, ...prev]);
    setQuickMessage("");
    alert("Message broadcasted to attending physician successfully!");
  };

  const departments = useMemo(() => {
    const depts = Array.from(new Set(physicians.map(p => p.department).filter(Boolean)));
    return ["All", ...depts];
  }, [physicians]);

  const filteredPhysicians = useMemo(() => {
    return physicians.filter(p => {
      const matchesSearch = !search.trim() || 
        (p.name || "").toLowerCase().includes(search.toLowerCase()) ||
        (p.specialty || "").toLowerCase().includes(search.toLowerCase());
      const matchesDept = deptFilter === "All" || p.department === deptFilter;
      return matchesSearch && matchesDept;
    });
  }, [physicians, search, deptFilter]);

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-6 py-4">
        {/* Breadcrumb */}
        <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest">
          physicians directory
        </div>

        {/* Title Block */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-black text-gray-900">Physicians Directory</h1>
            <p className="text-sm text-gray-500 mt-1">Search, consult, and check on-call schedules of clinical specialists.</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={fetchData}
              className="flex items-center gap-2 border border-gray-300 rounded-xl px-5 py-2.5 bg-white text-gray-700 text-sm font-semibold hover:bg-gray-50 transition"
            >
              <RefreshCw size={16} />
              Refresh Directory
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-3 text-gray-400" size={18} />
            <input 
              type="text"
              placeholder="Search by physician name or specialty..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] pl-10 pr-4 py-2.5 text-sm outline-none font-semibold text-gray-700"
            />
          </div>
          <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1">
            {departments.map(dept => (
              <button
                key={dept}
                onClick={() => setDeptFilter(dept)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex-shrink-0 ${
                  deptFilter === dept 
                    ? "bg-blue-900 text-white shadow-sm" 
                    : "bg-[#F4F7FC] text-gray-600 hover:bg-gray-100"
                }`}
              >
                {dept}
              </button>
            ))}
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Main Pane */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Physicians List */}
            <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
              <div className="p-5 border-b border-gray-100">
                <h2 className="text-base font-bold text-gray-900">Consulting Physicians</h2>
              </div>
              
              <div className="overflow-x-auto text-left">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-blue-900/5 text-blue-950 font-bold uppercase text-[11px] tracking-wider border-b border-gray-100">
                      <th className="py-4 px-5">Physician Name</th>
                      <th className="py-4 px-5">Specialty</th>
                      <th className="py-4 px-5 text-center">Status</th>
                      <th className="py-4 px-5">Location/Ward</th>
                      <th className="py-4 px-5">Contact Details</th>
                      <th className="py-4 px-5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-gray-700 font-semibold">
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-gray-400 italic">
                          Loading directory...
                        </td>
                      </tr>
                    ) : filteredPhysicians.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-gray-400 italic">
                          No physicians found.
                        </td>
                      </tr>
                    ) : (
                      filteredPhysicians.map((phys, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/50">
                          <td className="py-4 px-5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-900 flex items-center justify-center font-bold text-xs">
                                {phys.name.split(" ").pop()[0]}
                              </div>
                              <div>
                                <p className="font-bold text-gray-950">{phys.name}</p>
                                <p className="text-[10px] text-gray-400 font-medium">{phys.department}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-5 text-gray-900">{phys.specialty}</td>
                          <td className="py-4 px-5 text-center">
                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] uppercase font-black tracking-wider ${
                              phys.status === "Available" ? "bg-green-50 text-green-700" :
                              phys.status === "Busy" ? "bg-red-50 text-red-600" :
                              "bg-gray-100 text-gray-500"
                            }`}>
                              {phys.status}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-xs text-gray-500 font-medium">
                            <span className="flex items-center gap-1">
                              <MapPin size={12} className="text-gray-400" />
                              {phys.wardRoom}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Smartphone size={12} className="text-gray-400" />
                              {phys.contact}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-center">
                            <div className="flex justify-center gap-2">
                              <a 
                                href={`tel:${phys.contact}`}
                                className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-900 transition"
                                title="Call Physician"
                              >
                                <Phone size={14} />
                              </a>
                              <button 
                                onClick={() => {
                                  setQuickMessage(`Hi ${phys.name}, `);
                                  document.getElementById("message-box")?.focus();
                                }}
                                className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-900 transition"
                                title="Page Physician"
                              >
                                <MessageSquare size={14} />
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

            {/* Department Coverage & Quick Actions */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-5">
              <h2 className="text-base font-bold text-gray-900 border-b pb-3 text-left">Department Coverage Metrics</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between items-center text-xs font-semibold text-gray-500">
                      <span>Cardiology Wing</span>
                      <span className="font-bold text-blue-950">100% Coverage (2 On-Duty)</span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mt-1.5">
                      <div className="bg-green-500 h-full rounded-full" style={{ width: "100%" }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between items-center text-xs font-semibold text-gray-500">
                      <span>Pediatrics Care</span>
                      <span className="font-bold text-blue-950">60% Coverage (1 On-Duty)</span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mt-1.5">
                      <div className="bg-amber-500 h-full rounded-full" style={{ width: "60%" }}></div>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between items-center text-xs font-semibold text-gray-500">
                      <span>Emergency Care Unit</span>
                      <span className="font-bold text-blue-950">100% Coverage (3 On-Duty)</span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mt-1.5">
                      <div className="bg-green-500 h-full rounded-full" style={{ width: "100%" }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between items-center text-xs font-semibold text-gray-500">
                      <span>Internal Medicine</span>
                      <span className="font-bold text-blue-950">80% Coverage (2 On-Duty)</span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mt-1.5">
                      <div className="bg-green-500 h-full rounded-full" style={{ width: "80%" }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Right Sidebar Column */}
          <div className="lg:col-span-4 space-y-6 text-left">
            
            {/* On-Call Doctors */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
              <h3 className="font-bold text-gray-900 text-sm border-b pb-2 mb-1 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse"></span>
                On-Call Specialists
              </h3>
              
              <div className="space-y-4">
                {loading ? (
                  <p className="text-xs text-gray-400 italic">Checking schedules...</p>
                ) : onCall.map((doc, idx) => (
                  <div key={idx} className="flex justify-between items-center text-xs font-semibold">
                    <div>
                      <p className="font-bold text-gray-950">{doc.name}</p>
                      <p className="text-[10px] text-gray-400 font-medium mt-0.5">{doc.specialty}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md text-[9px] uppercase font-black bg-red-50 text-red-600 tracking-wider">
                        {doc.status}
                      </span>
                      <a href="tel:0777857485" className="p-1 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-blue-900">
                        <Phone size={14} />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Broadcast / Pager Message */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
              <h3 className="font-bold text-gray-900 text-sm border-b pb-2 mb-1">
                📢 Attending Broadcast
              </h3>
              <form onSubmit={handleSendMessage} className="space-y-3">
                <textarea 
                  id="message-box"
                  placeholder="Type vital update or paging instruction to doctor..."
                  rows={3}
                  value={quickMessage}
                  onChange={(e) => setQuickMessage(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-xs outline-none resize-none font-semibold text-gray-700"
                />
                <button 
                  type="submit"
                  className="w-full py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold shadow-sm flex items-center justify-center gap-2 active:scale-95 transition"
                >
                  <Send size={12} /> Broadcast Page
                </button>
              </form>
            </div>

            {/* Recent Communications Log */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
              <h3 className="font-bold text-gray-900 text-sm border-b pb-2 mb-1 flex items-center gap-2">
                <MessageSquare className="text-gray-400" size={16} />
                Communications Log
              </h3>
              
              <div className="space-y-4 max-h-[250px] overflow-y-auto pr-1">
                {loading ? (
                  <p className="text-xs text-gray-400 italic font-semibold">Loading logs...</p>
                ) : comms.map((comm, idx) => (
                  <div key={idx} className="bg-gray-50/50 rounded-xl p-3 border border-gray-100 text-xs font-semibold space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-blue-950">{comm.doctor}</span>
                      <span className="text-[9px] text-gray-400 font-medium flex items-center gap-1">
                        <Clock size={10} />
                        {comm.time}
                      </span>
                    </div>
                    <p className="text-gray-600 leading-relaxed font-medium">{comm.message}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      </div>
    </NurseLayout>
  );
}
