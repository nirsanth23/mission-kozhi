import { useState, useEffect } from "react";
import axios from "axios";
import { 
  Search, 
  User, 
  Filter, 
  Plus, 
  Trash2, 
  Calendar, 
  Activity, 
  Clock, 
  ChevronRight,
  ClipboardList,
  Stethoscope,
  ChevronDown,
  Edit,
  Check,
  X
} from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import { nurseInpatientService } from "../api/nurseInpatientService";
import { useNurseProfile } from "../context/NurseProfileContext";

const VISIT_TYPES = ["Routine Round", "Emergency", "Post-Op Check", "Medication"];

export default function NurseInpatientServices() {
  const { profile } = useNurseProfile();
  const [activeTab, setActiveTab] = useState("inpatients");
  const [patientTypeTab, setPatientTypeTab] = useState("INPATIENT"); // INPATIENT or OUTPATIENT
  const [inpatients, setInpatients] = useState([]);
  const [outpatients, setOutpatients] = useState([]);
  const [serviceTypes, setServiceTypes] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [billing, setBilling] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBillingLoading, setIsBillingLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [openStatusMenu, setOpenStatusMenu] = useState(null); // patient id
  const [confirmDischarge, setConfirmDischarge] = useState(null); // patient object to discharge
  const [editingDischargeDate, setEditingDischargeDate] = useState(null); // patient id
  const [tempDischargeDate, setTempDischargeDate] = useState("");

  // Visit form
  const [visitForm, setVisitForm] = useState({
    patientId: "", visitType: "Routine Round", activities: "", notes: "",
  });

  // Service form
  const [serviceForm, setServiceForm] = useState({
    patientId: "", 
    selectedServices: [], // Array for multiple services
    quantity: 1, 
    details: "", 
    patientType: "INPATIENT"
  });

  useEffect(() => {
    loadData();
  }, []);

  // WHY: This function loads all core data at once (Inpatients, Outpatients, and Nursing Service types)
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [inp, out, svcTypes] = await Promise.all([
        nurseInpatientService.getInpatients(),
        nurseInpatientService.getOutpatients(),
        nurseInpatientService.getServiceTypes(),
      ]);
      setInpatients(inp);
      setOutpatients(out);
      setServiceTypes(svcTypes);
    } catch (e) {
      console.error("Error loading data:", e);
    } finally {
      setIsLoading(false);
    }
  };

  // WHY: This fetches nursing visits and extra services to calculate the current "Nursing Bill" subtotal
  const loadBilling = async (patientId) => {
    if (!patientId) { setBilling(null); return; }
    setIsBillingLoading(true);
    try {
      const [visits, services] = await Promise.all([
        nurseInpatientService.getVisitsByPatient(patientId),
        nurseInpatientService.getServicesByPatient(patientId)
      ]);
      
      const visitFeeTotal = visits.reduce((acc, v) => acc + (v.fee || 0), 0);
      const serviceFeeTotal = services.reduce((acc, s) => acc + (s.totalPrice || 0), 0);
      
      setBilling({
        visitCount: visits.length,
        visitFeeTotal,
        visits,
        serviceCount: services.length,
        serviceFeeTotal,
        services,
        grandTotal: visitFeeTotal + serviceFeeTotal
      });
    } catch (e) {
      console.error("Error loading billing:", e);
      setBilling(null);
    } finally {
      setIsBillingLoading(false);
    }
  };

  const selectPatient = (patient, type) => {
    setSelectedPatient({ ...patient, type });
    setVisitForm(prev => ({ ...prev, patientId: patient.patientId }));
    setServiceForm(prev => ({ ...prev, patientId: patient.patientId, patientType: type }));
    if (type === "INPATIENT") {
      loadBilling(patient.patientId);
    } else {
      setBilling(null); // No billing breakdown for outpatients yet in this view
    }
  };

  // WHY: Submits a "Nursing Round" which usually has a fixed fee (e.g. 500 LKR) in this system
  const submitVisit = async () => {
    if (!visitForm.patientId) return alert("Please select a patient first!");
    try {
      const patient = inpatients.find(p => p.patientId === visitForm.patientId);
      await nurseInpatientService.addVisit({
        patientId: visitForm.patientId,
        nurseId: profile?.nurseId || "N-001",
        patientName: patient?.patientName || "",
        nurseName: profile?.name || "Nurse",
        visitType: visitForm.visitType,
        activities: visitForm.activities,
        notes: visitForm.notes,
      });
      setStatusMsg("✅ Nursing visit logged successfully!");
      setVisitForm({ patientId: visitForm.patientId, visitType: "Routine Round", activities: "", notes: "" });
      loadBilling(visitForm.patientId);
      setTimeout(() => setStatusMsg(""), 3000);
    } catch (error) {
      console.error("Error logging visit:", error);
      setStatusMsg("❌ Failed to log visit.");
    }
  };

  // ─── Submit Service ───
  const submitService = async () => {
    if (!serviceForm.patientId) return alert("Please select a patient first!");
    if (!serviceForm.selectedServices || serviceForm.selectedServices.length === 0) {
      return alert("Please select at least one service type!");
    }
    
    try {
      const patient = serviceForm.patientType === "INPATIENT" 
        ? inpatients.find(p => p.patientId === serviceForm.patientId)
        : outpatients.find(p => p.patientId === serviceForm.patientId);
        
      // Group all selected services into one string with prices in parentheses
      const allServiceNames = serviceForm.selectedServices.map(svcName => {
        const charge = serviceTypes.find(s => s.itemName === svcName)?.charge || 0;
        return `${svcName} (${Number(charge).toFixed(2)})`;
      }).join(" | ");
      
      await nurseInpatientService.addService({
        patientId: serviceForm.patientId,
        nurseId: profile?.nurseId || "N-001",
        patientName: patient?.patientName || patient?.name || "",
        nurseName: profile?.name || "Nurse",
        serviceType: allServiceNames,
        quantity: serviceForm.quantity,
        unitPrice: totalSelectedPrice, // This is the total price for 1 unit of this group
        totalPrice: totalSelectedPrice * serviceForm.quantity,
        details: serviceForm.details,
        patientType: serviceForm.patientType,
        status: "Pending",
      });

      setStatusMsg(`✅ Services logged successfully for ${serviceForm.patientType}!`);
      setServiceForm({ ...serviceForm, selectedServices: [], quantity: 1, details: "" });
      
      if (serviceForm.patientType === "INPATIENT") {
        loadBilling(serviceForm.patientId);
      }
      setTimeout(() => setStatusMsg(""), 3000);
    } catch (error) {
      console.error("Error logging services:", error);
      setStatusMsg("❌ Failed to log services.");
    }
  };

  const onDischarge = async (ip) => {
    // If not already in confirmation state, show the modal
    if (!confirmDischarge || confirmDischarge.id !== ip.id) {
      setConfirmDischarge(ip);
      return;
    }

    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL || ''}/api/inpatient/${ip.id}/discharge`, {}, {
        headers: { Authorization: `Bearer ${JSON.parse(localStorage.getItem('hms_session') || '{}').token}` }
      });
      setStatusMsg("✅ Patient discharged successfully!");
      setConfirmDischarge(null);
      loadData();
      setTimeout(() => setStatusMsg(""), 3000);
    } catch (error) {
      console.error("Error discharging:", error);
      alert("Failed to discharge patient.");
      setConfirmDischarge(null);
    }
  };

  const onUpdateDischargeDate = async (id, newDate) => {
    try {
      await axios.patch(`${import.meta.env.VITE_API_BASE_URL || ''}/api/inpatient/${id}/discharge-date`, { dischargeDate: newDate }, {
        headers: { Authorization: `Bearer ${JSON.parse(localStorage.getItem('hms_session') || '{}').token}` }
      });
      setStatusMsg("✅ Discharge date updated!");
      setEditingDischargeDate(null);
      loadData();
      setTimeout(() => setStatusMsg(""), 3000);
    } catch (error) {
      console.error("Error updating discharge date:", error);
      alert("Failed to update date.");
    }
  };

  const onReAdmit = async (ip) => {
    if (!window.confirm(`Are you sure you want to re-admit ${ip.patientName}?`)) return;
    try {
      await nurseInpatientService.reAdmitInpatient(ip.id);
      setStatusMsg("✅ Patient re-admitted successfully!");
      loadData();
      setTimeout(() => setStatusMsg(""), 3000);
    } catch (error) {
      console.error("Error re-admitting:", error);
      alert("Failed to re-admit patient.");
    }
  };

  // Calculate total price for all selected services
  const totalSelectedPrice = serviceForm.selectedServices.reduce((acc, svcName) => {
    const charge = serviceTypes.find(s => s.itemName === svcName)?.charge || 0;
    return acc + charge;
  }, 0);

  const tabs = [
    { key: "inpatients", label: "Patient List", icon: "🏥" },
    { key: "visit", label: "Log Visit (Inpatient Only)", icon: "📋" },
    { key: "service", label: "Log Extra Service", icon: "💉" },
  ];

  return (
    <NurseLayout title="Patient Services">
      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center gap-2 ${
              activeTab === tab.key
                ? "bg-[#53B4E4] text-white shadow-lg shadow-blue-200"
                : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            <span>{tab.icon}</span> {tab.label}
          </button>
        ))}
      </div>

      {/* Status Message */}
      {statusMsg && (
        <div className={`mb-4 px-4 py-3 rounded-xl text-sm font-semibold border transition-all ${
          statusMsg.includes("✅")
            ? "bg-green-50 border-green-200 text-green-700"
            : "bg-red-50 border-red-200 text-red-700"
        }`}>
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-12 gap-6">
        {/* Main Content */}
        <div className={`${selectedPatient ? "col-span-8" : "col-span-12"}`}>
          {/* ═══ TAB: Patient List ═══ */}
          {activeTab === "inpatients" && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <div className="flex gap-4">
                   <button 
                    onClick={() => setPatientTypeTab("INPATIENT")}
                    className={`pb-2 text-sm font-bold transition-all ${patientTypeTab === "INPATIENT" ? "text-[#53B4E4] border-b-2 border-[#53B4E4]" : "text-gray-400 hover:text-gray-600"}`}
                   >
                     Inpatients ({inpatients.filter(p => p.status !== "DISCHARGED").length})
                   </button>
                   <button 
                    onClick={() => setPatientTypeTab("OUTPATIENT")}
                    className={`pb-2 text-sm font-bold transition-all ${patientTypeTab === "OUTPATIENT" ? "text-[#53B4E4] border-b-2 border-[#53B4E4]" : "text-gray-400 hover:text-gray-600"}`}
                   >
                     Outpatients ({outpatients.filter(op => !inpatients.some(ip => ip.patientId === op.patientId && ip.status !== "DISCHARGED")).length})
                   </button>
                </div>
              </div>

              {isLoading ? (
                <div className="text-center py-16 text-gray-400">Loading patients...</div>
              ) : (
                <>
                  {patientTypeTab === "INPATIENT" ? (
                    <>
                      <div className="bg-[#F1F1F1] px-6 py-3 grid grid-cols-[85px_1.5fr_1fr_60px_1.5fr_110px_90px_90px] gap-4 text-sm font-semibold text-gray-700 font-[Poppins] [scrollbar-gutter:stable]">
                        <div>Patient ID</div>
                        <div>Name</div>
                        <div>Ward</div>
                        <div className="text-center">Room</div>
                        <div>Diagnosis</div>
                        <div className="text-center">Discharge</div>
                        <div className="text-center">Status</div>
                        <div className="text-center">Action</div>
                      </div>
                      <div className="max-h-[calc(100vh-340px)] overflow-y-auto [scrollbar-gutter:stable]">
                        {inpatients
                          .filter(p => p.status !== "DISCHARGED")
                          .map(ip => (
                          <div
                            key={ip.id}
                            className={`px-6 py-4 grid grid-cols-[85px_1.5fr_1fr_60px_1.5fr_110px_90px_90px] gap-4 items-center border-b border-gray-50 text-sm font-[Poppins] cursor-pointer transition-all
                              ${selectedPatient?.patientId === ip.patientId
                                ? "bg-blue-50 border-l-4 border-l-[#53B4E4]"
                                : "hover:bg-gray-50"}`}
                            onClick={() => selectPatient(ip, "INPATIENT")}
                          >
                            <div className="font-bold text-gray-800">{ip.patientId || "-"}</div>
                            <div className="text-gray-700">{ip.patientName || "-"}</div>
                            <div className="flex justify-start">
                              <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap">
                                {ip.ward || "-"}
                              </span>
                            </div>
                            <div className="text-center text-gray-600">{ip.room || "-"}</div>
                            <div className="text-gray-600 truncate" title={ip.diagnosis}>{ip.diagnosis || "-"}</div>
                            
                            <div className="text-center">
                              {editingDischargeDate === ip.id ? (
                                <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                                  <input 
                                    type="date" 
                                    className="border rounded px-1 py-0.5 text-xs w-full"
                                    value={tempDischargeDate}
                                    onChange={e => setTempDischargeDate(e.target.value)}
                                  />
                                  <button 
                                    onClick={() => onUpdateDischargeDate(ip.id, tempDischargeDate)}
                                    className="text-green-600 hover:text-green-800"
                                  >
                                    <Check size={14} />
                                  </button>
                                  <button 
                                    onClick={() => setEditingDischargeDate(null)}
                                    className="text-red-500 hover:text-red-700"
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              ) : (
                                <div 
                                  className="flex items-center justify-center gap-1 text-xs text-gray-600 hover:text-blue-600 transition-colors"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingDischargeDate(ip.id);
                                    setTempDischargeDate(ip.dischargeDate || "");
                                  }}
                                >
                                  <span>{ip.dischargeDate || "N/A"}</span>
                                  <Edit size={12} className="opacity-50" />
                                </div>
                              )}
                            </div>
                             <div className="text-center relative">
                               <div 
                                 className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition-all shadow-sm ${
                                   ip.status === "DISCHARGED" 
                                   ? "bg-gray-100 text-gray-700 hover:bg-gray-200" 
                                   : ip.status?.toLowerCase() === "critical"
                                   ? "bg-[#D73F3F] text-white hover:bg-red-700"
                                   : ip.status?.toLowerCase() === "normal"
                                   ? "bg-[#2EB67D] text-white hover:bg-green-700"
                                   : ip.status?.toLowerCase() === "missed"
                                   ? "bg-[#E4A812] text-white hover:bg-yellow-600"
                                   : "bg-blue-100 text-blue-700 hover:bg-blue-200"
                                 }`}
                                 onClick={(e) => { 
                                   e.stopPropagation(); 
                                   setOpenStatusMenu(openStatusMenu === ip.id ? null : ip.id); 
                                 }}
                               >
                                 {ip.status || "ADMITTED"}
                               </div>
                               
                               {openStatusMenu === ip.id && (
                                 <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-100 shadow-2xl rounded-xl overflow-hidden z-[1000] animate-in fade-in zoom-in duration-150">
                                   {ip.status === "DISCHARGED" ? (
                                     <button
                                       onClick={(e) => { e.stopPropagation(); setOpenStatusMenu(null); onReAdmit(ip); }}
                                       className="w-full px-2 py-2 text-[10px] font-bold text-blue-700 hover:bg-blue-50 text-center transition-all"
                                     >
                                       ADMITTED
                                     </button>
                                   ) : (
                                     <button
                                       onClick={(e) => { e.stopPropagation(); setOpenStatusMenu(null); onDischarge(ip); }}
                                       className="w-full px-2 py-2 text-[10px] font-bold text-red-600 hover:bg-red-50 text-center transition-all"
                                     >
                                       DISCHARGED
                                     </button>
                                   )}
                                 </div>
                               )}
                             </div>
                             <div className="text-center flex gap-2 justify-center">
                               <button
                                 onClick={(e) => { e.stopPropagation(); selectPatient(ip, "INPATIENT"); }}
                                 className="bg-[#53B4E4] text-white px-2 py-1 rounded-lg text-[10px] font-bold shadow-sm hover:bg-blue-600 transition-all"
                               >
                                 View Bill
                               </button>
                             </div>
                          </div>
                        ))}
                        {inpatients.length === 0 && (
                          <div className="text-center py-10 text-gray-400">No active inpatients.</div>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="bg-[#F1F1F1] px-6 py-3 grid grid-cols-[120px_200px_150px_200px] gap-4 text-sm font-semibold text-gray-700 font-[Poppins]">
                        <div>Patient ID</div>
                        <div>Name</div>
                        <div>Gender</div>
                        <div>NIC</div>
                      </div>
                      <div className="max-h-[calc(100vh-340px)] overflow-y-auto">
                        {outpatients
                          .filter(op => !inpatients.some(ip => ip.patientId === op.patientId && ip.status !== "DISCHARGED"))
                          .map(op => (
                          <div
                            key={op.patientId}
                            className={`px-6 py-4 grid grid-cols-[120px_200px_150px_200px] gap-4 items-center border-b border-gray-50 text-sm font-[Poppins] cursor-pointer transition-all
                              ${selectedPatient?.patientId === op.patientId
                                ? "bg-blue-50 border-l-4 border-l-[#53B4E4]"
                                : "hover:bg-gray-50"}`}
                            onClick={() => selectPatient(op, "OUTPATIENT")}
                          >
                            <div className="font-bold text-gray-800">{op.patientId || "-"}</div>
                            <div className="text-gray-700">{op.name || "-"}</div>
                            <div className="text-gray-600">{op.gender || "-"}</div>
                            <div className="text-gray-600">{op.nic || "-"}</div>
                          </div>
                        ))}
                        {outpatients.filter(op => !inpatients.some(ip => ip.patientId === op.patientId && ip.status !== "DISCHARGED")).length === 0 && (
                          <div className="text-center py-10 text-gray-400">No outpatients found.</div>
                        )}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {/* ═══ TAB: Log Visit ═══ */}
          {activeTab === "visit" && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
              <h3 className="font-bold text-gray-800 text-lg font-[Poppins] mb-6">
                Log Nursing Visit / Round (Inpatients Only)
              </h3>

              <div className="space-y-5">
                <Field label="Patient">
                  <select
                    id="patient-select"
                    name="patientId"
                    value={visitForm.patientId}
                    onChange={e => {
                      const pid = e.target.value;
                      setVisitForm(prev => ({ ...prev, patientId: pid }));
                      const p = inpatients.find(i => i.patientId === pid);
                      if (p) selectPatient(p, "INPATIENT");
                    }}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#53B4E4] transition shadow-sm"
                  >
                    <option value="">Select Inpatient</option>
                    {inpatients.filter(p => p.status !== "DISCHARGED").map(ip => (
                      <option key={ip.id} value={ip.patientId}>
                        {ip.patientId} — {ip.patientName} ({ip.ward}/{ip.room})
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Visit Type">
                  <div className="flex gap-3 flex-wrap">
                    {VISIT_TYPES.map(vt => (
                      <button
                        key={vt}
                        onClick={() => setVisitForm(prev => ({ ...prev, visitType: vt }))}
                        className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all
                          ${visitForm.visitType === vt
                            ? "bg-[#53B4E4] text-white border-[#53B4E4] shadow-md"
                            : "bg-white text-gray-600 border-gray-200 hover:border-[#53B4E4]"}`}
                      >
                        {vt}
                      </button>
                    ))}
                  </div>
                </Field>

                <Field label="Activities Performed">
                  <textarea
                    id="activities-performed"
                    name="activities"
                    value={visitForm.activities}
                    onChange={e => setVisitForm(prev => ({ ...prev, activities: e.target.value }))}
                    placeholder="e.g. Checked vitals, administered medication, wound inspection..."
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#53B4E4] transition resize-none shadow-sm"
                  />
                </Field>

                <Field label="Notes">
                  <textarea
                    id="visit-notes"
                    name="notes"
                    value={visitForm.notes}
                    onChange={e => setVisitForm(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Additional notes..."
                    rows={2}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#53B4E4] transition resize-none shadow-sm"
                  />
                </Field>

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <div className="text-sm text-blue-600 font-medium">💰 Nursing Round Fee</div>
                  <div className="text-2xl font-bold text-blue-800">Rs. 500.00</div>
                  <div className="text-xs text-blue-500 mt-1">This fee will be auto-added to the patient's bill</div>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setVisitForm({ patientId: visitForm.patientId, visitType: "Routine Round", activities: "", notes: "" })}
                    className="px-6 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition"
                  >
                    Clear
                  </button>
                  <button
                    onClick={submitVisit}
                    className="px-8 py-2.5 rounded-xl bg-[#53B4E4] text-white font-bold hover:bg-[#3D56A9] shadow-lg shadow-blue-200 transition-all"
                  >
                    Log Visit
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ═══ TAB: Log Extra Service ═══ */}
          {activeTab === "service" && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
              <h3 className="font-bold text-gray-800 text-lg font-[Poppins] mb-6">
                Log Extra Service ({serviceForm.patientType})
              </h3>

              <div className="space-y-5">
                <Field label="Patient">
                  <div className="flex gap-2">
                    <select
                      id="patient-type-select"
                      name="patientType"
                      value={serviceForm.patientType}
                      onChange={e => setServiceForm(prev => ({ ...prev, patientType: e.target.value, patientId: "" }))}
                      className="w-1/3 rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#53B4E4] transition shadow-sm font-bold text-[#53B4E4]"
                    >
                      <option value="INPATIENT">Inpatient</option>
                      <option value="OUTPATIENT">Outpatient</option>
                    </select>
                    <select
                      id="service-patient-select"
                      name="servicePatientId"
                      value={serviceForm.patientId}
                      onChange={e => {
                        const pid = e.target.value;
                        setServiceForm(prev => ({ ...prev, patientId: pid }));
                        const p = serviceForm.patientType === "INPATIENT" 
                          ? inpatients.find(i => i.patientId === pid)
                          : outpatients.find(i => i.patientId === pid);
                        if (p) selectPatient(p, serviceForm.patientType);
                      }}
                      className="w-2/3 rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#53B4E4] transition shadow-sm"
                    >
                      <option value="">Select Patient</option>
                      {serviceForm.patientType === "INPATIENT" ? (
                        inpatients.filter(p => p.status !== "DISCHARGED").map(ip => (
                          <option key={ip.id} value={ip.patientId}>
                            {ip.patientId} — {ip.patientName}
                          </option>
                        ))
                      ) : (
                        outpatients.map(op => (
                          <option key={op.patientId} value={op.patientId}>
                            {op.patientId} — {op.name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </Field>

                <Field label="Service Type">
                  <div className="grid grid-cols-2 gap-2">
                    {serviceTypes.map(svc => {
                      const isSelected = serviceForm.selectedServices.includes(svc.itemName);
                      return (
                        <button
                          key={svc.id}
                          onClick={() => {
                            setServiceForm(prev => {
                              const alreadySelected = prev.selectedServices.includes(svc.itemName);
                              const newSelected = alreadySelected
                                ? prev.selectedServices.filter(s => s !== svc.itemName)
                                : [...prev.selectedServices, svc.itemName];
                              return { ...prev, selectedServices: newSelected };
                            });
                          }}
                          className={`px-4 py-3 rounded-xl text-sm border transition-all text-left flex justify-between items-center
                            ${isSelected
                              ? "bg-[#53B4E4] text-white border-[#53B4E4] shadow-md"
                              : "bg-white text-gray-700 border-gray-200 hover:border-[#53B4E4] hover:bg-blue-50"}`}
                        >
                          <span className="font-medium">{svc.itemName}</span>
                          <span className={`text-xs font-bold ${
                            isSelected ? "text-white/80" : "text-green-600"
                          }`}>
                            Rs. {Number(svc.charge).toFixed(2)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </Field>

                <div className="grid grid-cols-2 gap-6">
                  <Field label="Quantity">
                    <input
                      id="service-quantity"
                      name="quantity"
                      type="number"
                      min={1}
                      value={serviceForm.quantity}
                      onChange={e => setServiceForm(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#53B4E4] transition shadow-sm"
                    />
                  </Field>
                  <Field label="Total Price">
                    <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-2.5 text-green-800 font-bold text-lg">
                      Rs. {(totalSelectedPrice * (serviceForm.quantity || 1)).toFixed(2)}
                    </div>
                  </Field>
                </div>

                <Field label="Details / Notes">
                  <textarea
                    id="service-details"
                    name="details"
                    value={serviceForm.details}
                    onChange={e => setServiceForm(prev => ({ ...prev, details: e.target.value }))}
                    placeholder="e.g. Left arm IV site, wound cleaned with normal saline..."
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#53B4E4] transition resize-none shadow-sm"
                  />
                </Field>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setServiceForm({ ...serviceForm, selectedServices: [], quantity: 1, details: "" })}
                    className="px-6 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition"
                  >
                    Clear
                  </button>
                  <button
                    onClick={submitService}
                    className="px-8 py-2.5 rounded-xl bg-[#2EB67D] text-white font-bold hover:bg-[#249963] shadow-lg shadow-green-200 transition-all"
                  >
                    Log Service
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ═══ SIDEBAR ═══ */}
        {selectedPatient && (
          <div className="col-span-4 space-y-4">
            {/* Patient Info Card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-bold text-gray-800 font-[Poppins]">
                  {selectedPatient.type === "INPATIENT" ? "Inpatient Info" : "Outpatient Info"}
                </h4>
                <button onClick={() => { setSelectedPatient(null); setBilling(null); }} className="text-gray-400 hover:text-gray-600 text-lg">✕</button>
              </div>
              <div className="space-y-2 text-sm">
                <InfoRow label="ID" value={selectedPatient.patientId} />
                <InfoRow label="Name" value={selectedPatient.patientName || selectedPatient.name} />
                {selectedPatient.type === "INPATIENT" ? (
                  <>
                    <InfoRow label="Status" value={selectedPatient.status || "ADMITTED"} />
                    <InfoRow label="Ward" value={selectedPatient.ward} />
                    <InfoRow label="Room" value={selectedPatient.room} />
                    <InfoRow label="Diagnosis" value={selectedPatient.diagnosis} />
                    <InfoRow label="Admitted" value={selectedPatient.admissionDate} />
                  </>
                ) : (
                  <>
                    <InfoRow label="Gender" value={selectedPatient.gender} />
                    <InfoRow label="Age" value={selectedPatient.age} />
                    <InfoRow label="NIC" value={selectedPatient.nic} />
                    <InfoRow label="Contact" value={selectedPatient.mobileNumber} />
                  </>
                )}
              </div>
            </div>

            {/* Billing Breakdown (Inpatient Only) */}
            {selectedPatient.type === "INPATIENT" && (
              <>
                {billing && (
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                    <h4 className="font-bold text-gray-800 font-[Poppins] mb-4">💰 Inpatient Billing</h4>

                    {/* Visits */}
                    <div className="mb-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-semibold text-gray-600">Nursing Visits</span>
                        <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-md text-xs font-bold">
                          {billing.visitCount} visits
                        </span>
                      </div>
                      {billing.visits?.length > 0 ? (
                        <div className="space-y-1.5 max-h-36 overflow-y-auto">
                          {billing.visits.map((v, i) => (
                            <div key={i} className="bg-blue-50 rounded-lg p-2.5 flex justify-between items-center text-xs">
                              <div>
                                <div className="font-semibold text-gray-800">{v.visitType}</div>
                                <div className="text-gray-500">
                                  {v.visitDateTime ? new Date(v.visitDateTime).toLocaleString() : ""}
                                </div>
                              </div>
                              <span className="font-bold text-blue-700">Rs. {Number(v.fee).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-gray-400 italic">No visits logged yet</div>
                      )}
                    </div>

                    <hr className="my-3 border-gray-200" />

                    {/* Services */}
                    <div className="mb-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-semibold text-gray-600">Extra Services</span>
                        <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-md text-xs font-bold">
                          {billing.serviceCount} services
                        </span>
                      </div>
                      {billing.services?.length > 0 ? (
                        <div className="space-y-1.5 max-h-36 overflow-y-auto">
                          {billing.services.map((s, i) => (
                            <div key={i} className="bg-green-50 rounded-lg p-2.5 flex justify-between items-center text-xs">
                              <div>
                                <div className="font-semibold text-gray-800">{s.serviceType}</div>
                                <div className="text-gray-500">Qty: {s.quantity} × Rs. {Number(s.unitPrice).toFixed(2)}</div>
                              </div>
                              <span className="font-bold text-green-700">Rs. {Number(s.totalPrice).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-gray-400 italic">No services logged yet</div>
                      )}
                    </div>

                    <div className="bg-gradient-to-r from-[#53B4E4] to-[#3D56A9] rounded-xl p-4 text-white">
                      <div className="text-xs font-medium opacity-80">Nursing Subtotal</div>
                      <div className="text-2xl font-bold mt-1">
                        Rs. {Number(billing.grandTotal || 0).toFixed(2)}
                      </div>
                    </div>
                  </div>
                )}
                 {isBillingLoading ? (
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-10 text-center">
                    <div className="animate-spin h-6 w-6 border-4 border-[#53B4E4] border-t-transparent rounded-full mx-auto mb-2"></div>
                    <div className="text-gray-400 text-sm">Loading billing...</div>
                  </div>
                ) : !billing ? (
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-10 text-center text-gray-400 text-sm">
                    No billing data found for this patient.
                  </div>
                ) : null}
              </>
            )}

            {/* Outpatient Note */}
            {selectedPatient.type === "OUTPATIENT" && (
              <div className="bg-green-50 border border-green-100 rounded-2xl p-5 text-green-800 text-sm italic">
                ℹ️ Outpatient services are billed separately at the reception counter. All logs are saved for verification.
              </div>
            )}
          </div>
        )}
      </div>
      {/* Discharge Confirmation Modal */}
      {confirmDischarge && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 animate-in zoom-in-95 duration-200 border border-gray-100">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">⚠️</span>
            </div>
            <h3 className="text-xl font-bold text-center text-gray-800 mb-2 font-[Poppins]">
              Confirm Discharge
            </h3>
            <p className="text-gray-500 text-center mb-8 text-sm">
              Are you sure you want to discharge <span className="font-bold text-gray-800">{confirmDischarge.patientName}</span>? 
              This will free up the ward space and finalise nursing records for this session.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDischarge(null)}
                className="flex-1 px-6 py-3 rounded-xl border border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => onDischarge(confirmDischarge)}
                className="flex-1 px-6 py-3 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-600 shadow-lg shadow-red-200 transition-all active:scale-95"
              >
                Confirm Discharge
              </button>
            </div>
          </div>
        </div>
      )}
    </NurseLayout>
  );
}

/* ─── Reusable UI ─── */
function Field({ label, children }) {
  return (
    <div>
      <div className="text-sm font-semibold text-gray-700 mb-1.5">{label}</div>
      {children}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span className="font-semibold text-gray-800">{value || "-"}</span>
    </div>
  );
}
