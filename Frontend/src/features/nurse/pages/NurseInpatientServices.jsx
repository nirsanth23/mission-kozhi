import { useState, useEffect } from "react";
import NurseLayout from "../component/layout/NurseLayout";
import { nurseInpatientService } from "../api/nurseInpatientService";
import { useNurseProfile } from "../context/NurseProfileContext";

const VISIT_TYPES = ["Routine Round", "Emergency", "Post-Op Check", "Medication"];

export default function NurseInpatientServices() {
  const { profile } = useNurseProfile();
  const [activeTab, setActiveTab] = useState("inpatients");
  const [inpatients, setInpatients] = useState([]);
  const [serviceTypes, setServiceTypes] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [billing, setBilling] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");

  // Visit form
  const [visitForm, setVisitForm] = useState({
    patientId: "", visitType: "Routine Round", activities: "", notes: "",
  });

  // Service form
  const [serviceForm, setServiceForm] = useState({
    patientId: "", serviceType: "", quantity: 1, details: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [inp, svcTypes] = await Promise.all([
        nurseInpatientService.getInpatients(),
        nurseInpatientService.getServiceTypes(),
      ]);
      setInpatients(inp);
      setServiceTypes(svcTypes);
    } catch (e) {
      console.error("Error loading data:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const loadBilling = async (patientId) => {
    if (!patientId) { setBilling(null); return; }
    const data = await nurseInpatientService.getBillingBreakdown(patientId);
    setBilling(data);
  };

  const selectPatient = (patient) => {
    setSelectedPatient(patient);
    setVisitForm(prev => ({ ...prev, patientId: patient.patientId }));
    setServiceForm(prev => ({ ...prev, patientId: patient.patientId }));
    loadBilling(patient.patientId);
  };

  // ─── Submit Visit ───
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
    if (!serviceForm.serviceType) return alert("Please select a service type!");
    try {
      const patient = inpatients.find(p => p.patientId === serviceForm.patientId);
      const svcType = serviceTypes.find(s => s.itemName === serviceForm.serviceType);
      await nurseInpatientService.addService({
        patientId: serviceForm.patientId,
        nurseId: profile?.nurseId || "N-001",
        patientName: patient?.patientName || "",
        nurseName: profile?.name || "Nurse",
        serviceType: serviceForm.serviceType,
        quantity: serviceForm.quantity,
        unitPrice: svcType?.charge || 0,
        details: serviceForm.details,
        status: "Completed",
      });
      setStatusMsg("✅ Extra service logged successfully!");
      setServiceForm({ patientId: serviceForm.patientId, serviceType: "", quantity: 1, details: "" });
      loadBilling(serviceForm.patientId);
      setTimeout(() => setStatusMsg(""), 3000);
    } catch (error) {
      console.error("Error logging service:", error);
      setStatusMsg("❌ Failed to log service.");
    }
  };

  const selectedSvcPrice = serviceTypes.find(s => s.itemName === serviceForm.serviceType)?.charge || 0;

  const tabs = [
    { key: "inpatients", label: "Inpatients", icon: "🏥" },
    { key: "visit", label: "Log Visit", icon: "📋" },
    { key: "service", label: "Log Extra Service", icon: "💉" },
  ];

  return (
    <NurseLayout title="Inpatient Services">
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
          {/* ═══ TAB: Inpatients ═══ */}
          {activeTab === "inpatients" && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-bold text-gray-800 text-lg font-[Poppins]">
                  Admitted Patients ({inpatients.length})
                </h3>
              </div>

              {isLoading ? (
                <div className="text-center py-16 text-gray-400">Loading inpatients...</div>
              ) : inpatients.length === 0 ? (
                <div className="text-center py-16 text-gray-400">No inpatients found. Patients are added by the Receptionist.</div>
              ) : (
                <>
                  <div className="bg-[#F1F1F1] px-6 py-3 grid grid-cols-[100px_180px_120px_100px_180px_120px] gap-4 text-sm font-semibold text-gray-700 font-[Poppins]">
                    <div>Patient ID</div>
                    <div>Name</div>
                    <div>Ward</div>
                    <div>Room</div>
                    <div>Diagnosis</div>
                    <div className="text-center">Action</div>
                  </div>
                  <div className="max-h-[calc(100vh-340px)] overflow-y-auto">
                    {inpatients.map(ip => (
                      <div
                        key={ip.id}
                        className={`px-6 py-4 grid grid-cols-[100px_180px_120px_100px_180px_120px] gap-4 items-center border-b border-gray-50 text-sm font-[Poppins] cursor-pointer transition-all
                          ${selectedPatient?.patientId === ip.patientId
                            ? "bg-blue-50 border-l-4 border-l-[#53B4E4]"
                            : "hover:bg-gray-50"}`}
                        onClick={() => selectPatient(ip)}
                      >
                        <div className="font-bold text-gray-800">{ip.patientId || "-"}</div>
                        <div className="text-gray-700">{ip.patientName || "-"}</div>
                        <div>
                          <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded-md text-xs font-medium">
                            {ip.ward || "-"}
                          </span>
                        </div>
                        <div className="text-gray-600">{ip.room || "-"}</div>
                        <div className="text-gray-600 truncate" title={ip.diagnosis}>{ip.diagnosis || "-"}</div>
                        <div className="text-center">
                          <button
                            onClick={(e) => { e.stopPropagation(); selectPatient(ip); }}
                            className="bg-[#53B4E4] text-white px-4 py-1.5 rounded-lg text-xs font-bold shadow-sm hover:bg-[#3D56A9] transition-all"
                          >
                            View Billing
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ═══ TAB: Log Visit ═══ */}
          {activeTab === "visit" && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
              <h3 className="font-bold text-gray-800 text-lg font-[Poppins] mb-6">
                Log Nursing Visit / Round
              </h3>

              <div className="space-y-5">
                <Field label="Patient">
                  <select
                    value={visitForm.patientId}
                    onChange={e => {
                      const pid = e.target.value;
                      setVisitForm(prev => ({ ...prev, patientId: pid }));
                      const p = inpatients.find(i => i.patientId === pid);
                      if (p) selectPatient(p);
                    }}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#53B4E4] transition shadow-sm"
                  >
                    <option value="">Select Patient</option>
                    {inpatients.map(ip => (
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
                    value={visitForm.activities}
                    onChange={e => setVisitForm(prev => ({ ...prev, activities: e.target.value }))}
                    placeholder="e.g. Checked vitals, administered medication, wound inspection..."
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#53B4E4] transition resize-none shadow-sm"
                  />
                </Field>

                <Field label="Notes">
                  <textarea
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
                Log Extra Service
              </h3>

              <div className="space-y-5">
                <Field label="Patient">
                  <select
                    value={serviceForm.patientId}
                    onChange={e => {
                      const pid = e.target.value;
                      setServiceForm(prev => ({ ...prev, patientId: pid }));
                      const p = inpatients.find(i => i.patientId === pid);
                      if (p) selectPatient(p);
                    }}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#53B4E4] transition shadow-sm"
                  >
                    <option value="">Select Patient</option>
                    {inpatients.map(ip => (
                      <option key={ip.id} value={ip.patientId}>
                        {ip.patientId} — {ip.patientName} ({ip.ward}/{ip.room})
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Service Type">
                  <div className="grid grid-cols-2 gap-2">
                    {serviceTypes.map(svc => (
                      <button
                        key={svc.id}
                        onClick={() => setServiceForm(prev => ({ ...prev, serviceType: svc.itemName }))}
                        className={`px-4 py-3 rounded-xl text-sm border transition-all text-left flex justify-between items-center
                          ${serviceForm.serviceType === svc.itemName
                            ? "bg-[#53B4E4] text-white border-[#53B4E4] shadow-md"
                            : "bg-white text-gray-700 border-gray-200 hover:border-[#53B4E4] hover:bg-blue-50"}`}
                      >
                        <span className="font-medium">{svc.itemName}</span>
                        <span className={`text-xs font-bold ${
                          serviceForm.serviceType === svc.itemName ? "text-white/80" : "text-green-600"
                        }`}>
                          Rs. {Number(svc.charge).toFixed(2)}
                        </span>
                      </button>
                    ))}
                  </div>
                  {serviceTypes.length === 0 && (
                    <div className="text-sm text-gray-400 mt-2">No service types configured. Admin needs to seed pricing data.</div>
                  )}
                </Field>

                <div className="grid grid-cols-2 gap-6">
                  <Field label="Quantity">
                    <input
                      type="number"
                      min={1}
                      value={serviceForm.quantity}
                      onChange={e => setServiceForm(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#53B4E4] transition shadow-sm"
                    />
                  </Field>
                  <Field label="Total Price">
                    <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-2.5 text-green-800 font-bold text-lg">
                      Rs. {(selectedSvcPrice * (serviceForm.quantity || 1)).toFixed(2)}
                    </div>
                  </Field>
                </div>

                <Field label="Details / Notes">
                  <textarea
                    value={serviceForm.details}
                    onChange={e => setServiceForm(prev => ({ ...prev, details: e.target.value }))}
                    placeholder="e.g. Left arm IV site, wound cleaned with normal saline..."
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#53B4E4] transition resize-none shadow-sm"
                  />
                </Field>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setServiceForm({ patientId: serviceForm.patientId, serviceType: "", quantity: 1, details: "" })}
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

        {/* ═══ BILLING SIDEBAR ═══ */}
        {selectedPatient && (
          <div className="col-span-4 space-y-4">
            {/* Patient Info Card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-bold text-gray-800 font-[Poppins]">Patient Info</h4>
                <button onClick={() => { setSelectedPatient(null); setBilling(null); }} className="text-gray-400 hover:text-gray-600 text-lg">✕</button>
              </div>
              <div className="space-y-2 text-sm">
                <InfoRow label="ID" value={selectedPatient.patientId} />
                <InfoRow label="Name" value={selectedPatient.patientName} />
                <InfoRow label="Ward" value={selectedPatient.ward} />
                <InfoRow label="Room" value={selectedPatient.room} />
                <InfoRow label="Diagnosis" value={selectedPatient.diagnosis} />
                <InfoRow label="Admitted" value={selectedPatient.admissionDate} />
              </div>
            </div>

            {/* Billing Breakdown */}
            {billing && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <h4 className="font-bold text-gray-800 font-[Poppins] mb-4">💰 Billing Breakdown</h4>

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
                  <div className="text-right mt-2 text-sm font-bold text-blue-700">
                    Subtotal: Rs. {Number(billing.visitFeeTotal || 0).toFixed(2)}
                  </div>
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
                  <div className="text-right mt-2 text-sm font-bold text-green-700">
                    Subtotal: Rs. {Number(billing.serviceFeeTotal || 0).toFixed(2)}
                  </div>
                </div>

                <hr className="my-3 border-gray-200" />

                {/* Grand Total */}
                <div className="bg-gradient-to-r from-[#53B4E4] to-[#3D56A9] rounded-xl p-4 text-white">
                  <div className="text-xs font-medium opacity-80">Grand Total (Auto-billed to Receptionist)</div>
                  <div className="text-2xl font-bold mt-1">
                    Rs. {Number(billing.grandTotal || 0).toFixed(2)}
                  </div>
                </div>
              </div>
            )}

            {!billing && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 text-center text-gray-400 text-sm">
                Loading billing...
              </div>
            )}
          </div>
        )}
      </div>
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
