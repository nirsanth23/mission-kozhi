import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, X, Info, Droplet, Beaker, ClipboardList, Thermometer, Calendar } from "lucide-react";
import Swal from "sweetalert2";
import { createBloodUnit, getBloodUnitById, updateBloodUnit, getAllDonors } from "../../../services/adminService";

export default function AddBloodUnit() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [donors, setDonors] = useState([]);
  const [loadingDonors, setLoadingDonors] = useState(true);

  useEffect(() => {
    const fetchDonors = async () => {
      try {
        const data = await getAllDonors();
        setDonors(data);
      } catch (err) {
        console.error("Failed to load donors:", err);
      } finally {
        setLoadingDonors(false);
      }
    };
    fetchDonors();
  }, []);

  const handleDonorSelect = (e) => {
    const selectedId = e.target.value;
    setErrors(prev => ({ ...prev, donorId: null, donorName: null }));
    if (!selectedId) {
      setForm(prev => ({
        ...prev,
        donorId: "",
        donorName: ""
      }));
      return;
    }
    const donor = donors.find(d => d.donorId === selectedId);
    if (donor) {
      setForm(prev => ({
        ...prev,
        donorId: donor.donorId,
        donorName: donor.name,
        bloodGroup: donor.bloodGroup
      }));
    }
  };

  const [form, setForm] = useState({
    unitId: "",
    bloodGroup: "A+",
    componentType: "Whole Blood",
    donorId: "",
    donorName: "",
    collectionDate: "",
    expirationDate: "",
    unitCount: "1",
    unitVolume: "450",
    temperature: "4.0",
    storageLocation: "Refrigerator A-1",
    testStatus: "Pending",
    remarks: ""
  });

  // Premium Hospital-Themed Alert Mixin
  const HospitalAlert = Swal.mixin({
    width: '320px',
    padding: '1.5rem',
    color: '#0f172a',
    borderRadius: '12px',
    confirmButtonColor: '#061E8A',
    confirmButtonText: 'Continue',
    customClass: {
      popup: 'shadow-2xl border border-gray-100 font-sans',
      title: 'text-lg font-bold tracking-tight',
      htmlContainer: 'text-sm text-gray-500 font-medium'
    },
    buttonsStyling: true,
    showClass: {
      popup: 'animate__animated animate__fadeIn animate__faster'
    },
    hideClass: {
      popup: 'animate__animated animate__fadeOut animate__faster'
    }
  });

  // Generate unique blood unit ID and set defaults on mount, or load details if in Edit Mode
  useEffect(() => {
    if (isEdit) {
      const loadDetails = async () => {
        try {
          const res = await getBloodUnitById(id);
          const totalQty = res.quantity || 450;
          
          let deducedVolume = 450;
          let deducedCount = 1;
          
          if (totalQty % 450 === 0) {
            deducedVolume = 450;
            deducedCount = totalQty / 450;
          } else if (totalQty % 350 === 0) {
            deducedVolume = 350;
            deducedCount = totalQty / 350;
          } else {
            deducedVolume = 450;
            deducedCount = totalQty / 450;
          }

          setForm({
            unitId: res.unitId || "",
            bloodGroup: res.bloodGroup || "A+",
            componentType: res.componentType || "Whole Blood",
            donorId: res.donorId || "",
            donorName: res.donorName || "",
            collectionDate: res.collectionDate || "",
            expirationDate: res.expirationDate || "",
            unitCount: String(deducedCount),
            unitVolume: String(deducedVolume),
            temperature: String(res.temperature || "4.0"),
            storageLocation: res.storageLocation || "Refrigerator A-1",
            testStatus: res.testStatus || "Pending",
            remarks: res.remarks || ""
          });
          // Allow some time for state to settle before enabling automatic expiration calculation
          setTimeout(() => setInitialLoadDone(true), 50);
        } catch (err) {
          console.error(err);
          HospitalAlert.fire({
            icon: "error",
            title: "Error",
            text: "Failed to load blood unit details."
          }).then(() => navigate("/admin/blood-bank"));
        }
      };
      loadDetails();
    } else {
      const randomDigits = Math.floor(1000 + Math.random() * 9000);
      setForm(prev => ({
        ...prev,
        unitId: `UNT-${randomDigits}`,
        collectionDate: new Date().toISOString().split('T')[0],
        expirationDate: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      }));
      setInitialLoadDone(true);
    }
  }, [id, isEdit]);

  // Recalculate expiration date based on component type and collection date
  useEffect(() => {
    if (!form.collectionDate) return;
    if (isEdit && !initialLoadDone) return; // Skip calculation on initial data load in edit mode

    let shelfLifeDays = 35; // default Whole Blood
    if (form.componentType === "Packed RBC") shelfLifeDays = 42;
    else if (form.componentType === "Platelets") shelfLifeDays = 5;
    else if (form.componentType === "Fresh Plasma") shelfLifeDays = 365;
    else if (form.componentType === "Cryoprecipitate") shelfLifeDays = 365;

    const baseDate = new Date(form.collectionDate);
    const calculatedExpiry = new Date(baseDate.getTime() + shelfLifeDays * 24 * 60 * 60 * 1000);

    setForm(prev => ({
      ...prev,
      expirationDate: calculatedExpiry.toISOString().split('T')[0]
    }));
  }, [form.componentType, form.collectionDate, initialLoadDone, isEdit]);

  const update = (key) => (e) => {
    setErrors(prev => ({ ...prev, [key]: null }));
    setForm(prev => ({ ...prev, [key]: e.target.value }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!form.donorId.trim()) newErrors.donorId = "Donor ID is required.";
    if (!form.donorName.trim()) newErrors.donorName = "Donor Name is required.";
    if (!form.collectionDate) newErrors.collectionDate = "Collection date is required.";
    if (!form.expirationDate) newErrors.expirationDate = "Expiration date is required.";
    if (!form.unitCount || isNaN(Number(form.unitCount)) || Number(form.unitCount) <= 0) {
      newErrors.unitCount = "Unit count must be a positive number.";
    }
    if (form.temperature === "" || isNaN(Number(form.temperature))) newErrors.temperature = "Temperature must be a valid number.";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      let calculatedStatus = "Available";
      if (form.testStatus === "Pending") {
        calculatedStatus = "Quarantined";
      } else if (form.testStatus === "Rejected") {
        calculatedStatus = "Discarded";
      }

      const totalQty = Math.round(Number(form.unitCount) * Number(form.unitVolume));
      const bloodUnitPayload = {
        unitId: form.unitId,
        bloodGroup: form.bloodGroup,
        componentType: form.componentType,
        donorId: form.donorId,
        donorName: form.donorName,
        collectionDate: form.collectionDate,
        expirationDate: form.expirationDate,
        quantity: totalQty,
        temperature: Number(form.temperature),
        storageLocation: form.storageLocation,
        testStatus: form.testStatus,
        status: calculatedStatus,
        remarks: form.remarks
      };

      if (isEdit) {
        await updateBloodUnit(id, bloodUnitPayload);
      } else {
        await createBloodUnit(bloodUnitPayload);
      }

      HospitalAlert.fire({
        icon: 'success',
        title: isEdit ? 'Blood Unit Updated' : 'Blood Unit Registered',
        text: `Blood Unit ${form.unitId} (${form.bloodGroup}) ${isEdit ? 'updated' : 'registered'} successfully in storage.`,
        timer: 1800,
        showConfirmButton: false
      }).then(() => {
        navigate("/admin/blood-bank");
      });
    } catch (err) {
      console.error(err);
      HospitalAlert.fire({
        icon: 'error',
        title: 'Error',
        text: isEdit ? 'Failed to update blood unit.' : 'Failed to write blood unit to database.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";
  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-800";
  const inputErrorCls = "w-full rounded-lg border border-red-500 bg-red-50 px-4 py-2.5 text-sm outline-none focus:ring-1 focus:ring-red-200 transition-all font-semibold text-red-950";

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">

      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => navigate("/admin/blood-bank")}
            className="flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-[#061E8A] transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Back to Blood Bank Dashboard</span>
          </button>
          <h1 className="text-2xl font-extrabold text-[#061E8A] mt-2 tracking-tight">{isEdit ? "Edit Blood Unit" : "Add New Blood Unit"}</h1>
          <p className="text-[13px] text-gray-500 mt-1">{isEdit ? "Update blood product parameters and storage configuration." : "Register verified blood products and components into repository storage."}</p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="grid grid-cols-12 gap-8">

        {/* Left Column - Form Fields (8 Columns) */}
        <div className="col-span-12 lg:col-span-8 space-y-6">

          {/* Section 1: Blood Details */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-50 pb-3">
              <div className="p-2 bg-blue-50 text-[#061E8A] rounded-xl"><Droplet size={18} /></div>
              <h2 className="text-sm font-extrabold text-[#061E8A]">Blood Identification & Details</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
              <div>
                <label className={labelCls}>Blood Group *</label>
                <div className="relative">
                  <select
                    value={form.bloodGroup}
                    onChange={update("bloodGroup")}
                    className={`${inputCls} appearance-none pr-10 h-[42px] cursor-pointer bg-white`}
                  >
                    {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                  </div>
                </div>
              </div>

              <div>
                <label className={labelCls}>Component Type *</label>
                <div className="relative">
                  <select
                    value={form.componentType}
                    onChange={update("componentType")}
                    className={`${inputCls} appearance-none pr-10 h-[42px] cursor-pointer bg-white`}
                  >
                    {["Whole Blood", "Packed RBC", "Platelets", "Fresh Plasma", "Cryoprecipitate"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                  </div>
                </div>
              </div>

              <div>
                <label className={labelCls}>Unit *</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={form.unitCount}
                  onChange={update("unitCount")}
                  className={errors.unitCount ? inputErrorCls : inputCls}
                  placeholder="e.g. 1"
                />
                {errors.unitCount && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.unitCount}</p>}
              </div>

              <div>
                <label className={labelCls}>Unit Volume *</label>
                <div className="relative">
                  <select
                    value={form.unitVolume}
                    onChange={update("unitVolume")}
                    className={`${inputCls} appearance-none pr-10 h-[42px] cursor-pointer bg-white`}
                  >
                    <option value="350">350ml</option>
                    <option value="450">450ml</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Donor details */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-50 pb-3">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><ClipboardList size={18} /></div>
              <h2 className="text-sm font-extrabold text-[#061E8A]">Donor Information</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelCls}>Select Registered Donor *</label>
                <div className="relative">
                  <select
                    value={form.donorId}
                    onChange={handleDonorSelect}
                    className={`${errors.donorId ? inputErrorCls : inputCls} appearance-none pr-10 h-[42px] cursor-pointer bg-white`}
                  >
                    <option value="">-- Choose Registered Donor --</option>
                    {donors.map(d => (
                      <option key={d.id} value={d.donorId}>
                        {d.donorId} — {d.name} ({d.bloodGroup})
                      </option>
                    ))}
                    {form.donorId && !donors.some(d => d.donorId === form.donorId) && (
                      <option value={form.donorId}>
                        {form.donorId} — {form.donorName} (Current)
                      </option>
                    )}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                  </div>
                </div>
                {errors.donorId && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.donorId}</p>}
              </div>
            </div>
          </div>

          {/* Section 3: Storage & Safety */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-50 pb-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl"><Thermometer size={18} /></div>
              <h2 className="text-sm font-extrabold text-[#061E8A]">Storage & Safety Parameters</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className={labelCls}>Storage Temperature (°C) *</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.temperature}
                  onChange={update("temperature")}
                  className={errors.temperature ? inputErrorCls : inputCls}
                />
                {errors.temperature && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.temperature}</p>}
              </div>

              <div>
                <label className={labelCls}>Storage Location *</label>
                <div className="relative">
                  <select
                    value={form.storageLocation}
                    onChange={update("storageLocation")}
                    className={`${inputCls} appearance-none pr-10 h-[42px] cursor-pointer bg-white`}
                  >
                    <option value="Refrigerator A-1">Refrigerator A-1 (Whole Blood)</option>
                    <option value="Refrigerator A-2">Refrigerator A-2 (RBC)</option>
                    <option value="Agitator B-1">Agitator B-1 (Platelets)</option>
                    <option value="Freezer C-1">Freezer C-1 (Plasma)</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Status, Expiration & Actions (4 Columns) */}
        <div className="col-span-12 lg:col-span-4 space-y-6">

          {/* Unit Identification Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <h3 className="text-[11px] font-black text-[#061E8A] uppercase tracking-widest border-b border-slate-50 pb-2">Unit Details</h3>

            <div>
              <label className={labelCls}>System Unit ID</label>
              <input
                type="text"
                value={form.unitId}
                readOnly
                className={`${inputCls} bg-slate-100 text-slate-500 font-semibold cursor-not-allowed`}
              />
            </div>

            <div>
              <label className={labelCls}>Collection Date</label>
              <input
                type="date"
                value={form.collectionDate}
                onChange={update("collectionDate")}
                className={errors.collectionDate ? inputErrorCls : inputCls}
              />
              {errors.collectionDate && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.collectionDate}</p>}
            </div>

            <div>
              <label className={labelCls}>Expiration Date</label>
              <input
                type="date"
                value={form.expirationDate}
                onChange={update("expirationDate")}
                className={errors.expirationDate ? inputErrorCls : inputCls}
              />
              {errors.expirationDate && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.expirationDate}</p>}
            </div>
          </div>

          {/* Safety Warning Card */}
          <div className="bg-amber-50/70 border border-amber-100 rounded-2xl p-4 flex gap-3.5">
            <Info size={20} className="text-amber-600 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-amber-800 font-medium">
              <span className="font-bold">Protocol Alert:</span> Registration will append this record to the verified unit database. Expiration alarms trigger automatically when storage time parameters pass. Keep platelette products under constant agitation.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full bg-[#061E8A] hover:bg-[#04155f] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-[#061E8A]/15 cursor-pointer disabled:opacity-60 text-xs"
            >
              <Save size={16} /> {isSaving ? (isEdit ? "Updating..." : "Logging Unit...") : (isEdit ? "Update Blood Unit" : "Register Blood Unit")}
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin/blood-bank")}
              className="w-full bg-white hover:bg-slate-50 text-slate-500 py-3 rounded-xl font-bold flex items-center justify-center gap-2 border border-slate-200 transition-all active:scale-[0.98] shadow-sm cursor-pointer text-xs"
            >
              <X size={16} /> Cancel
            </button>
          </div>

        </div>
      </form>
    </div>
  );
}
