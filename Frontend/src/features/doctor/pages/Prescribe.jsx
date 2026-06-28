import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search, ChevronDown, AlertTriangle, Shield, CheckSquare,
  Square, Trash2, Loader2, User
} from 'lucide-react';
import { getDoctorPatient } from '../api/patientsApi';
import { createDoctorPrescription, getDoctorMedicines } from '../api/prescriptionsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';

// ─── ID generator ────────────────────────────────────────────────────────────
const buildFlowRequestId = () =>
  typeof globalThis.crypto?.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : `rx-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

// ─── DOSAGE FREQUENCY OPTIONS ─────────────────────────────────────────────────
const FREQUENCY_OPTIONS = [
  'Once daily (QD)',
  'Twice daily (BID)',
  'Three times daily (TID)',
  'Four times daily (QID)',
  'Every 8 hours (Q8H)',
  'Every 12 hours (Q12H)',
  'As needed (PRN)',
  'Before meals (AC)',
  'After meals (PC)',
  'At bedtime (QHS)',
];

// ─── STATIC DRUG INTERACTION ALERTS (would come from a drug DB in production) ──
const DRUG_ALERTS = [
  {
    type: 'moderate',
    title: 'Moderate Interaction',
    body: 'Lisinopril interacts with: Hydrochlorothiazide (Potassium depletion risk)',
  },
  {
    type: 'allergy',
    title: 'Patient Allergy',
    body: 'No known allergies to ACE inhibitors detected in patient record.',
  },
];

// ─── SAFETY CHECKLIST ITEMS ──────────────────────────────────────────────────
const INITIAL_CHECKLIST = [
  { id: 1, label: 'Verify patient identity and date of birth', checked: true },
  { id: 2, label: 'Review renal function (Last: 0.9 mg/dL)', checked: true },
  { id: 3, label: 'Confirm potassium monitoring schedule', checked: false },
];

// ─── COMPONENT ────────────────────────────────────────────────────────────────
const Prescribe = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // ── navigation context ──
  const visitId        = location.state?.visitId || null;
  const breadcrumbLabel = location.state?.fromLabel || 'Medical Records';
  const breadcrumbPath  = location.state?.fromPath  || '/doctor/records';
  const breadcrumbState = {
    fromLabel: breadcrumbLabel,
    fromPath:  breadcrumbPath,
    consultationActivity: location.state?.consultationActivity || {},
  };

  // ── remote data ──
  const [patient,          setPatient]          = useState(null);
  const [loadingPatient,   setLoadingPatient]   = useState(true);
  const [doctor,           setDoctor]           = useState(null);
  const [availableMedicines, setAvailableMedicines] = useState([]);
  const [loadingMedicines, setLoadingMedicines] = useState(true);

  // ── submission ──
  const [isSubmitting,   setIsSubmitting]   = useState(false);
  const [isFlowSubmitted, setIsFlowSubmitted] = useState(false);
  const [flowRequestId]  = useState(() => buildFlowRequestId());

  // ── medication form ──
  const [medicine,         setMedicine]         = useState('');
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [isMedSelected,    setIsMedSelected]    = useState(false);
  const [frequency,        setFrequency]        = useState(FREQUENCY_OPTIONS[0]);
  const [duration,         setDuration]         = useState('30');
  const [quantity,         setQuantity]         = useState('30');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [priority,         setPriority]         = useState('ROUTINE');
  const [showDropdown,     setShowDropdown]      = useState(false);
  const dropdownRef = useRef(null);

  // ── medications list (added items) ──
  const [prescriptions, setPrescriptions] = useState([]);

  // ── safety checklist ──
  const [checklist, setChecklist] = useState(INITIAL_CHECKLIST);

  // ─── load remote data ────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        setLoadingPatient(true);
        const data = await getDoctorPatient(id);
        setPatient(data);
      } catch { setPatient(null); }
      finally  { setLoadingPatient(false); }
    })();
  }, [id]);

  useEffect(() => {
    (async () => {
      try {
        setLoadingMedicines(true);
        const data = await getDoctorMedicines();
        setAvailableMedicines(Array.isArray(data) ? data : []);
      } catch { setAvailableMedicines([]); }
      finally  { setLoadingMedicines(false); }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const data = await getDoctorProfile();
        setDoctor(data);
      } catch { setDoctor(null); }
    })();
  }, []);

  // ── close medicine dropdown on outside click ──────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target))
        setShowDropdown(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── filtered medicines ────────────────────────────────────────────────────
  const filteredMedicines = availableMedicines
    .filter((med) => {
      const q = medicine.toLowerCase().trim();
      return !q || med.code.toLowerCase().includes(q) || med.name.toLowerCase().includes(q);
    })
    .map((med) => ({ ...med, label: `${med.code} - ${med.name}` }));

  // ── checklist toggle ──────────────────────────────────────────────────────
  const toggleCheck = (checkId) =>
    setChecklist((prev) =>
      prev.map((item) => item.id === checkId ? { ...item, checked: !item.checked } : item)
    );

  // ── reset form fields ─────────────────────────────────────────────────────
  const resetForm = () => {
    setMedicine('');
    setSelectedMedicine(null);
    setIsMedSelected(false);
    setFrequency(FREQUENCY_OPTIONS[0]);
    setDuration('30');
    setQuantity('30');
    setSpecialInstructions('');
  };

  // ── add medication to list ────────────────────────────────────────────────
  const handleAdd = () => {
    if (!isMedSelected || !selectedMedicine) {
      alert('Please search and select a valid medicine from the list.');
      return;
    }
    if (!duration.trim()) {
      alert('Please enter a duration (days).');
      return;
    }
    const newItem = {
      medicineCode:  selectedMedicine.code,
      medicineName:  selectedMedicine.name,
      frequency,
      duration:      `${duration.trim()} Days`,
      instructions:  specialInstructions.trim(),
      mealTime:      frequency,
      morningDose:   '1',
      afternoonDose: '0',
      nightDose:     frequency.includes('BID') || frequency.includes('TID') ? '1' : '0',
      quantity:      quantity || '1',
    };
    setPrescriptions((prev) => [...prev, newItem]);
    resetForm();
  };

  // ── remove item from list ─────────────────────────────────────────────────
  const handleDelete = (index) =>
    setPrescriptions((prev) => prev.filter((_, i) => i !== index));

  // ── prescription summary derived values ──────────────────────────────────
  const summaryMed  = selectedMedicine ? `${selectedMedicine.name}` : (prescriptions.length > 0 ? `${prescriptions.length} medication(s)` : '—');
  const summaryDose = frequency ? frequency.split('(')[1]?.replace(')', '') || frequency : '—';
  const summaryDispense = duration ? `${duration} Days` : '—';

  // ── confirm prescription ──────────────────────────────────────────────────
  const handleConfirmPrescription = async () => {
    if (isSubmitting || isFlowSubmitted) return;

    if (!doctor) {
      alert('Doctor profile not loaded. Please refresh.');
      return;
    }
    if (!patient) {
      alert('Patient not loaded. Please refresh.');
      return;
    }
    if (prescriptions.length === 0) {
      alert('Please add at least one medication to the list before confirming.');
      return;
    }

    try {
      setIsSubmitting(true);
      await createDoctorPrescription({
        clientRequestId: flowRequestId,
        doctorCode:  doctor.doctorCode,
        patientCode: patient.patientCode,
        patientName: patient.name,
        doctorName:  doctor.fullName,
        visitId,
        priority,
        notes: prescriptions.map((p) => p.instructions).filter(Boolean).join('; ') || null,
        items: prescriptions.map((item) => ({
          medicineCode:  item.medicineCode,
          medicineName:  item.medicineName,
          quantity:      item.quantity,
          duration:      item.duration,
          mealTime:      item.mealTime,
          morningDose:   item.morningDose,
          afternoonDose: item.afternoonDose,
          nightDose:     item.nightDose,
          specialInstructions: item.instructions,
        })),
      });

      setIsFlowSubmitted(true);
      const redirectPath = location.state?.fromPath || `/doctor/patients/${id}`;
      // Navigate back with updated consultation activity or parent state
      navigate(redirectPath, {
        state: location.state?.patientDetailsBreadcrumb || {
          ...breadcrumbState,
          visitId,
          consultationActivity: {
            ...breadcrumbState.consultationActivity,
            prescriptionsHaveItems: true,
          },
        },
      });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to send prescription. Please try again.';
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── save as draft ─────────────────────────────────────────────────────────
  const handleSaveAsDraft = () => {
    // Draft saving is UI-only for now; backend can add a status=DRAFT field later
    alert('Draft saved locally. Connect a draft endpoint to persist it.');
  };

  // ── loading / error states ────────────────────────────────────────────────
  if (loadingPatient) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={32} className="animate-spin text-[#061E8A]" />
      </div>
    );
  }
  if (!patient) {
    return (
      <div className="p-8 text-red-500 font-bold">Patient not found.</div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-5 w-full pb-8">

      {/* ── BREADCRUMB + TITLE ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          {/* breadcrumb */}
          <nav className="flex items-center gap-1.5 text-[12.5px] text-gray-400 font-semibold mb-2">
            {location.state?.breadcrumbs ? (
              location.state.breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  <Link to={crumb.path} className="hover:text-[#061E8A] transition-colors">
                    {crumb.label}
                  </Link>
                  <span className="text-gray-300">›</span>
                </React.Fragment>
              ))
            ) : (
              <>
                {breadcrumbLabel !== 'Patient Details' && (
                  <>
                    <Link to={breadcrumbPath} className="hover:text-[#061E8A] transition-colors">
                      {breadcrumbLabel}
                    </Link>
                    <span className="text-gray-300">›</span>
                  </>
                )}
                <Link to={`/doctor/patients/${id}`} state={location.state?.patientDetailsBreadcrumb || breadcrumbState} className="hover:text-[#061E8A] transition-colors">
                  Patient Files
                </Link>
                <span className="text-gray-300">›</span>
              </>
            )}
            <span className="text-[#061E8A]">New Prescription</span>
          </nav>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            Create Prescription
          </h1>
        </div>

        {/* Patient chip */}
        <div className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-4 py-2.5 shadow-sm shrink-0">
          {patient.profilePicture ? (
            <img src={patient.profilePicture} alt={patient.name} className="w-9 h-9 rounded-full object-cover" />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[#061E8A]/10 flex items-center justify-center shrink-0">
              <User size={16} className="text-[#061E8A]" />
            </div>
          )}
          <div>
            <p className="text-[13.5px] font-extrabold text-gray-900 leading-tight">{patient.name}</p>
            <p className="text-[11px] text-gray-400 font-semibold mt-0.5">
              ID: #{patient.patientCode} • Age: {patient.age} • {patient.sex}
            </p>
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT: LEFT (form) + RIGHT (sidebar) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5">

        {/* ═══════════════════════════════════════════════════════════════════
            LEFT COLUMN
        ═══════════════════════════════════════════════════════════════════ */}
        <div className="flex flex-col gap-5">

          {/* ── MEDICATION DETAILS CARD ── */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col gap-5">
            {/* card header */}
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#061E8A]/10 flex items-center justify-center shrink-0">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3ZM13 17H11V13H7V11H11V7H13V11H17V13H13V17Z" fill="#061E8A"/>
                </svg>
              </div>
              <h2 className="text-[15px] font-extrabold text-gray-900 tracking-tight">Medication Details</h2>
            </div>

            {/* row 1: medication + frequency */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Select Medication */}
              <div className="flex flex-col gap-1.5" ref={dropdownRef}>
                <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Select Medication</label>
                <div className="relative">
                  <input
                    type="text"
                    value={medicine}
                    onChange={(e) => {
                      setMedicine(e.target.value);
                      setSelectedMedicine(null);
                      setIsMedSelected(false);
                      setShowDropdown(true);
                    }}
                    onFocus={() => setShowDropdown(true)}
                    placeholder="e.g. Lisinopril 10mg"
                    className="w-full h-[42px] rounded-xl border border-gray-200 bg-[#F7F9FF] pl-4 pr-10 text-[13.5px] text-gray-800 font-medium outline-none focus:ring-1 focus:ring-[#061E8A]/20 focus:border-[#061E8A]/30"
                  />
                  <Search size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  {showDropdown && (
                    <ul className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-gray-100 max-h-48 overflow-y-auto z-50 py-1.5">
                      {filteredMedicines.length > 0 ? filteredMedicines.map((med, i) => (
                        <li
                          key={i}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setMedicine(med.label);
                            setSelectedMedicine(med);
                            setIsMedSelected(true);
                            setShowDropdown(false);
                          }}
                          className="px-4 py-2 text-[13px] text-gray-700 hover:bg-[#F0F4FF] hover:text-[#061E8A] cursor-pointer transition-colors"
                        >
                          {med.label}
                        </li>
                      )) : (
                        <li className="px-4 py-2 text-[13px] text-gray-400 italic">
                          {loadingMedicines ? 'Loading medicines…' : 'No medicine found'}
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              </div>

              {/* Dosage Frequency */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Dosage Frequency</label>
                <div className="relative">
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    className="w-full h-[42px] rounded-xl border border-gray-200 bg-[#F7F9FF] pl-4 pr-8 text-[13.5px] text-gray-800 font-medium outline-none focus:ring-1 focus:ring-[#061E8A]/20 appearance-none cursor-pointer"
                  >
                    {FREQUENCY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* row 2: duration + refills */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Duration (Days)</label>
                <input
                  type="number"
                  min="1"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="h-[42px] rounded-xl border border-gray-200 bg-[#F7F9FF] px-4 text-[13.5px] text-gray-800 font-medium outline-none focus:ring-1 focus:ring-[#061E8A]/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="h-[42px] rounded-xl border border-gray-200 bg-[#F7F9FF] px-4 text-[13.5px] text-gray-800 font-medium outline-none focus:ring-1 focus:ring-[#061E8A]/20"
                />
              </div>
            </div>

            {/* row 3: special instructions */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Special Instructions</label>
              <textarea
                rows={3}
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="Take with food in the morning…"
                className="w-full rounded-xl border border-gray-200 bg-[#F7F9FF] px-4 py-3 text-[13.5px] text-gray-700 font-medium outline-none resize-none focus:ring-1 focus:ring-[#061E8A]/20 leading-relaxed"
              />
            </div>

            {/* ── ADD BUTTON ── */}
            <div className="flex justify-end pt-1">
              <button
                onClick={handleAdd}
                className="flex items-center gap-2 px-6 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-xl font-bold text-[13.5px] transition-colors shadow-sm cursor-pointer outline-none"
              >
                + Add Medication
              </button>
            </div>
          </div>

          {/* ── MEDICATIONS LIST CARD ── */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col gap-4">
            {/* card header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#061E8A]/10 flex items-center justify-center shrink-0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M9 5H7C5.9 5 5 5.9 5 7V19C5 20.1 5.9 21 7 21H17C18.1 21 19 20.1 19 19V7C19 5.9 18.1 5 17 5H15M9 5C9 5.55 9.45 6 10 6H14C14.55 6 15 5.55 15 5M9 5C9 4.45 9.45 4 10 4H14C14.55 4 15 4.45 15 5M12 12H15M12 16H15M9 12H9.01M9 16H9.01" stroke="#061E8A" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                </div>
                <h2 className="text-[15px] font-extrabold text-gray-900 tracking-tight">Medications List</h2>
              </div>
              {prescriptions.length > 0 && (
                <span className="text-[11px] font-extrabold text-[#061E8A] bg-[#EFF6FF] border border-[#DBEAFE] px-2.5 py-0.5 rounded-full">
                  {prescriptions.length} item{prescriptions.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>

            {/* table */}
            <div className="overflow-x-auto border border-gray-100 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-3 px-4 font-semibold rounded-tl-xl">Medicine</th>
                    <th className="py-3 px-4 font-semibold">Frequency</th>
                    <th className="py-3 px-4 font-semibold">Duration</th>
                    <th className="py-3 px-4 font-semibold">Quantity</th>
                    <th className="py-3 px-4 font-semibold">Instructions</th>
                    <th className="py-3 px-4 font-semibold text-center rounded-tr-xl">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {prescriptions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-gray-400 text-[13px] italic">
                        No medications added yet. Fill the form above and click "+ Add Medication".
                      </td>
                    </tr>
                  ) : (
                    prescriptions.map((item, index) => (
                      <tr key={index} className="text-[13px] text-gray-600 hover:bg-gray-50/50 transition-colors">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-gray-900 text-[13px]">{item.medicineCode}-{item.medicineName}</p>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-gray-700">{item.frequency}</td>
                        <td className="py-3.5 px-4 font-medium text-gray-700">{item.duration}</td>
                        <td className="py-3.5 px-4 font-medium text-gray-700">{item.quantity}</td>
                        <td className="py-3.5 px-4 font-medium text-gray-500 max-w-[160px] truncate">
                          {item.instructions || <span className="text-gray-300 italic">—</span>}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => handleDelete(index)}
                            className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-gray-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors outline-none cursor-pointer mx-auto"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* ═══════════════════════════════════════════════════════════════════
            RIGHT SIDEBAR
        ═══════════════════════════════════════════════════════════════════ */}
        <div className="flex flex-col gap-4">

          {/* ── DRUG INTERACTION ALERTS ── */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle size={15} className="text-amber-500" />
              <h3 className="text-[13.5px] font-extrabold text-gray-900">Drug Interaction Alerts</h3>
            </div>

            <div className="flex flex-col gap-2.5">
              {DRUG_ALERTS.map((alert, i) => (
                <div
                  key={i}
                  className={`rounded-xl border px-3.5 py-3 ${
                    alert.type === 'moderate'
                      ? 'border-amber-200 bg-amber-50/60'
                      : 'border-blue-100 bg-blue-50/40'
                  }`}
                >
                  <p className={`text-[11.5px] font-extrabold mb-0.5 ${
                    alert.type === 'moderate' ? 'text-amber-700' : 'text-[#061E8A]'
                  }`}>
                    {alert.title}
                  </p>
                  <p className="text-[12px] text-gray-600 font-medium leading-relaxed">{alert.body}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── SAFETY CHECKLIST ── */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col gap-3">
            <h3 className="text-[13.5px] font-extrabold text-gray-900">Safety Checklist</h3>
            <div className="flex flex-col gap-2.5">
              {checklist.map((item) => (
                <button
                  key={item.id}
                  onClick={() => toggleCheck(item.id)}
                  className="flex items-start gap-2.5 text-left outline-none cursor-pointer bg-transparent border-none w-full"
                >
                  {item.checked ? (
                    <CheckSquare size={16} className="text-[#061E8A] shrink-0 mt-0.5" />
                  ) : (
                    <Square size={16} className="text-gray-300 shrink-0 mt-0.5" />
                  )}
                  <span className={`text-[12.5px] font-semibold leading-snug ${
                    item.checked ? 'text-gray-700' : 'text-gray-400'
                  }`}>
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* ── INSURANCE PROVIDER ── */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-col gap-2">
            <p className="text-[10.5px] text-gray-400 font-semibold uppercase tracking-wider">Insurance Provider</p>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-extrabold text-gray-900">BlueCross BlueShield</p>
                <p className="text-[11px] text-gray-400 font-semibold mt-0.5">ID: BCBS-00921-X</p>
              </div>
              <span className="text-[10px] font-extrabold text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full tracking-wider uppercase shrink-0">
                ACTIVE
              </span>
            </div>
          </div>

          <div className="bg-[#061E8A] rounded-2xl p-5 flex flex-col gap-4">
            <p className="text-[10px] font-extrabold text-white/60 uppercase tracking-widest">
              Prescription Summary
            </p>

            <div className="flex flex-col gap-2.5">
              {[
                { label: 'Medication', value: summaryMed },
                { label: 'Dose', value: `1 Tablet ${summaryDose}` },
                { label: 'Dispense', value: summaryDispense },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-[12.5px] text-white/60 font-semibold">{label}</span>
                  <span className="text-[12.5px] text-white font-extrabold">{value}</span>
                </div>
              ))}
            </div>

            {/* Priority selector inside summary */}
            <div className="border-t border-white/10 pt-3 flex flex-col gap-1.5">
              <label className="text-[10px] font-extrabold text-white/50 uppercase tracking-widest">Priority</label>
              <div className="relative">
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full h-[36px] rounded-xl bg-white/10 border border-white/20 text-white text-[12.5px] font-semibold px-3 outline-none cursor-pointer appearance-none"
                >
                  <option value="ROUTINE" className="text-gray-900 bg-white">Routine</option>
                  <option value="URGENT" className="text-gray-900 bg-white">Urgent</option>
                  <option value="CRITICAL" className="text-gray-900 bg-white">Critical</option>
                </select>
                <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 pointer-events-none" />
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col gap-2.5 mt-1">
              <button
                onClick={handleConfirmPrescription}
                disabled={isSubmitting || isFlowSubmitted}
                className="w-full py-2.5 bg-white text-[#061E8A] rounded-xl font-extrabold text-[13px] hover:bg-blue-50 disabled:opacity-60 disabled:cursor-not-allowed transition-colors outline-none cursor-pointer flex items-center justify-center gap-2"
              >
                {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                {isSubmitting ? 'Confirming…' : isFlowSubmitted ? 'Sent ✓' : 'Confirm Prescription'}
              </button>
              <button
                onClick={handleSaveAsDraft}
                disabled={isSubmitting || isFlowSubmitted}
                className="w-full py-2.5 bg-transparent border border-white/30 text-white rounded-xl font-extrabold text-[13px] hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors outline-none cursor-pointer"
              >
                Save as Draft
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Prescribe;