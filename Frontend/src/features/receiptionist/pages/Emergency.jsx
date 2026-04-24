import React, { useState, useEffect } from "react";
import {
  AlertCircle,
  Clock,
  Users,
  Activity,
  Plus,
  Search,
  MoreVertical,
  ArrowRight,
  ShieldAlert,
  UserPlus,
  Phone,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Trash2,
  Pencil,
  Eye
} from "lucide-react";
import Swal from "sweetalert2";

const API_HOST = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

const Emergency = () => {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [entryMode, setEntryMode] = useState("normal"); // "normal" or "critical"
  const [formData, setFormData] = useState({
    patientName: "",
    age: "",
    gender: "Male",
    condition: "Stable",
    contactNumber: "",
    emergencyType: "Medical",
    notes: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [editingCase, setEditingCase] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchCases();
  }, []);

  const fetchCases = async () => {
    try {
      const response = await fetch(`${API_HOST}/api/receptionist/emergency`);
      if (response.ok) {
        const data = await response.json();
        setCases(data);
      }
    } catch (err) {
      console.error("Failed to fetch emergency cases:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const formatDateTime = (isoString) => {
    if (!isoString) return "--:--";
    const date = new Date(isoString);
    const dateStr = date.toLocaleDateString([], { day: '2-digit', month: 'short' });
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    return `${dateStr} ${timeStr}`;
  };

  const getLocalISOString = () => {
    const now = new Date();
    const tzOffset = now.getTimezoneOffset() * 60000;
    return new Date(now - tzOffset).toISOString().slice(0, -1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    // Validate contact number (if in normal mode)
    if (entryMode === "normal") {
      const phoneClean = formData.contactNumber.replace(/\D/g, "");
      if (phoneClean.length !== 10) {
        setErrors({ contact: "Must be exactly 10 digits" });
        return;
      }
    }

    // Ensure all mandatory fields are filled (basic HTML required fallback check)
    if (!formData.patientName || !formData.age || !formData.gender || !formData.condition || !formData.notes) {
      Swal.fire("Missing Info", "Please fill all required fields.", "warning");
      return;
    }

    setSubmitting(true);
    try {
      const url = editingCase
        ? `${API_HOST}/api/receptionist/emergency/${editingCase.id}`
        : `${API_HOST}/api/receptionist/emergency`;

      const method = editingCase ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          status: editingCase ? editingCase.status : "Waiting",
          arrivalTime: editingCase ? editingCase.arrivalTime : getLocalISOString()
        })
      });

      if (response.ok) {
        const isUpdate = !!editingCase;
        setFormData({
          patientName: "",
          age: "",
          gender: "Male",
          condition: "Stable",
          contactNumber: "",
          emergencyType: "Medical",
          notes: ""
        });
        setEditingCase(null);
        setEntryMode("normal");
        fetchCases();

        Swal.fire({
          title: isUpdate ? "Updated!" : "Registered!",
          text: isUpdate ? "Case details have been successfully updated." : "Emergency case has been registered successfully.",
          icon: "success",
          timer: 1500,
          showConfirmButton: false,
          confirmButtonColor: "#53B4E4",
          borderRadius: "16px"
        });
      }
    } catch (err) {
      console.error("Failed to submit emergency case:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (c) => {
    setEditingCase(c);
    setFormData({
      patientName: c.patientName,
      age: c.age || "",
      gender: c.gender,
      condition: c.condition,
      contactNumber: c.contactNumber || "",
      emergencyType: c.emergencyType || "Medical",
      notes: c.notes || ""
    });
    setEntryMode(c.condition === "Critical" ? "critical" : "normal");
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateStatus = async (id, newStatus) => {
    try {
      const response = await fetch(`${API_HOST}/api/receptionist/emergency/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newStatus)
      });
      if (response.ok) fetchCases();
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  const viewCase = (c) => {
    Swal.fire({
      title: `<span style="font-size: 1.2rem; font-weight: 800; color: #111827;">${c.patientName}</span> <br/> <span style="font-size: 0.7rem; color: #6B7280; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;">${c.caseNumber}</span>`,
      html: `
        <div style="text-align: left; padding-top: 1rem; border-top: 1px solid #F3F4F6; margin-top: 1rem;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
            <div>
              <p style="font-size: 10px; font-weight: 700; color: #9CA3AF; text-transform: uppercase; margin-bottom: 4px;">Patient ID</p>
              <p style="font-size: 13px; font-weight: 600; color: #374151;">${c.patientId || 'Not Assigned'}</p>
            </div>
            <div>
              <p style="font-size: 10px; font-weight: 700; color: #9CA3AF; text-transform: uppercase; margin-bottom: 4px;">Arrival Time</p>
              <p style="font-size: 13px; font-weight: 600; color: #374151;">${formatDateTime(c.arrivalTime)}</p>
            </div>
            <div>
              <p style="font-size: 10px; font-weight: 700; color: #9CA3AF; text-transform: uppercase; margin-bottom: 4px;">Age / Gender</p>
              <p style="font-size: 13px; font-weight: 600; color: #374151;">${c.age} Y • ${c.gender}</p>
            </div>
            <div>
              <p style="font-size: 10px; font-weight: 700; color: #9CA3AF; text-transform: uppercase; margin-bottom: 4px;">Contact</p>
              <p style="font-size: 13px; font-weight: 600; color: #374151;">${c.contactNumber || 'N/A'}</p>
            </div>
            <div>
              <p style="font-size: 10px; font-weight: 700; color: #9CA3AF; text-transform: uppercase; margin-bottom: 4px;">Condition</p>
              <span style="font-size: 11px; font-weight: 800; color: ${c.condition === 'Critical' ? '#EF4444' : '#53B4E4'}; text-transform: uppercase;">${c.condition}</span>
            </div>
            <div>
              <p style="font-size: 10px; font-weight: 700; color: #9CA3AF; text-transform: uppercase; margin-bottom: 4px;">Case Type</p>
              <p style="font-size: 13px; font-weight: 600; color: #374151;">${c.emergencyType}</p>
            </div>
          </div>
          <div style="padding-top: 1rem; border-top: 1px solid #F9FAFB;">
            <p style="font-size: 10px; font-weight: 700; color: #9CA3AF; text-transform: uppercase; margin-bottom: 8px;">Brief Notes</p>
            <div style="background: #F9FAFB; padding: 12px; border-radius: 12px; border: 1px solid #F3F4F6; font-size: 13px; font-style: italic; color: #4B5563; line-height: 1.5;">
              ${c.notes || 'No additional notes provided.'}
            </div>
          </div>
        </div>
      `,
      showConfirmButton: true,
      confirmButtonText: "CLOSE",
      confirmButtonColor: "#53B4E4",
      background: "#ffffff",
      borderRadius: "16px",
      customClass: {
        popup: 'rounded-2xl border-none shadow-2xl',
        confirmButton: 'rounded-xl font-bold px-10 py-3 text-xs tracking-widest'
      }
    });
  };

  const deleteCase = async (id) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You will not be able to recover this emergency case record!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#EF4444",
      cancelButtonColor: "#94A3B8",
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
      background: "#ffffff",
      borderRadius: "16px",
      customClass: {
        popup: "rounded-2xl border-none shadow-2xl",
        title: "font-bold text-gray-900",
        confirmButton: "rounded-xl font-bold px-6 py-3",
        cancelButton: "rounded-xl font-bold px-6 py-3"
      }
    });

    if (result.isConfirmed) {
      try {
        const response = await fetch(`${API_HOST}/api/receptionist/emergency/${id}`, {
          method: "DELETE"
        });
        if (response.ok) {
          fetchCases();
          Swal.fire({
            title: "Deleted!",
            text: "The emergency case has been removed.",
            icon: "success",
            confirmButtonColor: "#53B4E4",
            borderRadius: "16px"
          });
        }
      } catch (err) {
        console.error("Failed to delete case:", err);
        Swal.fire("Error!", "Failed to delete the case.", "error");
      }
    }
  };

  const stats = {
    total: cases.length,
    critical: cases.filter(c => c.condition === "Critical").length,
    waiting: cases.filter(c => c.status === "Waiting").length,
    triage: cases.filter(c => c.status === "Triage").length
  };

  return (
    <div className="min-h-full bg-gray-50/50 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Accident & Emergency
          </h1>
          <p className="text-sm text-gray-500 mt-1">Emergency Registration & Case Management</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <StatCard icon={<Activity className="text-blue-600" />} label="Total Cases" value={stats.total} color="blue" />
        <StatCard icon={<ShieldAlert className="text-red-600" />} label="Critical" value={stats.critical} color="red" />
        <StatCard icon={<Clock className="text-amber-600" />} label="Waiting" value={stats.waiting} color="amber" />
        <StatCard icon={<Users className="text-emerald-600" />} label="Under Triage" value={stats.triage} color="emerald" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Registration Form */}
        <div className="xl:col-span-1">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden sticky top-6">
            <div className="p-1 flex bg-gray-50 border-b border-gray-100">
              <button
                onClick={() => {
                  setEntryMode("normal");
                  setFormData(prev => ({ ...prev, condition: "Stable" }));
                }}
                disabled={!!editingCase}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-xl transition-all ${entryMode === "normal"
                    ? "bg-white text-gray-900 shadow-sm border border-gray-200"
                    : "text-gray-400 hover:text-gray-600"
                  } ${editingCase && entryMode !== "normal" ? "opacity-30 cursor-not-allowed" : ""}`}
              >
                <UserPlus size={16} />
                Quick Entry
              </button>
              <button
                onClick={() => {
                  setEntryMode("critical");
                  setFormData(prev => ({ ...prev, condition: "Critical" }));
                }}
                disabled={!!editingCase}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-xl transition-all ${entryMode === "critical"
                    ? "bg-red-500 text-white shadow-lg shadow-red-200"
                    : "text-gray-400 hover:text-red-400"
                  } ${editingCase && entryMode !== "critical" ? "opacity-30 cursor-not-allowed" : ""}`}
              >
                <Activity size={16} />
                Critical Mode
              </button>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  {editingCase ? "Edit Case Details" : "New Registration"}
                </h4>
                {editingCase && (
                  <button
                    onClick={() => {
                      setEditingCase(null);
                      setFormData({
                        patientName: "", age: "", gender: "Male", condition: "Stable", contactNumber: "", emergencyType: "Medical", notes: ""
                      });
                    }}
                    className="text-[10px] font-bold text-gray-400 hover:text-red-500 transition-colors uppercase tracking-widest"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                    Patient Name <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <input
                    name="patientName"
                    value={formData.patientName}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/10 focus:border-red-500 transition-all font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                      Age <span className="text-red-500 ml-0.5">*</span>
                    </label>
                    <input
                      name="age"
                      type="number"
                      value={formData.age}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/10 focus:border-red-500 transition-all font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                      Gender <span className="text-red-500 ml-0.5">*</span>
                    </label>
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/10 focus:border-red-500 transition-all font-medium"
                    >
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                  </div>
                </div>

                {entryMode === "normal" && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                          Condition <span className="text-red-500 ml-0.5">*</span>
                        </label>
                        <select
                          name="condition"
                          value={formData.condition}
                          onChange={handleInputChange}
                          required
                          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/10 focus:border-red-500 transition-all font-medium"
                        >
                          <option>Stable</option>
                          <option>Unstable</option>
                          <option>Serious</option>
                          <option>Critical</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                          Type <span className="text-red-500 ml-0.5">*</span>
                        </label>
                        <select
                          name="emergencyType"
                          value={formData.emergencyType}
                          onChange={handleInputChange}
                          required
                          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/10 focus:border-red-500 transition-all font-medium"
                        >
                          <option>Medical</option>
                          <option>Accident</option>
                          <option>Trauma</option>
                          <option>Cardiac</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                        Contact Number <span className="text-red-500 ml-0.5">*</span>
                      </label>
                      <div className="relative">
                        <Phone size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          name="contactNumber"
                          value={formData.contactNumber}
                          onChange={handleInputChange}
                          required
                          maxLength={10}
                          className={`w-full pl-10 pr-4 py-2.5 bg-gray-50 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/10 transition-all font-medium ${errors.contact ? "border-red-500 ring-2 ring-red-500/10" : "border-gray-200 focus:border-red-500"
                            }`}
                        />
                      </div>
                      {errors.contact && (
                        <p className="text-[10px] text-red-500 font-bold mt-1 ml-1 flex items-center gap-1">
                          <AlertTriangle size={10} /> {errors.contact}
                        </p>
                      )}
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                    Brief Notes <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/10 focus:border-red-500 transition-all font-medium min-h-[100px] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${entryMode === "critical"
                    ? "bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-200"
                    : "bg-[#53B4E4] text-white hover:bg-[#45a0cf] shadow-lg shadow-blue-100"
                    }`}
                >
                  {submitting ? <Loader2 className="animate-spin" size={18} /> : (editingCase ? <CheckCircle2 size={18} /> : <Plus size={18} />)}
                  {editingCase ? "UPDATE CASE DETAILS" : (entryMode === "critical" ? "REGISTER CRITICAL CASE" : "REGISTER EMERGENCY CASE")}
                </button>

                {editingCase && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCase(null);
                      setFormData({
                        patientName: "", age: "", gender: "Male", condition: "Stable", contactNumber: "", emergencyType: "Medical", notes: ""
                      });
                      setEntryMode("normal");
                    }}
                    className="w-full py-2.5 rounded-xl text-xs font-bold text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-all uppercase tracking-widest"
                  >
                    Cancel Edit
                  </button>
                )}
              </form>
            </div>
          </div>
        </div>

        {/* Active Cases Table */}
        <div className="xl:col-span-2">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-160px)] min-h-[650px]">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                Active Cases
                <span className="px-2 py-0.5 bg-red-100 text-red-600 text-[10px] rounded-full uppercase tracking-wider">Live</span>
              </h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                <input
                  placeholder="Search cases..."
                  className="pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-[#53B4E4] transition-colors w-64"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {loading ? (
                <div className="p-12 flex flex-col items-center justify-center gap-3">
                  <Loader2 className="animate-spin text-[#53B4E4]" size={32} />
                  <p className="text-sm text-gray-400">Fetching live emergency data...</p>
                </div>
              ) : cases.length === 0 ? (
                <div className="p-12 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-500 mb-4">
                    <CheckCircle2 size={32} />
                  </div>
                  <h4 className="font-bold text-gray-900">No active emergencies</h4>
                  <p className="text-sm text-gray-500 mt-1">Ready to receive incoming cases</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-white z-10 border-b border-gray-100">
                      <tr className="bg-gray-50/50">
                        <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Case Info</th>
                        <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Condition</th>
                        <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Date & Time</th>
                        <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {cases.map((c) => (
                        <tr key={c.id} className="hover:bg-gray-50/50 transition-colors group">
                          <td className="px-6 py-4">
                            <div>
                              <p className="font-bold text-gray-900 text-sm">{c.patientName}</p>
                              <p className="text-[11px] text-gray-500 mt-0.5">
                                {c.caseNumber} • {c.age || '?'} Y • {c.gender}
                              </p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${c.condition === "Critical"
                              ? "bg-red-100 text-red-600"
                              : c.condition === "Serious"
                                ? "bg-amber-100 text-amber-600"
                                : "bg-blue-100 text-blue-600"
                              }`}>
                              <div className={`w-1.5 h-1.5 rounded-full ${c.condition === "Critical" ? "bg-red-500 animate-pulse" : c.condition === "Serious" ? "bg-amber-500" : "bg-blue-500"
                                }`} />
                              {c.condition}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Clock size={14} className="text-gray-400" />
                              {formatDateTime(c.arrivalTime)}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <select
                              value={c.status}
                              onChange={(e) => updateStatus(c.id, e.target.value)}
                              className="bg-gray-50 border border-gray-200 rounded-lg px-2 py-1 text-xs font-semibold text-gray-700 outline-none focus:border-[#53B4E4] transition-all"
                            >
                              <option>Waiting</option>
                              <option>Triage</option>
                              <option>Treated</option>
                              <option>Admitted</option>
                              <option>Discharged</option>
                            </select>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-0 transition-opacity">
                              <button
                                onClick={() => viewCase(c)}
                                className="text-[#53B4E4] hover:opacity-80 p-1 hover:bg-blue-50 rounded-lg transition-all"
                                title="View Details"
                              >
                                <Eye size={16} />
                              </button>
                              <button
                                onClick={() => startEdit(c)}
                                className="text-[#E4A812] hover:opacity-80 p-1 hover:bg-amber-50 rounded-lg transition-all"
                                title="Edit Case"
                              >
                                <Pencil size={16} />
                              </button>
                              <button
                                onClick={() => deleteCase(c.id)}
                                className="text-[#C40E0E] hover:opacity-80 p-1 hover:bg-red-50 rounded-lg transition-all"
                                title="Delete Case"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon, label, value, color }) => {
  const bgColors = {
    blue: "bg-blue-50",
    red: "bg-red-50",
    amber: "bg-amber-50",
    emerald: "bg-emerald-50"
  };
  return (
    <div className={`p-6 rounded-2xl border border-gray-100 shadow-sm ${bgColors[color]}`}>
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-sm">
          {icon}
        </div>
        <div>
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
        </div>
      </div>
    </div>
  );
};

export default Emergency;
