import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, Calendar, Plus, Trash2 } from "lucide-react";

/**
 * Lab/Department + Service catalog (example)
 * Later: replace with backend/admin settings.
 */
const LAB_CONFIG = [
  {
    lab: "Radiology",
    services: [
      { name: "X-Ray Scan", amount: 2000 },
      { name: "CT Scan", amount: 8000 },
      { name: "MRI Scan", amount: 15000 },
    ],
  },
  {
    lab: "OPD",
    services: [
      { name: "Injection", amount: 2500 },
      { name: "Dressing", amount: 1800 },
    ],
  },
  {
    lab: "Clinical Lab",
    services: [
      { name: "Blood Test", amount: 1500 },
      { name: "Urine Test", amount: 2750 },
    ],
  },
];

/**
 * Optional doctor list (so doctor may change per item)
 */
const DOCTORS = ["Dr. Thirumaran", "Dr. Geetha", "Dr. Kumar"];

const STATUS_OPTIONS = ["Paid", "Pending", "Cancelled"];
const money = (n) => Number(n || 0).toFixed(2);
const LAB_STORAGE_KEY = "lab_extra_services_rows";

const normalizeInvoiceId = (value) => {
  const raw = String(value || "").trim().toUpperCase();
  if (!raw) return "";

  const match = raw.replace(/\s+/g, "").match(/^INV-?(\d+)$/);
  if (match) {
    return `INV${match[1].padStart(2, "0")}`;
  }

  return raw;
};

export default function AddLabServices() {
  const navigate = useNavigate();

  // main fields (locked after adding first service)
  const [form, setForm] = useState({
    invoiceId: "",
    patientId: "",
    patientName: "",
    date: "",
    status: "",
  });

  // selection area for adding one service line at a time
  const [picker, setPicker] = useState({
    doctorName: "",
    labDepartment: "",
    serviceType: "",
  });

  // added services list
  const [items, setItems] = useState([]);

  const isLocked = items.length > 0;

  const labs = useMemo(() => LAB_CONFIG.map((x) => x.lab), []);
  const servicesForSelectedLab = useMemo(() => {
    const lab = LAB_CONFIG.find((x) => x.lab === picker.labDepartment);
    return lab?.services || [];
  }, [picker.labDepartment]);

  const selectedServiceAmount = useMemo(() => {
    const svc = servicesForSelectedLab.find((s) => s.name === picker.serviceType);
    return svc?.amount || 0;
  }, [servicesForSelectedLab, picker.serviceType]);

  const totalAmount = useMemo(() => {
    return items.reduce((sum, it) => sum + Number(it.amount || 0), 0);
  }, [items]);

  const onChangeForm = (key, value) => setForm((p) => ({ ...p, [key]: value }));
  const onChangePicker = (key, value) =>
    setPicker((p) => ({ ...p, [key]: value }));


  const addServiceLine = () => {
    // required main fields before adding any service
    if (
      !form.invoiceId.trim() ||
      !form.patientId.trim() ||
      !form.patientName.trim() ||
      !form.date
    ) {
      alert("Please fill Invoice ID, Patient ID, Patient Name and Date first.");
      return;
    }

    // required picker fields
    if (!picker.doctorName || !picker.labDepartment || !picker.serviceType) {
      alert("Please select Doctor Name, Department/Lab and Service Type.");
      return;
    }

    const amt = Number(selectedServiceAmount || 0);

    const newItem = {
      id: crypto?.randomUUID?.() || String(Date.now() + Math.random()),
      labDepartment: picker.labDepartment,
      serviceType: picker.serviceType,
      doctorName: picker.doctorName,
      amount: amt,
    };

    setItems((prev) => [...prev, newItem]);

    // keep doctor + lab, clear only serviceType
    setPicker((p) => ({ ...p, serviceType: "" }));
  };

  const removeLine = (id) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  const onCancel = () => {
    navigate("/payments/lab-services");
  };

  const onGenerateInvoice = () => {
    const saved = JSON.parse(localStorage.getItem(LAB_STORAGE_KEY) || "[]");
    const maxNumber = saved.reduce((max, row) => {
      const match = String(row?.invoiceId || "")
        .toUpperCase()
        .replace(/\s+/g, "")
        .match(/^INV-?(\d+)$/);
      const num = match ? Number(match[1]) : 0;
      return Number.isFinite(num) ? Math.max(max, num) : max;
    }, 0);

    const nextInvoiceId = `INV${String(maxNumber + 1).padStart(2, "0")}`;
    onChangeForm("invoiceId", nextInvoiceId);
  };

  const onAddPayment = (e) => {
    e.preventDefault();

    // required main fields
    if (
      !form.invoiceId.trim() ||
      !form.patientId.trim() ||
      !form.patientName.trim() ||
      !form.date
    ) {
      alert("Please fill Invoice ID, Patient ID, Patient Name and Date.");
      return;
    }

    if (items.length === 0) {
      alert("Please add at least one service.");
      return;
    }

    // safety check: every item must have doctor
    if (items.some((x) => !x.doctorName)) {
      alert("Each added service must have Doctor Name.");
      return;
    }

        if (!form.status) {
          alert("Please select status.");
          return;
        }


    const payload = {
      invoiceId: normalizeInvoiceId(form.invoiceId),
      patientId: form.patientId.trim(),
      patientName: form.patientName.trim(),
      date: form.date,
      status: form.status,
      items,
      totalAmount,
      serviceType: items.map((x) => x.serviceType).join(" / "),
      labDepartment: Array.from(new Set(items.map((x) => x.labDepartment))).join(
        " / "
      ),
    };

    navigate("/payments/lab-services", { state: { newPayment: payload } });
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9] font-poppins">
      <div className="px-8 py-6">
        {/* top bar */}
        <div className="flex items-center justify-between">
          <div className="text-2xl text-gray-500">
            <span className="font-bold">List Payments</span>{" "}
            <span className="mx-1 text-gray-400 text-3xl">›</span>{" "}
            <span className="text-gray-900 font-bold">Add Lab & Extra Fee</span>
          </div>

          <button
            type="button"
            onClick={onGenerateInvoice}
            className="h-9 px-6 rounded-lg bg-[#53B4E4] text-white font-semibold hover:opacity-90"
          >
            Generate Invoice
          </button>
        </div>

        {/* card */}
        <div className="mt-5 bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
          <form onSubmit={onAddPayment}>
            <div className="grid grid-cols-2 gap-x-12 gap-y-6">
              {/* Invoice ID */}
              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Invoice ID 
                </label>
                <input
                  value={form.invoiceId}
                  onChange={(e) =>
                    onChangeForm("invoiceId", normalizeInvoiceId(e.target.value))
                  }
                  disabled={isLocked}
                  className="mt-2 w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-70 disabled:cursor-not-allowed"
                  placeholder="INV11"
                />
              </div>

              {/* Patient ID */}
              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Patient ID 
                </label>
                <input
                  value={form.patientId}
                  onChange={(e) => onChangeForm("patientId", e.target.value)}
                  disabled={isLocked}
                  className="mt-2 w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-70 disabled:cursor-not-allowed"
                  placeholder="HMS01"
                />
              </div>

              {/* Patient Name */}
              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Patient Name 
                </label>
                <input
                  value={form.patientName}
                  onChange={(e) => onChangeForm("patientName", e.target.value)}
                  disabled={isLocked}
                  className="mt-2 w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-70 disabled:cursor-not-allowed"
                  placeholder="Patient Name"
                />
              </div>

              {/* Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mt-1">
                  Date 
                </label>
                <div className="relative mt-2">
                  <input
                    id="labPayDate"
                    type="date"
                    value={form.date}
                    onChange={(e) => onChangeForm("date", e.target.value)}
                    disabled={isLocked}
                    className="no-native-picker w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-70 disabled:cursor-not-allowed"
                  />
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() =>
                      document.getElementById("labPayDate")?.showPicker?.()
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#53B4E4] hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Pick date"
                  >
                    <Calendar size={20} />
                  </button>
                </div>
              </div>

              {/* Doctor Name (required per service line) */}
              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Doctor Name 
                </label>
                <div className="relative mt-2">
                  <select
                    value={picker.doctorName}
                    onChange={(e) => onChangePicker("doctorName", e.target.value)}
                    className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-10 outline-none appearance-none"
                  >
                    <option value="" disabled hidden>
                      Select doctor
                    </option>
                    {DOCTORS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={18}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />
                </div>
              </div>

              {/* Department / Lab */}
              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Department / Lab 
                </label>
                <div className="relative mt-2">
                  <select
                    value={picker.labDepartment}
                    onChange={(e) => {
                      const v = e.target.value;
                      setPicker((p) => ({ ...p, labDepartment: v, serviceType: "" }));
                    }}
                    className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-10 outline-none appearance-none"
                  >
                    <option value="" disabled hidden>
                      Select department/lab
                    </option>
                    {labs.map((lab) => (
                      <option key={lab} value={lab}>
                        {lab}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={18}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />
                </div>
              </div>

              {/* Service Type */}
              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Service Type 
                </label>
                <div className="relative mt-2">
                  <select
                    value={picker.serviceType}
                    onChange={(e) => onChangePicker("serviceType", e.target.value)}
                    disabled={!picker.labDepartment}
                    className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-10 outline-none appearance-none disabled:opacity-60"
                  >
                    <option value="" disabled hidden>
                      {picker.labDepartment ? "Select service" : "Select lab first"}
                    </option>
                    {servicesForSelectedLab.map((s) => (
                      <option key={s.name} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={18}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />
                </div>

                {/* Add service line button */}
                <button
                  type="button"
                  onClick={addServiceLine}
                  className="mt-3 inline-flex items-center gap-2 h-7 px-4 rounded-lg bg-[#2EB67D] text-sm text-white font-medium hover:opacity-90"
                >
                  <Plus className="h-3 w-3" strokeWidth={3.5} />
                  Add Service
                </button>
              </div>

              {/* Status */}
              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Status
                </label>
                <div className="relative mt-2">
                  <select
                    value={form.status}
                    onChange={(e) => onChangeForm("status", e.target.value)}
                    className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-10 outline-none appearance-none"
                  >
                    <option value="" disabled hidden>
                      Select status
                    </option>
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={18}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />
                </div>
              </div>
            </div>
            {/* Items list + Total */}
            <div className="col-span-2 mt-6">
              <div className="w-full max-w-[480px] mx-auto rounded-xl border border-gray-200 bg-white p-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="text-sm font-semibold text-gray-800">Added Services</div>
                  <div className="text-xs text-gray-500">{items.length} item(s)</div>
                </div>

                {items.length === 0 ? (
                  <div className="py-6 text-sm text-gray-500">No services added yet.</div>
                ) : (
                  <div className="mt-3 space-y-3 max-h-[240px] overflow-y-auto pr-2">
                    {items.map((it, idx) => (
                      <div
                        key={it.id}
                        className="grid grid-cols-[1fr_100px_36px] items-center gap-3 rounded-lg bg-[#F7FAFD] border border-gray-100 px-3 py-2"
                      >
                        <div>
                          <div className="text-sm font-semibold text-gray-800">
                            {idx + 1}. {it.serviceType}
                          </div>
                          <div className="text-xs text-gray-500">{it.labDepartment}</div>
                          <div className="text-xs text-gray-500">{it.doctorName}</div>
                        </div>

                        <div className="text-right font-semibold text-gray-800">
                          {money(it.amount)}
                        </div>

                        <button
                          type="button"
                          onClick={() => removeLine(it.id)}
                          className="grid place-items-center text-[#C40E0E] hover:opacity-80"
                          title="Remove"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

            {/* Total */}
            <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-[1fr_120px_36px] items-center gap-3">
              <span className="text-base font-semibold text-gray-800">
                Total Amount
              </span>

              <input
                value={money(totalAmount)}
                readOnly
                className="w-full h-10 rounded-lg bg-[#EAF2F8] border border-gray-200 px-3 text-center font-bold text-red-600 outline-none"
              />
                </div>
              </div>
            </div>


            {/* bottom buttons */}
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="h-9 px-5 rounded-lg border border-gray-400 text-[#000000] font-semibold hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="h-9 px-6 rounded-lg bg-[#53B4E4] text-white font-semibold hover:opacity-90"
              >
                <span className="text-xl font-semibold relative top-[2px]">
                  +{" "}
                </span>
                Add Payment
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
