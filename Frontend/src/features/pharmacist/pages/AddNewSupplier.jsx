import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Truck, Save, X, User, Mail, Phone, MapPin, Tag, Info } from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";
import customSwal from "../../../utils/customSwal.js";
import { validatePhoneNumber, COUNTRY_PHONE_CONFIG } from "../utils/phoneValidation.js";
import Breadcrumbs from "../components/Breadcrumbs.jsx";

export default function AddNewSupplier() {
  const navigate = useNavigate();
  const { createSupplierRequest, suppliers = [] } = useMedicines();
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [typedCategory, setTypedCategory] = useState("");
  const [isInputFocused, setIsInputFocused] = useState(false);

  const [selectedCountryCode, setSelectedCountryCode] = useState("+94");
  const [localPhone, setLocalPhone] = useState("");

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
    setError("");
    setSelectedCountryCode(code);
    
    const cleanCC = code.replace("+", "");
    const config = COUNTRY_PHONE_CONFIG[cleanCC];
    const maxLength = config ? config.length : (15 - cleanCC.length);
    
    const digitsOnly = localPhone.replace(/\D/g, "");
    if (digitsOnly.length > maxLength) {
      const countryName = config ? config.name : "this country code";
      setError(`For ${countryName} (+${cleanCC}), the phone number cannot exceed ${maxLength} digits.`);
      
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
      setForm(p => ({ ...p, phone: combined }));
      return;
    }

    const combined = localPhone.trim() ? (code + " " + localPhone.trim()) : "";
    setForm(p => ({ ...p, phone: combined }));
  };

  const handleLocalPhoneChange = (val) => {
    setError("");
    const sanitized = val.replace(/[^\d\s\-()]/g, "");
    const digitsOnly = sanitized.replace(/\D/g, "");

    const cleanCC = selectedCountryCode.replace("+", "");
    const config = COUNTRY_PHONE_CONFIG[cleanCC];
    const maxLength = config ? config.length : (15 - cleanCC.length);

    if (digitsOnly.length > maxLength) {
      const countryName = config ? config.name : "this country code";
      setError(`For ${countryName} (+${cleanCC}), the phone number cannot exceed ${maxLength} digits.`);
      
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
      setForm(p => ({ ...p, phone: combined }));
      return;
    }

    setLocalPhone(sanitized);
    const combined = sanitized.trim() ? (selectedCountryCode + " " + sanitized.trim()) : "";
    setForm(p => ({ ...p, phone: combined }));
  };

  const previousCategories = useMemo(() => {
    const cats = new Set();
    suppliers.forEach((s) => {
      if (s.category) {
        s.category
          .split(",")
          .map((c) => c.trim())
          .filter((c) => c.length > 0)
          .forEach((c) => cats.add(c));
      }
    });
    if (cats.size === 0) {
      cats.add("Pharmaceuticals");
      cats.add("Antibiotics");
      cats.add("Vaccines");
      cats.add("Tablets");
      cats.add("Injections");
    }
    return Array.from(cats);
  }, [suppliers]);

  const [form, setForm] = useState({
    name: "",
    contactPerson: "",
    email: "",
    phone: "",
    address: "",
    category: "",
    status: "Active",
    notes: ""
  });

  const selectedCategories = useMemo(() => {
    return form.category
      ? form.category.split(",").map(c => c.trim()).filter(Boolean)
      : [];
  }, [form.category]);

  const setCategoriesList = (newCats) => {
    setForm(p => ({ ...p, category: newCats.join(", ") }));
  };

  const update = (key) => (e) => {
    setError("");
    setForm((p) => ({ ...p, [key]: e.target.value }));
  };

  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-700 h-[42px]";
  const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Supplier / Company name is required.");
      return;
    }

    if (!form.contactPerson.trim()) {
      setError("Contact person name is required.");
      return;
    }

    const email = form.email.trim();
    if (!email) {
      setError("Email address is required.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!localPhone.trim() || !form.phone.trim()) {
      setError("Phone number is required.");
      return;
    }

    const phoneResult = validatePhoneNumber(form.phone);
    if (!phoneResult.valid) {
      setError(phoneResult.message);
      return;
    }

    // Auto-commit any trailing text in the category input
    let finalCategory = form.category;
    const pendingCat = typedCategory.trim();
    if (pendingCat) {
      const currentCats = form.category
        ? form.category.split(",").map(c => c.trim()).filter(Boolean)
        : [];
      if (!currentCats.includes(pendingCat)) {
        currentCats.push(pendingCat);
      }
      finalCategory = currentCats.join(", ");
      form.category = finalCategory;
    }

    if (!finalCategory.trim()) {
      setError("Categories Supplied is required.");
      return;
    }

    try {
      setIsSaving(true);

      const payload = {
        name: form.name.trim(),
        contactPerson: form.contactPerson.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        category: form.category.trim(),
        status: "PENDING",
        notes: form.notes.trim()
      };

      await createSupplierRequest(payload);
      setIsSaving(false);

      await customSwal.success("New supplier submitted to administrator for review and approval!");
      navigate("/inventory");
    } catch (err) {
      const apiMessage = err?.response?.data?.message || err?.response?.data?.error;
      setError(apiMessage || "Failed to submit supplier request. Please check inputs.");
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8">
      <div className="max-w-7xl mx-auto mb-4">
        <Breadcrumbs
          items={[
            { label: "Inventory", to: "/inventory" },
            { label: "Suppliers", to: "/inventory" },
            { label: "Add New Supplier" },
          ]}
        />
      </div>
      <form onSubmit={onSubmit} className="max-w-7xl mx-auto grid grid-cols-12 gap-8">
        {error && (
          <div className="col-span-12 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 font-sans">
            {error}
          </div>
        )}

        {/* MAIN FORM AREA (Left 8 Columns) */}
        <div className="col-span-8 space-y-6">

          {/* Section 1: Basic Supplier Info */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Truck size={20} /></div>
              <h2 className="text-lg font-extrabold text-[#061E8A]">Supplier Registration</h2>
            </div>

            <div className="space-y-6">
              {/* 1st: Company / Supplier Name */}
              <div>
                <label className={labelCls}>Company / Supplier Name <span className="text-red-500">*</span></label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    placeholder="e.g. Apex Pharmaceuticals Ltd"
                    className={`${inputCls} pl-10`}
                    value={form.name}
                    onChange={update("name")}
                    required
                  />
                </div>
              </div>

              {/* 2nd: Full Office/Warehouse Address */}
              <div>
                <label className={labelCls}>Full Office/Warehouse Address</label>
                <div className="relative">
                  <MapPin size={16} className="absolute left-3 top-4 text-slate-400" />
                  <textarea
                    rows={3}
                    placeholder="e.g. 104, Galle Road, Colombo 03, Sri Lanka"
                    className={`${inputCls} pl-10 pt-3 resize-none h-auto`}
                    value={form.address}
                    onChange={update("address")}
                  />
                </div>
              </div>

              {/* 3rd: Categories Supplied */}
              <div>
                <label className={labelCls}>Categories Supplied <span className="text-red-500">*</span></label>
                <div className="relative">
                  <div
                    className={`flex flex-wrap gap-1.5 items-center w-full rounded-lg border bg-slate-50 px-3 py-1.5 text-sm outline-none transition-all min-h-[42px] ${
                      isInputFocused ? "border-[#061E8A] bg-white ring-2 ring-[#061E8A]/10" : "border-slate-200"
                    }`}
                  >
                    <Tag size={16} className="text-slate-400 shrink-0" />
                    
                    {/* Selected category chips */}
                    {selectedCategories.map((cat, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#061E8A] border border-blue-100 text-xs font-bold"
                      >
                        <span>{cat}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = selectedCategories.filter((_, i) => i !== idx);
                            setCategoriesList(updated);
                          }}
                          className="text-[#061E8A] hover:text-[#04155f] cursor-pointer outline-none"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}

                    {/* Text input to type new tags */}
                    <input
                      type="text"
                      placeholder={selectedCategories.length === 0 ? "Type category & press Enter or comma..." : "Add category..."}
                      className="bg-transparent border-none outline-none flex-1 min-w-[120px] font-semibold text-slate-700 text-sm h-7"
                      value={typedCategory}
                      onChange={(e) => {
                        setTypedCategory(e.target.value);
                        setShowCategoryDropdown(true);
                      }}
                      onFocus={() => {
                        setIsInputFocused(true);
                        setShowCategoryDropdown(true);
                      }}
                      onBlur={() => {
                        setIsInputFocused(false);
                        setTimeout(() => setShowCategoryDropdown(false), 200);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();
                          const val = typedCategory.trim();
                          if (val && !selectedCategories.includes(val)) {
                            const updated = [...selectedCategories, val];
                            setCategoriesList(updated);
                          }
                          setTypedCategory("");
                        } else if (e.key === "Backspace" && !typedCategory && selectedCategories.length > 0) {
                          const updated = selectedCategories.slice(0, -1);
                          setCategoriesList(updated);
                        }
                      }}
                    />
                  </div>

                  {/* Dropdown list of categories not currently selected */}
                  {showCategoryDropdown && previousCategories.filter(cat => !selectedCategories.includes(cat)).length > 0 && (
                    <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg z-50 py-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                      {previousCategories
                        .filter(cat => !selectedCategories.includes(cat))
                        .map((cat, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              const updated = [...selectedCategories, cat];
                              setCategoriesList(updated);
                              setTypedCategory("");
                              setError("");
                            }}
                            className="w-full text-left px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            {cat}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
                <span className="text-[10px] text-gray-400 mt-1 block select-none font-semibold">
                  Type custom categories and press Enter, or select from the dropdown options.
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: Contact Info */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-orange-50 text-orange-600 rounded-lg"><Mail size={20} /></div>
              <h2 className="text-lg font-extrabold text-[#061E8A]">Contact Person Details</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className={labelCls}>Contact Person <span className="text-red-500">*</span></label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    placeholder="e.g. John Silva"
                    className={`${inputCls} pl-10`}
                    value={form.contactPerson}
                    onChange={update("contactPerson")}
                    required
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Email Address <span className="text-red-500">*</span></label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    placeholder="e.g. supply@apexpharma.lk"
                    className={`${inputCls} pl-10`}
                    value={form.email}
                    onChange={update("email")}
                    required
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className={labelCls}>Phone Number <span className="text-red-500">*</span></label>
                <div className="flex gap-3">
                  {/* Country Code Select Dropdown */}
                  <div className="relative w-[180px] flex-shrink-0">
                    <select
                      value={selectedCountryCode}
                      onChange={(e) => handleCountryCodeChange(e.target.value)}
                      className={`${inputCls} h-[42px] appearance-none pr-8 cursor-pointer font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 focus:border-[#061E8A] focus:bg-white outline-none w-full`}
                    >
                      {sortedCountries.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} ({c.name})
                        </option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400">
                      <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                        <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                      </svg>
                    </div>
                  </div>

                  {/* Local Phone Number Input */}
                  <div className="relative flex-1">
                    <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="tel"
                      placeholder={getPhonePlaceholder()}
                      className={`${inputCls} pl-10 h-[42px] font-semibold text-slate-700`}
                      value={localPhone}
                      onChange={(e) => handleLocalPhoneChange(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SIDEBAR (Right 4 Columns) */}
        <div className="col-span-4 space-y-6">

          {/* Status & Options */}
          <div className="bg-slate-100/50 p-6 rounded-2xl border border-slate-200">
            <h3 className="font-bold text-slate-800 mb-4 uppercase text-[10px] tracking-wider text-slate-400">Supplier Status</h3>
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Internal Procurement Notes</label>
                <textarea
                  rows={4}
                  placeholder="Add any specific delivery policies, credit period or notes..."
                  className={`${inputCls} resize-none h-auto`}
                  value={form.notes}
                  onChange={update("notes")}
                />
              </div>
            </div>
          </div>

          {/* Safety Alert */}
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex gap-3">
            <Info size={20} className="text-[#061E8A] shrink-0 mt-1" />
            <p className="text-[11px] leading-relaxed text-blue-900 font-medium">
              <span className="font-bold">Procurement Protocol:</span> Registering a supplier registers them as an eligible vendor for purchase orders and new batch shipments across all inventory portals.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full bg-[#061E8A] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#04155f] transition-all shadow-lg shadow-blue-900/10 disabled:opacity-60 cursor-pointer"
            >
              <Save size={18} /> {isSaving ? "Submitting..." : "Submit for Approval"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/inventory")}
              className="w-full bg-white text-slate-500 py-3 rounded-xl font-bold flex items-center justify-center gap-2 border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
            >
              <X size={18} /> Discard
            </button>
          </div>

        </div>
      </form>
    </div>
  );
}
