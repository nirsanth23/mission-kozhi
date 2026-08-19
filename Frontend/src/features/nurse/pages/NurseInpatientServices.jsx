import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";

import {
  Search, User, Filter, Plus, Trash2, Calendar, Activity, Clock,
  ChevronRight, ClipboardList, Stethoscope, ChevronDown, Edit, Check, X
} from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import { nurseInpatientService } from "../api/nurseInpatientService";
import { useNurseProfile } from "../context/NurseProfileContext";
import toast from "react-hot-toast";
import { useModal } from "../../../components/ModalProvider";
import NurseConfirmModal from "../component/common/NurseConfirmModal";
import Pagination, { paginateData, usePagination } from "../../../utils/pagination";

const VISIT_TYPES = ["Routine Round", "Emergency", "Post-Op Check", "Medication"];

export default function NurseInpatientServices() {
  const navigate = useNavigate();
  const { profile } = useNurseProfile();
  const modal = useModal();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState("inpatients");
  const [patientTypeTab, setPatientTypeTab] = useState("INPATIENT");
  const [inpatients, setInpatients] = useState([]);
  const [outpatients, setOutpatients] = useState([]);
  const [serviceTypes, setServiceTypes] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [billing, setBilling] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBillingLoading, setIsBillingLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [openStatusMenu, setOpenStatusMenu] = useState(null);
  const [confirmDischarge, setConfirmDischarge] = useState(null);
  const [readmitTarget, setReadmitTarget] = useState(null);
  const [editingDischargeDate, setEditingDischargeDate] = useState(null);
  const [tempDischargeDate, setTempDischargeDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [visitForm, setVisitForm] = useState({
    patientId: "", visitType: "Routine Round", activities: "", notes: "",
  });

  const [serviceForm, setServiceForm] = useState({
    patientId: "", selectedServices: [], quantity: 1, details: "", patientType: "INPATIENT"
  });

  useEffect(() => { loadData(); }, []);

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

      const pId = searchParams.get("patientId");
      if (pId) {
        let found = inp.find(p => p.patientId === pId);
        let type = "INPATIENT";
        if (!found) {
          found = out.find(p => p.patientId === pId);
          type = "OUTPATIENT";
        }
        if (found) {
          setSelectedPatient({ ...found, type });
          setVisitForm(prev => ({ ...prev, patientId: pId }));
          setServiceForm(prev => ({ ...prev, patientId: pId, patientType: type }));
          if (type === "INPATIENT") {
            const [visits, services] = await Promise.all([
              nurseInpatientService.getVisitsByPatient(pId),
              nurseInpatientService.getServicesByPatient(pId)
            ]);
            const visitFeeTotal = visits.reduce((acc, v) => acc + (v.fee || 0), 0);
            const serviceFeeTotal = services.reduce((acc, s) => acc + (s.totalPrice || 0), 0);
            setBilling({
              visitCount: visits.length, visitFeeTotal, visits,
              serviceCount: services.length, serviceFeeTotal, services,
              grandTotal: visitFeeTotal + serviceFeeTotal
            });
          }
        }
      }
    } catch (e) {
      console.error("Error loading data:", e);
    } finally {
      setIsLoading(false);
    }
  };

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
        visitCount: visits.length, visitFeeTotal, visits,
        serviceCount: services.length, serviceFeeTotal, services,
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
    if (type === "INPATIENT") loadBilling(patient.patientId);
    else setBilling(null);
  };

  const submitVisit = async () => {
    setFormError("");
    if (!visitForm.patientId) return setFormError("Please select a patient first!");
    if (!visitForm.activities.trim()) return setFormError("Please describe the activities performed for this visit.");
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
      toast.success("Nursing visit logged successfully!");
      setVisitForm({ patientId: visitForm.patientId, visitType: "Routine Round", activities: "", notes: "" });
      loadBilling(visitForm.patientId);
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
    } catch (error) {
      console.error("Error logging visit:", error);
      toast.error("Failed to log visit.");
    }
  };

  const submitService = async () => {
    setFormError("");
    if (!serviceForm.patientId) return setFormError("Please select a patient first!");
    if (!serviceForm.selectedServices || serviceForm.selectedServices.length === 0) {
      return setFormError("Please select at least one service type!");
    }
    try {
      const patient = serviceForm.patientType === "INPATIENT"
        ? inpatients.find(p => p.patientId === serviceForm.patientId)
        : outpatients.find(p => p.patientId === serviceForm.patientId);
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
        unitPrice: totalSelectedPrice,
        totalPrice: totalSelectedPrice * serviceForm.quantity,
        details: serviceForm.details,
        patientType: serviceForm.patientType,
        status: "Pending",
      });
      toast.success(`Services logged successfully for ${serviceForm.patientType}!`);
      setServiceForm({ ...serviceForm, selectedServices: [], quantity: 1, details: "" });
      if (serviceForm.patientType === "INPATIENT") loadBilling(serviceForm.patientId);
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
    } catch (error) {
      console.error("Error logging services:", error);
      toast.error("Failed to log services.");
    }
  };

  const onDischarge = (ip) => {
    setConfirmDischarge(ip);
  };

  const confirmDischargeAction = async (reason) => {
    if (!confirmDischarge) return;
    const ip = confirmDischarge;
    setConfirmDischarge(null);

    try {
      await nurseInpatientService.dischargeInpatient(ip.id);
      toast.success("Patient discharged successfully!");
      loadData();
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
    } catch (error) {
      console.error("Error discharging:", error);
      toast.error("Failed to discharge patient.");
    }
  };

  const onUpdateDischargeDate = async (id, newDate) => {
    try {
      await nurseInpatientService.updateDischargeDate(id, newDate);
      toast.success("Discharge date updated!");
      setEditingDischargeDate(null);
      loadData();
    } catch (error) {
      console.error("Error updating discharge date:", error);
      toast.error("Failed to update date.");
    }
  };

  const onReAdmit = (ip) => {
    setReadmitTarget(ip);
  };

  const confirmReAdmitAction = async () => {
    if (!readmitTarget) return;
    const ip = readmitTarget;
    setReadmitTarget(null);

    try {
      await nurseInpatientService.reAdmitInpatient(ip.id);
      toast.success("Patient re-admitted successfully!");
      loadData();
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
    } catch (error) {
      console.error("Error re-admitting:", error);
      toast.error("Failed to re-admit patient.");
    }
  };

  const totalSelectedPrice = serviceForm.selectedServices.reduce((acc, svcName) => {
    const charge = serviceTypes.find(s => s.itemName === svcName)?.charge || 0;
    return acc + charge;
  }, 0);

  const tabs = [
    { key: "inpatients", label: "Patient List", icon: "🏥" },
    { key: "visit", label: "Log Visit (Inpatient Only)", icon: "📋" },
    { key: "service", label: "Log Extra Service", icon: "💉" },
  ];

  const currentPatients = patientTypeTab === "INPATIENT" ? inpatients : outpatients;
  const filteredPatients = currentPatients.filter(p => {
    const q = searchQuery.toLowerCase();
    return !q || (p.patientId || "").toLowerCase().includes(q) || (p.patientName || "").toLowerCase().includes(q);
  });

  const {
    currentPage,
    itemsPerPage,
    setCurrentPage,
    setItemsPerPage
  } = usePagination(filteredPatients, 10);

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 font-sans">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight">Patient Services</h1>
            <p className="text-sm text-gray-500 mt-1">Manage inpatient visits, extra services, billing, discharge, and re-admission.</p>
          </div>
          <button
            onClick={() => navigate("/nurse/beds")}
            className="px-4 py-2 rounded-xl border border-gray-250 text-gray-750 text-xs font-bold hover:bg-gray-50 transition"
          >
            ← Back to Bed Management
          </button>
        </div>

        {/* Form Error */}
        {formError && (
          <div className="rounded-xl px-5 py-3 text-xs font-bold border bg-red-50 border-red-200 text-red-700">
            {formError}
          </div>
        )}

        {/* Tabs */}
        <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-gray-100 w-fit">
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold transition-all ${activeTab === tab.key ? "bg-[#061E8A] text-white shadow-lg" : "text-gray-400 hover:text-gray-600 hover:bg-gray-50"
                }`}
            >
              <span>{tab.icon}</span> {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-12 gap-6">
          {/* Main Content */}
          <div className="col-span-12 lg:col-span-8">
            {/* PATIENT LIST TAB */}
            {activeTab === "inpatients" && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex items-center gap-3 flex-wrap bg-[#F5F8FF]">
                  {/* Patient Type Toggle */}
                  <div className="flex bg-gray-100 rounded-xl p-1">
                    {["INPATIENT", "OUTPATIENT"].map(t => (
                      <button key={t} onClick={() => { setPatientTypeTab(t); setSelectedPatient(null); }}
                        className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${patientTypeTab === t ? "bg-[#061E8A] text-white shadow" : "text-gray-500 hover:text-gray-700"
                          }`}
                      >{t}</button>
                    ))}
                  </div>
                  <div className="flex-1 relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by name or ID..."
                      className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 outline-none focus:border-[#061E8A] text-xs"
                    />
                  </div>
                </div>

                {isLoading ? (
                  <div className="py-16 flex flex-col items-center justify-center">
                    <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full mb-3"></div>
                    <p className="text-xs text-gray-400 font-bold">Loading...</p>
                  </div>
                ) : (
                  <div className="max-h-[500px] overflow-y-auto divide-y divide-gray-50">
                    {paginateData(filteredPatients, currentPage, itemsPerPage).map(p => {
                      const isSelected = selectedPatient?.patientId === p.patientId;
                      return (
                        <div
                          key={p.patientId || p.id}
                          onClick={() => selectPatient(p, patientTypeTab)}
                          className={`px-5 py-4 flex items-center justify-between cursor-pointer transition-all ${isSelected ? "bg-[#F0F3FF] border-l-4 border-l-[#061E8A]" : "hover:bg-[#FAFBFF]"
                            }`}
                        >
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-xs ${isSelected ? "bg-[#061E8A]" : "bg-gray-400"
                              }`}>
                              {(p.patientName || "U").charAt(0)}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-gray-800">{p.patientName || "Unknown"}</p>
                              <p className="text-[10px] text-gray-500 font-semibold">{p.patientId}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            {patientTypeTab === "INPATIENT" && (
                              <>
                                <span className="text-[10px] bg-[#F0F3FF] text-[#061E8A] px-2 py-0.5 rounded-md font-bold border border-[#D6DEFF]">
                                  {p.room || "N/A"} / {p.bed || "N/A"}
                                </span>
                                {/* Status Menu */}
                                <div className="relative">
                                  <button
                                    onClick={(e) => { e.stopPropagation(); setOpenStatusMenu(openStatusMenu === p.id ? null : p.id); }}
                                    className={`px-2.5 py-1 rounded-full text-[9px] font-bold text-white ${p.status === "DISCHARGED" ? "bg-gray-400" : p.status === "CRITICAL" ? "bg-red-500" : "bg-emerald-500"
                                      }`}
                                  >
                                    {p.status || "ADMITTED"} ▾
                                  </button>
                                  {openStatusMenu === p.id && (
                                    <>
                                      <div className="fixed inset-0 z-10" onClick={() => setOpenStatusMenu(null)} />
                                      <div className="absolute right-0 top-full mt-1 w-36 bg-white border border-gray-100 rounded-xl shadow-xl z-30 p-1">
                                        <button onClick={() => { onDischarge(p); setOpenStatusMenu(null); }}
                                          className="w-full text-left px-3 py-2 text-[10px] font-bold text-red-600 hover:bg-red-50 rounded-lg">
                                          Discharge
                                        </button>
                                        {p.status === "DISCHARGED" && (
                                          <button onClick={() => { onReAdmit(p); setOpenStatusMenu(null); }}
                                            className="w-full text-left px-3 py-2 text-[10px] font-bold text-[#061E8A] hover:bg-[#F0F3FF] rounded-lg">
                                            Re-Admit
                                          </button>
                                        )}
                                      </div>
                                    </>
                                  )}
                                </div>
                              </>
                            )}
                            <ChevronRight size={14} className="text-gray-300" />
                          </div>
                        </div>
                      );
                    })}
                    {filteredPatients.length === 0 && (
                      <div className="py-12 text-center text-gray-400 font-semibold text-xs">No patients found.</div>
                    )}
                  </div>
                )}
                {filteredPatients.length > 0 && !isLoading && (
                  <div className="px-5 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
                    <Pagination
                      currentPage={currentPage}
                      totalItems={filteredPatients.length}
                      itemsPerPage={itemsPerPage}
                      onPageChange={setCurrentPage}
                      onPageSizeChange={setItemsPerPage}
                    />
                  </div>
                )}
              </div>
            )}

            {/* LOG VISIT TAB */}
            {activeTab === "visit" && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
                <h3 className="font-bold text-[#061E8A] flex items-center gap-2 text-sm">
                  <ClipboardList size={18} /> Log Nursing Visit
                </h3>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Patient (Inpatient)</label>
                  <select
                    value={visitForm.patientId}
                    onChange={(e) => {
                      const pid = e.target.value;
                      setVisitForm(prev => ({ ...prev, patientId: pid }));
                      const p = inpatients.find(i => i.patientId === pid);
                      if (p) selectPatient(p, "INPATIENT");
                    }}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] text-sm"
                  >
                    <option value="">-- Select Patient --</option>
                    {inpatients.map(p => (
                      <option key={p.patientId} value={p.patientId}>{p.patientName} ({p.patientId})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Visit Type</label>
                  <select
                    value={visitForm.visitType}
                    onChange={(e) => setVisitForm(prev => ({ ...prev, visitType: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] text-sm"
                  >
                    {VISIT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Activities Performed</label>
                  <input
                    value={visitForm.activities}
                    onChange={(e) => setVisitForm(prev => ({ ...prev, activities: e.target.value }))}
                    placeholder="Vitals check, IV change..."
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Notes</label>
                  <textarea
                    value={visitForm.notes}
                    onChange={(e) => setVisitForm(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Clinical observations..."
                    rows={3}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] resize-none text-sm"
                  />
                </div>
                <button onClick={submitVisit} className="w-full bg-[#061E8A] text-white py-3 rounded-xl font-bold hover:bg-[#04155f] transition text-sm shadow-md">
                  Log Visit
                </button>
              </div>
            )}

            {/* LOG SERVICE TAB */}
            {activeTab === "service" && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
                <h3 className="font-bold text-[#061E8A] flex items-center gap-2 text-sm">
                  <Stethoscope size={18} /> Log Extra Service
                </h3>
                <div className="flex bg-gray-100 rounded-xl p-1 w-fit">
                  {["INPATIENT", "OUTPATIENT"].map(t => (
                    <button key={t} onClick={() => setServiceForm(prev => ({ ...prev, patientType: t, patientId: "" }))}
                      className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${serviceForm.patientType === t ? "bg-[#061E8A] text-white shadow" : "text-gray-500"
                        }`}
                    >{t}</button>
                  ))}
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Patient</label>
                  <select
                    value={serviceForm.patientId}
                    onChange={(e) => {
                      const pid = e.target.value;
                      setServiceForm(prev => ({ ...prev, patientId: pid }));
                      const p = serviceForm.patientType === "INPATIENT"
                        ? inpatients.find(i => i.patientId === pid)
                        : outpatients.find(i => i.patientId === pid);
                      if (p) selectPatient(p, serviceForm.patientType);
                    }}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] text-sm"
                  >
                    <option value="">-- Select Patient --</option>
                    {(serviceForm.patientType === "INPATIENT" ? inpatients : outpatients).map(p => (
                      <option key={p.patientId} value={p.patientId}>{p.patientName || p.name} ({p.patientId})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Service Types</label>
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                    {serviceTypes.map(svc => {
                      const isSelected = serviceForm.selectedServices.includes(svc.itemName);
                      return (
                        <button
                          key={svc.itemName}
                          onClick={() => {
                            setServiceForm(prev => {
                              const alreadySelected = prev.selectedServices.includes(svc.itemName);
                              const newSelected = alreadySelected
                                ? prev.selectedServices.filter(s => s !== svc.itemName)
                                : [...prev.selectedServices, svc.itemName];
                              return { ...prev, selectedServices: newSelected };
                            });
                          }}
                          className={`px-3 py-2.5 rounded-lg text-[10px] font-bold text-left border transition-all flex justify-between items-center ${isSelected ? "bg-[#F0F3FF] border-[#061E8A] text-[#061E8A]" : "bg-white border-gray-100 text-gray-600 hover:border-gray-200"
                            }`}
                        >
                          <span>{svc.itemName}</span>
                          <span className="text-[9px] font-bold">Rs. {Number(svc.charge || 0).toFixed(0)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Quantity</label>
                    <input
                      type="number" min="1"
                      value={serviceForm.quantity}
                      onChange={(e) => setServiceForm(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] text-sm"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Total</label>
                    <div className="bg-[#F0F3FF] border border-[#D6DEFF] rounded-xl px-4 py-3 text-sm font-bold text-[#061E8A]">
                      Rs. {(totalSelectedPrice * serviceForm.quantity).toFixed(2)}
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Details</label>
                  <textarea
                    value={serviceForm.details}
                    onChange={(e) => setServiceForm(prev => ({ ...prev, details: e.target.value }))}
                    placeholder="Additional details..."
                    rows={2}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] resize-none text-sm"
                  />
                </div>
                <button onClick={submitService} className="w-full bg-[#061E8A] text-white py-3 rounded-xl font-bold hover:bg-[#04155f] transition text-sm shadow-md">
                  Log Services
                </button>
              </div>
            )}
          </div>

          {/* Right Panel — Patient Info + Billing */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            {selectedPatient && (
              <>
                {/* Patient Info */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                  <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gray-100">
                    <div className="w-10 h-10 rounded-xl bg-[#061E8A] text-white font-bold text-sm flex items-center justify-center">
                      {(selectedPatient.patientName || "U").charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{selectedPatient.patientName}</p>
                      <p className="text-[10px] text-gray-500 font-semibold">{selectedPatient.patientId} • {selectedPatient.type}</p>
                    </div>
                  </div>
                  <div className="space-y-2 text-xs">
                    {selectedPatient.type === "INPATIENT" ? (
                      <>
                        <InfoRow label="Status" value={selectedPatient.status || "ADMITTED"} />
                        <InfoRow label="Ward" value={selectedPatient.ward || selectedPatient.room} />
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

                {/* Billing (Inpatient Only) */}
                {selectedPatient.type === "INPATIENT" && (
                  <>
                    {isBillingLoading ? (
                      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center">
                        <div className="animate-spin h-6 w-6 border-4 border-[#061E8A] border-t-transparent rounded-full mx-auto mb-2"></div>
                        <p className="text-gray-400 text-xs">Loading billing...</p>
                      </div>
                    ) : billing ? (
                      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                        <h4 className="font-bold text-[#061E8A] text-sm mb-4">💰 Inpatient Billing</h4>
                        {/* Visits */}
                        <div className="mb-4">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-bold text-gray-600">Nursing Visits</span>
                            <span className="bg-[#E8EDFF] text-[#061E8A] px-2 py-0.5 rounded-md text-[10px] font-bold">
                              {billing.visitCount} visits
                            </span>
                          </div>
                          {billing.visits?.length > 0 ? (
                            <div className="space-y-1.5 max-h-36 overflow-y-auto">
                              {billing.visits.map((v, i) => (
                                <div key={i} className="bg-[#F0F3FF] rounded-lg p-2.5 flex justify-between items-center text-[10px]">
                                  <div>
                                    <div className="font-bold text-gray-800">{v.visitType}</div>
                                    <div className="text-gray-500">{v.visitDateTime ? new Date(v.visitDateTime).toLocaleString() : ""}</div>
                                  </div>
                                  <span className="font-bold text-[#061E8A]">Rs. {Number(v.fee).toFixed(2)}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-[10px] text-gray-400 italic">No visits logged yet</div>
                          )}
                        </div>
                        <hr className="my-3 border-gray-100" />
                        {/* Services */}
                        <div className="mb-4">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-bold text-gray-600">Extra Services</span>
                            <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md text-[10px] font-bold">
                              {billing.serviceCount} services
                            </span>
                          </div>
                          {billing.services?.length > 0 ? (
                            <div className="space-y-1.5 max-h-36 overflow-y-auto">
                              {billing.services.map((s, i) => (
                                <div key={i} className="bg-emerald-50 rounded-lg p-2.5 flex justify-between items-center text-[10px]">
                                  <div>
                                    <div className="font-bold text-gray-800">{s.serviceType}</div>
                                    <div className="text-gray-500">Qty: {s.quantity} × Rs. {Number(s.unitPrice).toFixed(2)}</div>
                                  </div>
                                  <span className="font-bold text-emerald-700">Rs. {Number(s.totalPrice).toFixed(2)}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-[10px] text-gray-400 italic">No services logged yet</div>
                          )}
                        </div>
                        {/* Grand Total */}
                        <div className="bg-gradient-to-r from-[#061E8A] to-[#0D32C4] rounded-xl p-4 text-white">
                          <div className="text-[10px] font-medium opacity-80">Nursing Subtotal</div>
                          <div className="text-xl font-bold mt-1">Rs. {Number(billing.grandTotal || 0).toFixed(2)}</div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center text-gray-400 text-xs">
                        No billing data found for this patient.
                      </div>
                    )}
                  </>
                )}

                {selectedPatient.type === "OUTPATIENT" && (
                  <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5 text-emerald-800 text-xs italic">
                    ℹ️ Outpatient services are billed separately at the reception counter.
                  </div>
                )}
              </>
            )}
          </div>
        </div>

      <NurseConfirmModal
        open={!!confirmDischarge}
        title="Confirm Discharge"
        message={`Are you sure you want to discharge ${confirmDischarge?.patientName}? This will free up the ward space and finalise nursing records.`}
        confirmText="Confirm Discharge"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Discharge --"
        reasons={[
          { value: "Treatment Completed", label: "Treatment Completed / Recovered" },
          { value: "Transferred", label: "Transferred to another facility" },
          { value: "Discharge Against Medical Advice", label: "Discharge Against Medical Advice (DAMA)" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={confirmDischargeAction}
        onCancel={() => setConfirmDischarge(null)}
      />

      <NurseConfirmModal
        open={!!readmitTarget}
        title="Re-admit Patient"
        message={`Are you sure you want to re-admit ${readmitTarget?.patientName} to the inpatient ward?`}
        confirmText="Re-admit Patient"
        cancelText="Cancel"
        confirmColor="bg-[#10B981] hover:bg-[#059669] focus:ring-emerald-500/20"
        iconType="success"
        onConfirm={confirmReAdmitAction}
        onCancel={() => setReadmitTarget(null)}
      />
      </div>
    </NurseLayout>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between py-1.5">
      <span className="text-gray-500">{label}</span>
      <span className="font-bold text-gray-800">{value || "-"}</span>
    </div>
  );
}
