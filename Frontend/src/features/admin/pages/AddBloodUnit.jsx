import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import customSwal from "../../../utils/customSwal.js";
import { ArrowLeft, Save, X, Info, Droplet, Beaker, ClipboardList, Thermometer, Calendar, UserPlus, Plus } from "lucide-react";
import { validatePhoneNumber, COUNTRY_PHONE_CONFIG } from "../../pharmacist/utils/phoneValidation.js";
import { createBloodUnit, getBloodUnitById, updateBloodUnit, getAllDonors, getAllBloodUnits, registerDonor } from "../../../services/adminService";
import Swal from 'sweetalert2';
import Breadcrumbs from "../components/Breadcrumbs";

export const BLOOD_COMPONENTS = [
  {
    value: "Whole Blood",
    label: "Whole Blood",
    defaultTemp: "4.0",
    tempMin: 2.0,
    tempMax: 6.0,
    tempRange: "2°C to 6°C",
    defaultLocation: "Blood Bank Refrigerator (2°C - 6°C)",
    guideline: "Store at 2°C to 6°C in a blood bank refrigerator.",
    shelfLifeDays: 35,
    locations: [
      "Blood Bank Refrigerator (2°C - 6°C)",
      "Refrigerator A-1 (Main Blood Bank)",
      "Refrigerator A-2 (Emergency Reserve)"
    ]
  },
  {
    value: "Packed Red Blood Cells (PRBC)",
    label: "Packed Red Blood Cells (PRBC)",
    defaultTemp: "4.0",
    tempMin: 2.0,
    tempMax: 6.0,
    tempRange: "2°C to 6°C",
    defaultLocation: "Blood Bank Refrigerator (2°C - 6°C)",
    guideline: "Store at 2°C to 6°C in a blood bank refrigerator.",
    shelfLifeDays: 42,
    locations: [
      "Blood Bank Refrigerator (2°C - 6°C)",
      "Refrigerator A-1 (Main Blood Bank)",
      "Refrigerator A-2 (Surgical Stock)"
    ]
  },
  {
    value: "Platelets",
    label: "Platelets",
    defaultTemp: "22.0",
    tempMin: 20.0,
    tempMax: 24.0,
    tempRange: "20°C to 24°C",
    defaultLocation: "Platelet Agitator / Incubator (20°C - 24°C)",
    guideline: "Store at 20°C to 24°C with continuous gentle agitation.",
    shelfLifeDays: 5,
    locations: [
      "Platelet Agitator / Incubator (20°C - 24°C)",
      "Agitator B-1 (Platelets)",
      "Agitator B-2 (Incubator)"
    ]
  },
  {
    value: "Fresh Frozen Plasma (FFP)",
    label: "Fresh Frozen Plasma (FFP)",
    defaultTemp: "-18.0",
    tempMin: -80.0,
    tempMax: -18.0,
    tempRange: "−18°C or colder",
    defaultLocation: "Plasma Freezer (-18°C or colder)",
    guideline: "Store frozen at −18°C or colder.",
    shelfLifeDays: 365,
    locations: [
      "Plasma Freezer (-18°C or colder)",
      "Freezer C-1 (Plasma -20°C)",
      "Ultra-Low Freezer C-2 (-40°C)"
    ]
  },
  {
    value: "Cryoprecipitate",
    label: "Cryoprecipitate",
    defaultTemp: "-18.0",
    tempMin: -80.0,
    tempMax: -18.0,
    tempRange: "−18°C or colder",
    defaultLocation: "Cryo Freezer (-18°C or colder)",
    guideline: "Store frozen at −18°C or colder.",
    shelfLifeDays: 365,
    locations: [
      "Cryo Freezer (-18°C or colder)",
      "Freezer C-3 (Cryo -25°C)",
      "Plasma Freezer (-18°C or colder)"
    ]
  }
];

export const getComponentConfig = (type) => {
  if (!type) return BLOOD_COMPONENTS[0];
  const normalized = String(type).trim().toLowerCase();
  if (normalized.includes("whole")) return BLOOD_COMPONENTS[0];
  if (normalized.includes("packed") || normalized.includes("prbc") || normalized.includes("rbc")) return BLOOD_COMPONENTS[1];
  if (normalized.includes("platelet")) return BLOOD_COMPONENTS[2];
  if (normalized.includes("plasma") || normalized.includes("ffp")) return BLOOD_COMPONENTS[3];
  if (normalized.includes("cryo")) return BLOOD_COMPONENTS[4];
  return BLOOD_COMPONENTS[0];
};

export default function AddBloodUnit() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [donors, setDonors] = useState([]);
  const [loadingDonors, setLoadingDonors] = useState(true);

  // Quick Register Donor Modal State
  const [showRegisterDonorModal, setShowRegisterDonorModal] = useState(false);
  const [newDonorForm, setNewDonorForm] = useState({
    name: "",
    nationalId: "",
    dateOfBirth: "",
    phone: "",
    bloodGroup: "A+",
    donorType: "Voluntary",
    lastDonated: ""
  });
  const [registerDonorErrors, setRegisterDonorErrors] = useState({});
  const [isRegisteringDonor, setIsRegisteringDonor] = useState(false);

  const [selectedCountryCode, setSelectedCountryCode] = useState("+94");
  const [localPhone, setLocalPhone] = useState("");
  const [isCustomStorageLocation, setIsCustomStorageLocation] = useState(false);

  const sortedCountries = useMemo(() => {
    return Object.entries(COUNTRY_PHONE_CONFIG)
      .map(([code, details]) => ({
        code: `+${code}`,
        name: details.name,
        length: details.length
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const getPhonePlaceholder = () => {
    const cleanCC = selectedCountryCode.replace("+", "");
    const config = COUNTRY_PHONE_CONFIG[cleanCC];
    if (config) {
      return `e.g. ${config.length} digits number`;
    }
    return "e.g. 9 digits number";
  };

  const handleCountryCodeChange = (code) => {
    setRegisterDonorErrors(prev => ({ ...prev, phone: null }));
    setSelectedCountryCode(code);

    const cleanCC = code.replace("+", "");
    const config = COUNTRY_PHONE_CONFIG[cleanCC];
    const maxLength = config ? config.length : (15 - cleanCC.length);

    const digitsOnly = localPhone.replace(/\D/g, "");
    if (digitsOnly.length > maxLength) {
      const countryName = config ? config.name : "this country code";
      setRegisterDonorErrors(prev => ({
        ...prev,
        phone: `For ${countryName} (+${cleanCC}), the phone number cannot exceed ${maxLength} digits.`
      }));

      let keptDigits = 0;
      let truncated = "";
      for (let i = 0; i < localPhone.length; i++) {
        const char = localPhone[i];
        if (/\d/.test(char)) {
          if (keptDigits < maxLength) {
            keptDigits++;
            truncated += char;
          }
        } else {
          truncated += char;
        }
      }
      setLocalPhone(truncated);
      const combined = truncated.trim() ? (code + " " + truncated.trim()) : "";
      setNewDonorForm(p => ({ ...p, phone: combined }));
      return;
    }

    const combined = localPhone.trim() ? (code + " " + localPhone.trim()) : "";
    setNewDonorForm(p => ({ ...p, phone: combined }));
  };

  const handleLocalPhoneChange = (val) => {
    setRegisterDonorErrors(prev => ({ ...prev, phone: null }));
    const sanitized = val.replace(/[^\d\s\-()]/g, "");
    const digitsOnly = sanitized.replace(/\D/g, "");

    const cleanCC = selectedCountryCode.replace("+", "");
    const config = COUNTRY_PHONE_CONFIG[cleanCC];
    const maxLength = config ? config.length : (15 - cleanCC.length);

    if (digitsOnly.length > maxLength) {
      const countryName = config ? config.name : "this country code";
      setRegisterDonorErrors(prev => ({
        ...prev,
        phone: `For ${countryName} (+${cleanCC}), the phone number cannot exceed ${maxLength} digits.`
      }));

      let keptDigits = 0;
      let truncated = "";
      for (let i = 0; i < sanitized.length; i++) {
        const char = sanitized[i];
        if (/\d/.test(char)) {
          if (keptDigits < maxLength) {
            keptDigits++;
            truncated += char;
          }
        } else {
          truncated += char;
        }
      }
      setLocalPhone(truncated);
      const combined = truncated.trim() ? (selectedCountryCode + " " + truncated.trim()) : "";
      setNewDonorForm(p => ({ ...p, phone: combined }));
      return;
    }

    setLocalPhone(sanitized);
    const combined = sanitized.trim() ? (selectedCountryCode + " " + sanitized.trim()) : "";
    setNewDonorForm(p => ({ ...p, phone: combined }));
  };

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
    quantity: "1",
    temperature: "4.0",
    storageLocation: "Refrigerator A-1",
    testStatus: "Pending",
    remarks: ""
  });

  const handleOpenRegisterDonorModal = () => {
    setSelectedCountryCode("+94");
    setLocalPhone("");
    setNewDonorForm({
      name: "",
      nationalId: "",
      dateOfBirth: "",
      phone: "",
      bloodGroup: form.bloodGroup || "A+",
      donorType: "Voluntary",
      lastDonated: form.collectionDate || new Date().toISOString().split('T')[0]
    });
    setRegisterDonorErrors({});
    setShowRegisterDonorModal(true);
  };

  const handleNewDonorFormChange = (key) => (e) => {
    const val = e.target.value;
    setRegisterDonorErrors((prev) => ({ ...prev, [key]: null }));

    if (key === "nationalId") {
      const sanitized = val.replace(/[^0-9Vv]/g, "");
      if (sanitized.length > 12) {
        setRegisterDonorErrors((prev) => ({ ...prev, nationalId: "National ID must contain 12 numbers or 9 numbers ending with 'V'." }));
        return;
      }
      setNewDonorForm((prev) => ({ ...prev, nationalId: sanitized }));
      return;
    }

    setNewDonorForm((prev) => ({ ...prev, [key]: val }));
  };

  // Standard donor age limits (Sri Lanka: 18 - 60 years)
  const getDonorDobBounds = () => {
    const today = new Date();
    const maxYear = today.getFullYear() - 18;
    const minYear = today.getFullYear() - 60;
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return {
      minDob: `${minYear}-${month}-${day}`,
      maxDob: `${maxYear}-${month}-${day}`
    };
  };

  const calculateDonorAge = (dobString) => {
    if (!dobString) return null;
    const birthDate = new Date(dobString);
    if (isNaN(birthDate.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const handleRegisterDonorSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!newDonorForm.name.trim()) errs.name = "Full name is required";

    if (!newDonorForm.nationalId.trim()) {
      errs.nationalId = "National ID is required";
    } else {
      const nic = newDonorForm.nationalId.trim();
      const isValidNic = /^(\d{12}|\d{9}[Vv])$/.test(nic);
      if (!isValidNic) {
        errs.nationalId = "National ID must contain 12 numbers or 9 numbers ending with 'V'.";
      }
    }

    if (!newDonorForm.dateOfBirth.trim()) {
      errs.dateOfBirth = "Date of birth is required";
    } else {
      const age = calculateDonorAge(newDonorForm.dateOfBirth);
      if (age === null) {
        errs.dateOfBirth = "Please enter a valid Date of Birth";
      } else if (age < 18 || age > 60) {
        errs.dateOfBirth = "Donor must be between 18 and 60 years of age (Sri Lanka standard).";
      }
    }

    if (!newDonorForm.phone.trim()) {
      errs.phone = "Phone number is required";
    } else {
      const valRes = validatePhoneNumber(newDonorForm.phone);
      if (!valRes.valid) {
        errs.phone = valRes.message;
      }
    }

    if (Object.keys(errs).length > 0) {
      setRegisterDonorErrors(errs);
      return;
    }

    setIsRegisteringDonor(true);
    try {
      const payload = { ...newDonorForm };
      const createdDonor = await registerDonor(payload);
      const freshDonors = await getAllDonors();
      setDonors(freshDonors);

      setForm((prev) => ({
        ...prev,
        donorId: createdDonor.donorId,
        donorName: createdDonor.name,
        bloodGroup: createdDonor.bloodGroup
      }));
      setErrors((prev) => ({ ...prev, donorId: null, donorName: null }));

      setShowRegisterDonorModal(false);
      customSwal.success(`Donor ${createdDonor.name} (${createdDonor.donorId}) registered & selected!`);
      setShowNewDonorModal(false);
    } catch (err) {
      console.error(err);
      customSwal.error('Failed to register donor.');
    } finally {
      setIsRegisteringDonor(false);
    }
  };

  // Generate unique blood unit ID and set defaults on mount, or load details if in Edit Mode
  useEffect(() => {
    if (isEdit) {
      const loadDetails = async () => {
        try {
          const res = await getBloodUnitById(id);
          const comp = res.componentType || "Whole Blood";
          const cfg = getComponentConfig(comp);
          const customLoc = res.storageLocation && !cfg.locations.includes(res.storageLocation);
          setIsCustomStorageLocation(Boolean(customLoc));
          setForm({
            unitId: res.unitId || "",
            bloodGroup: res.bloodGroup || "A+",
            componentType: comp,
            donorId: res.donorId || "",
            donorName: res.donorName || "",
            collectionDate: res.collectionDate || "",
            expirationDate: res.expirationDate || "",
            quantity: String(res.quantity || 1),
            temperature: String(res.temperature !== undefined && res.temperature !== null ? res.temperature : cfg.defaultTemp),
            storageLocation: res.storageLocation || cfg.defaultLocation,
            testStatus: res.testStatus || "Pending",
            remarks: res.remarks || ""
          });
          // Allow some time for state to settle before enabling automatic expiration calculation
          setTimeout(() => setInitialLoadDone(true), 50);
        } catch (err) {
          console.error(err);
          customSwal.error("Failed to load blood unit details.");
          navigate("/admin/blood-bank");
        }
      };
      loadDetails();
    } else {
      const generateId = async () => {
        try {
          const units = await getAllBloodUnits();
          let maxNum = 0;
          if (Array.isArray(units)) {
            units.forEach(u => {
              if (u.unitId && u.unitId.startsWith("BLD-")) {
                const num = parseInt(u.unitId.replace("BLD-", ""), 10);
                if (!isNaN(num) && num > maxNum) {
                  maxNum = num;
                }
              }
            });
          }
          const nextId = `BLD-${maxNum + 1}`;
          setForm(prev => ({
            ...prev,
            unitId: nextId,
            collectionDate: new Date().toISOString().split('T')[0],
            expirationDate: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
          }));
        } catch (e) {
          console.error("Error generating BLD ID:", e);
          setForm(prev => ({
            ...prev,
            unitId: `BLD-1`,
            collectionDate: new Date().toISOString().split('T')[0],
            expirationDate: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
          }));
        } finally {
          setInitialLoadDone(true);
        }
      };
      generateId();
    }
  }, [id, isEdit]);

  const currentConfig = useMemo(() => getComponentConfig(form.componentType), [form.componentType]);

  // Calculate the maximum allowed expiration date based on component type and collection date
  const maxExpirationDate = useMemo(() => {
    if (!form.collectionDate) return "";
    const cfg = getComponentConfig(form.componentType);
    const shelfLifeDays = cfg.shelfLifeDays || 35;
    const baseDate = new Date(form.collectionDate);
    const maxExpiry = new Date(baseDate.getTime() + shelfLifeDays * 24 * 60 * 60 * 1000);
    return maxExpiry.toISOString().split("T")[0];
  }, [form.collectionDate, form.componentType]);

  // Set default expiration date or cap it if it exceeds maximum shelf life
  useEffect(() => {
    if (!form.collectionDate) return;
    if (isEdit && !initialLoadDone) return; // Skip calculation on initial data load in edit mode

    const cfg = getComponentConfig(form.componentType);
    const shelfLifeDays = cfg.shelfLifeDays || 35;

    const baseDate = new Date(form.collectionDate);
    const calculatedMaxExpiry = new Date(baseDate.getTime() + shelfLifeDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    setForm(prev => {
      // If expiration date is missing, or exceeds max shelf life, or is before collection date, adjust to max
      if (!prev.expirationDate || prev.expirationDate > calculatedMaxExpiry || (prev.collectionDate && prev.expirationDate < prev.collectionDate)) {
        return {
          ...prev,
          expirationDate: calculatedMaxExpiry
        };
      }
      return prev;
    });
  }, [form.componentType, form.collectionDate, initialLoadDone, isEdit]);

  const update = (key) => (e) => {
    const val = e.target.value;
    setErrors(prev => ({ ...prev, [key]: null }));

    if (key === "componentType") {
      const cfg = getComponentConfig(val);
      setForm(prev => ({
        ...prev,
        componentType: val,
        temperature: cfg.defaultTemp,
        ...(!isCustomStorageLocation ? { storageLocation: cfg.defaultLocation } : {})
      }));
      setErrors(prev => ({ ...prev, componentType: null, temperature: null, storageLocation: null }));
      return;
    }

    if (key === "expirationDate") {
      if (maxExpirationDate && val > maxExpirationDate) {
        const cfg = getComponentConfig(form.componentType);
        setErrors(prev => ({
          ...prev,
          expirationDate: `Expiration date cannot exceed ${cfg.shelfLifeDays} days for ${cfg.label} (Max: ${maxExpirationDate}).`
        }));
      } else if (form.collectionDate && val < form.collectionDate) {
        setErrors(prev => ({
          ...prev,
          expirationDate: `Expiration date cannot be earlier than collection date (${form.collectionDate}).`
        }));
      } else {
        setErrors(prev => ({ ...prev, expirationDate: null }));
      }
      setForm(prev => ({ ...prev, expirationDate: val }));
      return;
    }

    if (key === "collectionDate") {
      setForm(prev => {
        const cfg = getComponentConfig(prev.componentType);
        const shelfLifeDays = cfg.shelfLifeDays || 35;
        const newBase = new Date(val);
        const newMax = new Date(newBase.getTime() + shelfLifeDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        
        let newExpiry = prev.expirationDate;
        if (!newExpiry || newExpiry > newMax || newExpiry < val) {
          newExpiry = newMax;
        }
        return {
          ...prev,
          collectionDate: val,
          expirationDate: newExpiry
        };
      });
      return;
    }

    if (key === "quantity") {
      const amount = Number(val);
      if (val.trim() === "") {
        setErrors(prev => ({ ...prev, quantity: "Quantity is required." }));
      } else if (isNaN(amount)) {
        setErrors(prev => ({ ...prev, quantity: "Quantity must be a valid number." }));
      } else if (amount <= 0) {
        setErrors(prev => ({ ...prev, quantity: "Quantity must be greater than 0." }));
      } else {
        setErrors(prev => ({ ...prev, quantity: null }));
      }
      setForm(prev => ({ ...prev, quantity: val }));
    } else if (key === "bloodGroup") {
      setForm(prev => {
        const selectedDonor = donors.find(d => d.donorId === prev.donorId);
        const isDonorGroupMismatch = selectedDonor && selectedDonor.bloodGroup !== val;
        return {
          ...prev,
          bloodGroup: val,
          ...(isDonorGroupMismatch ? { donorId: "", donorName: "" } : {})
        };
      });
    } else {
      setForm(prev => ({ ...prev, [key]: val }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!form.donorId.trim()) newErrors.donorId = "Donor ID is required.";
    if (!form.donorName.trim()) newErrors.donorName = "Donor Name is required.";
    if (!form.collectionDate) newErrors.collectionDate = "Collection date is required.";

    const cfg = getComponentConfig(form.componentType);
    if (!form.expirationDate) {
      newErrors.expirationDate = "Expiration date is required.";
    } else if (maxExpirationDate && form.expirationDate > maxExpirationDate) {
      newErrors.expirationDate = `Expiration date cannot exceed maximum shelf life of ${cfg.shelfLifeDays} days for ${cfg.label} (Max allowed: ${maxExpirationDate}).`;
    } else if (form.collectionDate && form.expirationDate < form.collectionDate) {
      newErrors.expirationDate = `Expiration date cannot be earlier than collection date (${form.collectionDate}).`;
    }

    if (!form.quantity || isNaN(Number(form.quantity)) || Number(form.quantity) <= 0) {
      newErrors.quantity = "Quantity must be greater than 0.";
    }
    if (!form.storageLocation || !form.storageLocation.trim()) {
      newErrors.storageLocation = "Storage location is required.";
    }

    const tempNum = Number(form.temperature);
    if (form.temperature === "" || isNaN(tempNum)) {
      newErrors.temperature = "Temperature must be a valid number.";
    } else if (tempNum < cfg.tempMin || tempNum > cfg.tempMax) {
      newErrors.temperature = `${cfg.label} must be stored at ${cfg.tempRange} (entered: ${tempNum}°C)`;
    }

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

      const totalQty = Math.round(Number(form.quantity));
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

      let saved;
      if (isEdit) {
        saved = await updateBloodUnit(id, bloodUnitPayload);
      } else {
        saved = await createBloodUnit(bloodUnitPayload);
      }

      // The server may hand back a different unitId: the code generated here is derived from
      // the visible units only, and soft-deleted units still hold their (unique) code. Report
      // what was actually stored rather than what was proposed.
      const savedUnitId = saved?.unitId || form.unitId;
      customSwal.success(`Blood Unit ${savedUnitId} (${form.bloodGroup}) ${isEdit ? 'updated' : 'registered'} successfully.`);
      navigate("/admin/blood-bank");
    } catch (err) {
      console.error(err);
      const serverMessage = err?.response?.data?.message || err?.response?.data?.error || err?.message;
      customSwal.error(
        (isEdit ? 'Failed to update blood unit.' : 'Failed to register blood unit.') +
        (serverMessage ? ` ${serverMessage}` : '')
      );
    } finally {
      setIsSaving(false);
    }
  };

  const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";
  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-800";
  const inputErrorCls = "w-full rounded-lg border border-red-500 bg-red-50 px-4 py-2.5 text-sm outline-none focus:ring-1 focus:ring-red-200 transition-all font-semibold text-red-950";

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300 p-6 font-sans">

      {/* Navigation Breadcrumb */}
      <Breadcrumbs
        items={[
          { label: "Blood Bank", to: "/admin/blood-bank" },
          { label: isEdit ? "Edit Blood Unit" : "Add New Blood Unit" }
        ]}
      />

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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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
                    className={`${inputCls} appearance-none pr-10 h-[42px] cursor-pointer bg-white font-semibold`}
                  >
                    {BLOOD_COMPONENTS.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                    {!BLOOD_COMPONENTS.some(c => c.value === form.componentType) && (
                      <option value={form.componentType}>{form.componentType}</option>
                    )}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                  </div>
                </div>
              </div>

              <div>
                <label className={labelCls}>Quantity (Units) *</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={form.quantity}
                  onChange={update("quantity")}
                  className={errors.quantity ? inputErrorCls : inputCls}
                  placeholder="e.g. 1"
                />
                {errors.quantity && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.quantity}</p>}
              </div>
            </div>
          </div>

          {/* Section 2: Donor details */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-50 pb-3 flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><ClipboardList size={18} /></div>
                <h2 className="text-sm font-extrabold text-[#061E8A]">Donor Information</h2>
              </div>
              <button
                type="button"
                onClick={handleOpenRegisterDonorModal}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm shadow-emerald-600/20"
              >
                <UserPlus size={14} /> Register New Donor
              </button>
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
                    <option value="">-- Choose Registered Donor ({form.bloodGroup || 'All'}) --</option>
                    {donors
                      .filter(d => !form.bloodGroup || d.bloodGroup === form.bloodGroup)
                      .map(d => (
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
            <div className="flex items-center justify-between border-b border-slate-50 pb-3 flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl"><Thermometer size={18} /></div>
                <h2 className="text-sm font-extrabold text-[#061E8A]">Storage & Safety Parameters</h2>
              </div>
              <span className="text-[11px] font-extrabold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                {currentConfig.tempRange}
              </span>
            </div>

            {/* Standard Storage Guideline Banner */}
            <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-xl flex items-start gap-3 text-xs">
              <div className="p-1.5 bg-blue-100 text-[#061E8A] rounded-lg mt-0.5"><Info size={15} /></div>
              <div>
                <p className="font-extrabold text-[#061E8A] mb-0.5">{currentConfig.label} Protocol</p>
                <p className="text-slate-600 font-medium leading-relaxed">{currentConfig.guideline}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={labelCls}>Storage Temperature (°C) *</label>
                </div>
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
                <div className="flex items-center justify-between mb-2">
                  <label className={labelCls}>Storage Location *</label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextState = !isCustomStorageLocation;
                      setIsCustomStorageLocation(nextState);
                      if (nextState) {
                        setForm(p => ({ ...p, storageLocation: "" }));
                      } else {
                        setForm(p => ({ ...p, storageLocation: currentConfig.defaultLocation }));
                      }
                      setErrors(p => ({ ...p, storageLocation: null }));
                    }}
                    className="text-[11px] font-bold text-[#061E8A] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {isCustomStorageLocation ? "← Choose from Presets" : "+ Custom Location"}
                  </button>
                </div>

                {isCustomStorageLocation ? (
                  <div>
                    <input
                      type="text"
                      value={form.storageLocation}
                      onChange={update("storageLocation")}
                      placeholder="e.g. Ward 4 - Cold Storage Unit 2 / Bay 3"
                      className={`${errors.storageLocation ? inputErrorCls : inputCls} font-semibold`}
                    />
                    <p className="text-[10px] text-slate-400 mt-1 font-medium">Type your hospital's specific room, rack, or refrigerator designation.</p>
                  </div>
                ) : (
                  <div className="relative">
                    <select
                      value={form.storageLocation}
                      onChange={(e) => {
                        if (e.target.value === "__CUSTOM__") {
                          setIsCustomStorageLocation(true);
                          setForm(p => ({ ...p, storageLocation: "" }));
                        } else {
                          update("storageLocation")(e);
                        }
                      }}
                      className={`${errors.storageLocation ? inputErrorCls : inputCls} appearance-none pr-10 h-[42px] cursor-pointer bg-white font-semibold`}
                    >
                      {currentConfig.locations.map((loc) => (
                        <option key={loc} value={loc}>{loc}</option>
                      ))}
                      {form.storageLocation && !currentConfig.locations.includes(form.storageLocation) && (
                        <option value={form.storageLocation}>{form.storageLocation}</option>
                      )}
                      <option value="__CUSTOM__">+ Enter Custom Location...</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                      <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                    </div>
                  </div>
                )}
                {errors.storageLocation && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.storageLocation}</p>}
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
              <label className={labelCls}>Blood Sample ID</label>
              <input
                type="text"
                value={form.unitId}
                readOnly
                className={`${inputCls} bg-slate-100 text-slate-500 font-semibold cursor-not-allowed`}
              />
            </div>

            <div>
              <label className={labelCls}>Collection Date *</label>
              <input
                type="date"
                max={new Date().toISOString().split('T')[0]}
                value={form.collectionDate}
                onChange={update("collectionDate")}
                className={errors.collectionDate ? inputErrorCls : inputCls}
              />
              {errors.collectionDate && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.collectionDate}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={labelCls}>Expiration Date *</label>
                {maxExpirationDate && (
                  <span className="text-[10px] font-bold text-slate-400">
                    Max: {maxExpirationDate} ({currentConfig.shelfLifeDays}d limit)
                  </span>
                )}
              </div>
              <input
                type="date"
                min={form.collectionDate || new Date().toISOString().split('T')[0]}
                max={maxExpirationDate || undefined}
                value={form.expirationDate}
                onChange={update("expirationDate")}
                className={errors.expirationDate ? inputErrorCls : inputCls}
              />
              <p className="text-[10px] text-slate-400 mt-1 font-medium leading-normal">
                Standard shelf life is {currentConfig.shelfLifeDays} days. You may choose an earlier date for short-expiry units.
              </p>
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

      {/* Quick Register New Donor Modal */}
      {showRegisterDonorModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40  p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#061E8A] flex items-center justify-center font-bold">
                  <UserPlus size={18} />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">Register New Donor</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRegisterDonorModal(false)}
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRegisterDonorSubmit} className="p-7 space-y-6">
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block mb-2">Full Name</label>
                  <input
                    type="text"
                    value={newDonorForm.name}
                    onChange={handleNewDonorFormChange("name")}
                    placeholder="e.g. Amara Perera"
                    className={`w-full rounded-xl border ${registerDonorErrors.name ? 'border-red-500 bg-red-50' : 'border-slate-200'} px-4 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#061E8A] transition-all`}
                  />
                  {registerDonorErrors.name && <p className="text-red-500 text-[10px] mt-1 font-bold">{registerDonorErrors.name}</p>}
                </div>

                <div>
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block mb-2">National ID</label>
                  <input
                    type="text"
                    value={newDonorForm.nationalId}
                    onChange={handleNewDonorFormChange("nationalId")}
                    placeholder="e.g. 199012345678"
                    className={`w-full rounded-xl border ${registerDonorErrors.nationalId ? 'border-red-500 bg-red-50' : 'border-slate-200'} px-4 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#061E8A] transition-all`}
                  />
                  {registerDonorErrors.nationalId && <p className="text-red-500 text-[10px] mt-1 font-bold">{registerDonorErrors.nationalId}</p>}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block">Date of Birth</label>
                    <span className="text-[10px] font-bold text-slate-400">Age: 18 - 60 yrs</span>
                  </div>
                  <input
                    type="date"
                    min={getDonorDobBounds().minDob}
                    max={getDonorDobBounds().maxDob}
                    value={newDonorForm.dateOfBirth}
                    onChange={handleNewDonorFormChange("dateOfBirth")}
                    className={`w-full rounded-xl border ${registerDonorErrors.dateOfBirth ? 'border-red-500 bg-red-50' : 'border-slate-200'} px-4 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#061E8A] transition-all`}
                  />
                  {registerDonorErrors.dateOfBirth && <p className="text-red-500 text-[10px] mt-1 font-bold">{registerDonorErrors.dateOfBirth}</p>}
                </div>

                <div>
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block mb-2">Blood Group</label>
                  <select
                    value={newDonorForm.bloodGroup}
                    onChange={handleNewDonorFormChange("bloodGroup")}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#061E8A] transition-all cursor-pointer h-[38px]"
                  >
                    {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block mb-2">Contact</label>
                  <div className="flex gap-3">
                    {/* Country Code Select Dropdown */}
                    <div className="relative w-[180px] flex-shrink-0">
                      <select
                        value={selectedCountryCode}
                        onChange={(e) => handleCountryCodeChange(e.target.value)}
                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12px] font-semibold text-slate-700 outline-none focus:border-[#061E8A] transition-all cursor-pointer h-[38px] bg-white appearance-none pr-8"
                      >
                        {sortedCountries.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code} ({c.name})
                          </option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                          <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                        </svg>
                      </div>
                    </div>

                    {/* Local Phone Number Input */}
                    <div className="relative flex-1">
                      <input
                        value={localPhone}
                        onChange={(e) => handleLocalPhoneChange(e.target.value)}
                        placeholder={getPhonePlaceholder()}
                        className={`w-full rounded-xl border ${registerDonorErrors.phone ? 'border-red-500 bg-red-55' : 'border-slate-200'} px-4 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#061E8A] transition-all h-[38px]`}
                      />
                    </div>
                  </div>
                  {registerDonorErrors.phone && <p className="text-red-500 text-[10px] mt-1.5 font-bold">{registerDonorErrors.phone}</p>}
                </div>

                <div>
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block mb-2">Last Donated Date</label>
                  <input
                    type="date"
                    value={newDonorForm.lastDonated}
                    onChange={handleNewDonorFormChange("lastDonated")}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#061E8A] transition-all"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-5 border-t border-slate-100 mt-6">
                <button
                  type="button"
                  onClick={() => setShowRegisterDonorModal(false)}
                  className="px-6 py-2.5 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRegisteringDonor}
                  className="px-7 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl cursor-pointer transition-all disabled:opacity-60 shadow-md shadow-emerald-600/20 active:scale-95"
                >
                  {isRegisteringDonor ? "Registering..." : "Register Donor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
