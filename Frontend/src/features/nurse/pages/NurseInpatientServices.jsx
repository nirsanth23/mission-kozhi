import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";

import {
  Search, User, Filter, Plus, Trash2, Calendar, Activity, Clock,
  ChevronRight, ClipboardList, Stethoscope, ChevronDown, Edit, Check, X,
  ArrowLeft
} from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseEmptyState from "../components/common/NurseEmptyState";
import { nurseInpatientService } from "../api/nurseInpatientService";
import { useNurseProfile } from "../context/NurseProfileContext";
import { useModal } from "../../../components/ModalProvider";
import NurseConfirmModal from "../component/common/NurseConfirmModal";
import Pagination, { paginateData, usePagination } from "../../../utils/pagination";
import { customSwal } from "../../../utils/customSwal";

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
      customSwal.fire({ title: 'Success', text: "Nursing visit logged successfully!", icon: 'success' });
      setVisitForm({ patientId: visitForm.patientId, visitType: "Routine Round", activities: "", notes: "" });
      loadBilling(visitForm.patientId);
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
    } catch (error) {
      console.error("Error logging visit:", error);
      customSwal.fire({ title: 'Error', text: "Failed to log visit.", icon: 'error' });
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
      customSwal.fire({ title: 'Success', text: `Services logged successfully for ${serviceForm.patientType}!`, icon: 'success' });
      setServiceForm({ ...serviceForm, selectedServices: [], quantity: 1, details: "" });
      if (serviceForm.patientType === "INPATIENT") loadBilling(serviceForm.patientId);
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
    } catch (error) {
      console.error("Error logging services:", error);
      customSwal.fire({ title: 'Error', text: "Failed to log services.", icon: 'error' });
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
      customSwal.fire({ title: 'Success', text: "Patient discharged successfully!", icon: 'success' });
      loadData();
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
    } catch (error) {
      console.error("Error discharging:", error);
      customSwal.fire({ title: 'Error', text: "Failed to discharge patient.", icon: 'error' });
    }
  };

  const onUpdateDischargeDate = async (id, newDate) => {
    try {
      await nurseInpatientService.updateDischargeDate(id, newDate);
      customSwal.fire({ title: 'Success', text: "Discharge date updated!", icon: 'success' });
      setEditingDischargeDate(null);
      loadData();
    } catch (error) {
      console.error("Error updating discharge date:", error);
      customSwal.fire({ title: 'Error', text: "Failed to update date.", icon: 'error' });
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
      customSwal.fire({ title: 'Success', text: "Patient re-admitted successfully!", icon: 'success' });
      loadData();
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
    } catch (error) {
      console.error("Error re-admitting:", error);
      customSwal.fire({ title: 'Error', text: "Failed to re-admit patient.", icon: 'error' });
    }
  };

  const totalSelectedPrice = serviceForm.selectedServices.reduce((acc, svcName) => {
    const charge = serviceTypes.find(s => s.itemName === svcName)?.charge || 0;
    return acc + charge;
  }, 0);

  const tabs = [
    { key: "inpatients", label: "Patient List", icon: <User size={16} /> },
    { key: "visit", label: "Log Visit (Inpatient Only)", icon: <ClipboardList size={16} /> },
    { key: "service", label: "Log Extra Service", icon: <Stethoscope size={16} /> },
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
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <NursePageHeader 
          title="Patient Services"
          subtitle="Manage inpatient visits, extra services, billing, discharge, and re-admission."
          action={
            <button
              onClick={() => navigate("/nurse/beds")}
              className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors shadow-sm flex items-center gap-2"
            >
              <ArrowLeft size={16} /> Back to Bed Management
            </button>
          }
        />

        {/* Form Error */}
        {formError && (
          <div className="rounded-xl px-5 py-4 text-sm font-bold border bg-rose-50 border-rose-200 text-rose-800 shadow-sm flex items-center gap-3">
            <X size={18} className="text-rose-600" />
            {formError}
          </div>
        )}

        {/* Tabs */}
        <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-slate-200 w-fit">
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2.5 px-6 py-3 rounded-xl text-xs font-bold transition-all uppercase tracking-wider ${activeTab === tab.key ? "bg-[#061E8A] text-white shadow-md" : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-12 gap-6 items-start">
          {/* Main Content */}
          <div className="col-span-12 lg:col-span-8">
            {/* PATIENT LIST TAB */}
            {activeTab === "inpatients" && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[650px]">
                <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-center gap-4 bg-slate-50">
                  {/* Patient Type Toggle */}
                  <div className="flex bg-white rounded-xl p-1 border border-slate-200 shadow-sm w-full sm:w-auto">
                    {["INPATIENT", "OUTPATIENT"].map(t => (
                      <button key={t} onClick={() => { setPatientTypeTab(t); setSelectedPatient(null); }}
                        className={`flex-1 sm:flex-none px-5 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${patientTypeTab === t ? "bg-[#061E8A] text-white shadow" : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                          }`}
                      >{t}</button>
                    ))}
                  </div>
                  <div className="flex-1 relative w-full">
                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by name or ID..."
                      className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all text-sm font-medium text-slate-700 shadow-sm"
                    />
                  </div>
                </div>

                {isLoading ? (
                  <div className="flex-1 flex flex-col items-center justify-center">
                    <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full mb-4"></div>
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Loading patients...</p>
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto divide-y divide-slate-100 bg-slate-50">
                    {paginateData(filteredPatients, currentPage, itemsPerPage).map(p => {
                      const isSelected = selectedPatient?.patientId === p.patientId;
                      return (
                        <div
                          key={p.patientId || p.id}
                          onClick={() => selectPatient(p, patientTypeTab)}
                          className={`px-6 py-4 flex items-center justify-between cursor-pointer transition-all bg-white ${isSelected ? "border-l-4 border-l-[#061E8A] bg-[#F0F3FF] shadow-sm" : "border-l-4 border-l-transparent hover:bg-slate-50"
                            }`}
                        >
                          <div className="flex items-center gap-5">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-inner ${isSelected ? "bg-[#061E8A]" : "bg-slate-400"
                              }`}>
                              {(p.patientName || "U").charAt(0)}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900 mb-0.5">{p.patientName || "Unknown"}</p>
                              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{p.patientId}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            {patientTypeTab === "INPATIENT" && (
                              <>
                                <span className="text-[10px] bg-[#EAF6FF] text-[#061E8A] px-3 py-1.5 rounded-lg font-bold uppercase tracking-wider border border-blue-100 shadow-sm whitespace-nowrap">
                                  {p.room || "N/A"} / {p.bed || "N/A"}
                                </span>
                                {/* Status Menu */}
                                <div className="relative">
                                  <button
                                    onClick={(e) => { e.stopPropagation(); setOpenStatusMenu(openStatusMenu === p.id ? null : p.id); }}
                                    className={`px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider text-white shadow-sm transition-colors flex items-center gap-1 ${p.status === "DISCHARGED" ? "bg-slate-400 hover:bg-slate-500" : p.status === "CRITICAL" ? "bg-rose-500 hover:bg-rose-600" : "bg-emerald-500 hover:bg-emerald-600"
                                      }`}
                                  >
                                    {p.status || "ADMITTED"} <ChevronDown size={12}/>
                                  </button>
                                  {openStatusMenu === p.id && (
                                    <>
                                      <div className="fixed inset-0 z-10" onClick={(e) => {e.stopPropagation(); setOpenStatusMenu(null);}} />
                                      <div className="absolute right-0 top-full mt-2 w-40 bg-white border border-slate-200 rounded-xl shadow-xl z-30 p-2 overflow-hidden">
                                        <button onClick={(e) => { e.stopPropagation(); onDischarge(p); setOpenStatusMenu(null); }}
                                          className="w-full text-left px-3 py-2 text-[10px] font-bold text-rose-600 hover:bg-rose-50 rounded-lg uppercase tracking-wider transition-colors">
                                          Discharge
                                        </button>
                                        {p.status === "DISCHARGED" && (
                                          <button onClick={(e) => { e.stopPropagation(); onReAdmit(p); setOpenStatusMenu(null); }}
                                            className="w-full text-left px-3 py-2 text-[10px] font-bold text-[#061E8A] hover:bg-blue-50 rounded-lg uppercase tracking-wider transition-colors mt-1">
                                            Re-Admit
                                          </button>
                                        )}
                                      </div>
                                    </>
                                  )}
                                </div>
                              </>
                            )}
                            <div className={`p-1.5 rounded-lg transition-colors ${isSelected ? 'bg-blue-100 text-[#061E8A]' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                               <ChevronRight size={16} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {filteredPatients.length === 0 && (
                      <div className="py-16">
                         <NurseEmptyState icon={User} title="No Patients Found" description={`No ${patientTypeTab.toLowerCase()}s match your search.`} />
                      </div>
                    )}
                  </div>
                )}
                {filteredPatients.length > 0 && !isLoading && (
                  <div className="px-6 py-4 border-t border-slate-200 bg-slate-50">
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
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-6">
                <h3 className="font-bold text-[#061E8A] flex items-center gap-3 text-sm uppercase tracking-wider pb-4 border-b border-slate-100">
                  <div className="p-2 bg-[#EAF6FF] rounded-lg border border-blue-100"><ClipboardList size={18} /></div> Log Nursing Visit
                </h3>
                <div className="space-y-5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">Patient (Inpatient)</label>
                    <select
                      value={visitForm.patientId}
                      onChange={(e) => {
                        const pid = e.target.value;
                        setVisitForm(prev => ({ ...prev, patientId: pid }));
                        const p = inpatients.find(i => i.patientId === pid);
                        if (p) selectPatient(p, "INPATIENT");
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all text-sm font-bold text-slate-700 shadow-sm"
                    >
                      <option value="">-- Select Patient --</option>
                      {inpatients.map(p => (
                        <option key={p.patientId} value={p.patientId}>{p.patientName} ({p.patientId})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">Visit Type</label>
                    <select
                      value={visitForm.visitType}
                      onChange={(e) => setVisitForm(prev => ({ ...prev, visitType: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all text-sm font-bold text-slate-700 shadow-sm"
                    >
                      {VISIT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">Activities Performed</label>
                    <input
                      value={visitForm.activities}
                      onChange={(e) => setVisitForm(prev => ({ ...prev, activities: e.target.value }))}
                      placeholder="Vitals check, IV change..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all text-sm font-medium text-slate-700 shadow-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">Notes</label>
                    <textarea
                      value={visitForm.notes}
                      onChange={(e) => setVisitForm(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Clinical observations..."
                      rows={4}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all resize-none text-sm font-medium text-slate-700 shadow-sm"
                    />
                  </div>
                  <div className="pt-2">
                    <button onClick={submitVisit} className="w-full bg-[#061E8A] text-white py-3.5 rounded-xl font-bold hover:bg-[#04155f] transition-colors text-sm shadow-md flex items-center justify-center gap-2">
                      <Check size={18}/> Log Visit
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* LOG SERVICE TAB */}
            {activeTab === "service" && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-6">
                <h3 className="font-bold text-[#061E8A] flex items-center gap-3 text-sm uppercase tracking-wider pb-4 border-b border-slate-100">
                  <div className="p-2 bg-[#EAF6FF] rounded-lg border border-blue-100"><Stethoscope size={18} /></div> Log Extra Service
                </h3>
                
                <div className="space-y-5">
                  <div className="flex bg-slate-50 rounded-xl p-1 w-fit border border-slate-200 shadow-sm">
                    {["INPATIENT", "OUTPATIENT"].map(t => (
                      <button key={t} onClick={() => setServiceForm(prev => ({ ...prev, patientType: t, patientId: "" }))}
                        className={`px-5 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${serviceForm.patientType === t ? "bg-[#061E8A] text-white shadow" : "text-slate-500 hover:text-slate-700"
                          }`}
                      >{t}</button>
                    ))}
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">Patient</label>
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
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all text-sm font-bold text-slate-700 shadow-sm"
                    >
                      <option value="">-- Select Patient --</option>
                      {(serviceForm.patientType === "INPATIENT" ? inpatients : outpatients).map(p => (
                        <option key={p.patientId} value={p.patientId}>{p.patientName || p.name} ({p.patientId})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">Service Types</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-56 overflow-y-auto p-1">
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
                            className={`px-4 py-3 rounded-xl text-xs font-bold text-left border transition-all flex justify-between items-center ${isSelected ? "bg-[#F0F3FF] border-[#061E8A] text-[#061E8A] shadow-sm ring-1 ring-[#061E8A]/20" : "bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                              }`}
                          >
                            <span className="truncate pr-2">{svc.itemName}</span>
                            <span className="text-[10px] font-black whitespace-nowrap bg-white px-2 py-1 rounded-md border border-slate-100">Rupees {Number(svc.charge || 0).toFixed(0)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-5">
                    <div className="flex-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">Quantity</label>
                      <input
                        type="number" min="1"
                        value={serviceForm.quantity}
                        onChange={(e) => setServiceForm(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all text-sm font-bold text-slate-700 shadow-sm"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">Total Amount</label>
                      <div className="bg-[#EAF6FF] border border-blue-200 rounded-xl px-4 py-3 text-sm font-black text-[#061E8A] shadow-sm flex items-center">
                        Rupees {(totalSelectedPrice * serviceForm.quantity).toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">Details (Optional)</label>
                    <textarea
                      value={serviceForm.details}
                      onChange={(e) => setServiceForm(prev => ({ ...prev, details: e.target.value }))}
                      placeholder="Additional details..."
                      rows={3}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all resize-none text-sm font-medium text-slate-700 shadow-sm"
                    />
                  </div>
                  <div className="pt-2">
                    <button onClick={submitService} className="w-full bg-[#061E8A] text-white py-3.5 rounded-xl font-bold hover:bg-[#04155f] transition-colors text-sm shadow-md flex items-center justify-center gap-2">
                      <Check size={18}/> Log Services
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel — Patient Info + Billing */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            {selectedPatient ? (
              <>
                {/* Patient Info */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 overflow-hidden relative">
                  <div className="absolute top-0 left-0 w-full h-2 bg-[#061E8A]" />
                  <div className="flex items-center gap-4 mb-5 pt-2 pb-4 border-b border-slate-100">
                    <div className="w-12 h-12 rounded-xl bg-[#061E8A] text-white font-black text-lg flex items-center justify-center shadow-inner">
                      {(selectedPatient.patientName || "U").charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 mb-0.5">{selectedPatient.patientName}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{selectedPatient.patientId}</span>
                        <span className="w-1 h-1 bg-slate-300 rounded-full" />
                        <span className="text-[10px] text-[#061E8A] bg-blue-50 px-2 py-0.5 rounded-md font-bold uppercase tracking-wider border border-blue-100">{selectedPatient.type}</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-100">
                    {selectedPatient.type === "INPATIENT" ? (
                      <>
                        <InfoRow label="Status" value={
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider text-white ${selectedPatient.status === "DISCHARGED" ? "bg-slate-500" : selectedPatient.status === "CRITICAL" ? "bg-rose-500" : "bg-emerald-500"}`}>
                            {selectedPatient.status || "ADMITTED"}
                          </span>
                        } />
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
                      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center">
                        <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full mx-auto mb-4"></div>
                        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Loading billing...</p>
                      </div>
                    ) : billing ? (
                      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                        <h4 className="font-bold text-[#061E8A] text-xs uppercase tracking-wider mb-5 flex items-center gap-2">
                          <Activity size={16}/> Inpatient Billing
                        </h4>
                        
                        {/* Visits */}
                        <div className="mb-5 bg-slate-50 rounded-xl p-4 border border-slate-200">
                          <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-200">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nursing Visits</span>
                            <span className="bg-[#EAF6FF] text-[#061E8A] border border-blue-200 px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                              {billing.visitCount} visits
                            </span>
                          </div>
                          {billing.visits?.length > 0 ? (
                            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                              {billing.visits.map((v, i) => (
                                <div key={i} className="bg-white border border-blue-100 rounded-lg p-3 flex justify-between items-center text-xs shadow-sm">
                                  <div>
                                    <div className="font-bold text-slate-800">{v.visitType}</div>
                                    <div className="text-[10px] text-slate-500 font-semibold mt-0.5">{v.visitDateTime ? new Date(v.visitDateTime).toLocaleString() : ""}</div>
                                  </div>
                                  <span className="font-black text-[#061E8A]">Rupees {Number(v.fee).toFixed(2)}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-[10px] text-slate-400 font-semibold italic text-center py-2">No visits logged yet</div>
                          )}
                        </div>
                        
                        {/* Services */}
                        <div className="mb-6 bg-slate-50 rounded-xl p-4 border border-slate-200">
                          <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-200">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Extra Services</span>
                            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                              {billing.serviceCount} services
                            </span>
                          </div>
                          {billing.services?.length > 0 ? (
                            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                              {billing.services.map((s, i) => (
                                <div key={i} className="bg-white border border-emerald-100 rounded-lg p-3 flex justify-between items-center text-xs shadow-sm">
                                  <div>
                                    <div className="font-bold text-slate-800">{s.serviceType}</div>
                                    <div className="text-[10px] text-slate-500 font-semibold mt-0.5">Qty: {s.quantity} × Rupees {Number(s.unitPrice).toFixed(2)}</div>
                                  </div>
                                  <span className="font-black text-emerald-700">Rupees {Number(s.totalPrice).toFixed(2)}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-[10px] text-slate-400 font-semibold italic text-center py-2">No services logged yet</div>
                          )}
                        </div>
                        
                        {/* Grand Total */}
                        <div className="bg-[#061E8A] rounded-xl p-5 text-white shadow-md relative overflow-hidden">
                          <div className="absolute -right-4 -top-4 text-white/10">
                            <Activity size={80} />
                          </div>
                          <div className="relative z-10">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">Nursing Subtotal</div>
                            <div className="text-2xl font-black mt-1 tracking-wider">Rupees {Number(billing.grandTotal || 0).toFixed(2)}</div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                        No billing data found.
                      </div>
                    )}
                  </>
                )}

                {selectedPatient.type === "OUTPATIENT" && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-emerald-800 text-xs font-semibold shadow-sm flex items-start gap-3">
                    <Activity size={20} className="text-emerald-600 shrink-0" />
                    Outpatient services are billed separately at the main reception counter. Ensure all extra services are logged before the patient departs.
                  </div>
                )}
              </>
            ) : (
              <div className="bg-slate-50 rounded-2xl border border-slate-200 border-dashed p-12 text-center h-full min-h-[400px] flex flex-col items-center justify-center">
                 <User size={48} className="text-slate-300 mb-4" />
                 <p className="text-sm font-bold text-slate-500">No Patient Selected</p>
                 <p className="text-xs font-semibold text-slate-400 mt-2 max-w-[200px]">Select a patient from the list to view details and billing.</p>
              </div>
            )}
          </div>
        </div>

      <NurseConfirmModal
        open={!!confirmDischarge}
        title="Confirm Discharge"
        message={`Are you sure you want to discharge ${confirmDischarge?.patientName}? This will free up the ward space and finalise nursing records.`}
        confirmText="Confirm Discharge"
        cancelText="Cancel"
        confirmColor="bg-rose-600 hover:bg-rose-700 focus:ring-rose-500/20 text-white"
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
        confirmColor="bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500/20 text-white"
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
    <div className="flex justify-between items-center py-2 border-b border-slate-200/50 last:border-0">
      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{label}</span>
      <span className="font-bold text-slate-900 text-sm">{value || "-"}</span>
    </div>
  );
}
