import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { useMedicines } from "../../pharmacist/context/MedicineContext";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import customSwal from "../../../utils/customSwal.js";
import { validatePhoneNumber, COUNTRY_PHONE_CONFIG } from "../../pharmacist/utils/phoneValidation.js";
import { markReadByKeyword } from "../services/adminNotificationService";
import AdminConfirmModal from "../components/AdminConfirmModal";
import Breadcrumbs from "../components/Breadcrumbs";
import {
  Search,
  Filter,
  Download,
  Plus,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Settings,
  ShieldCheck,
  Activity,
  Truck,
  Cpu,
  Mail,
  Phone,
  MapPin,
  CheckCircle,
  HelpCircle,
  User,
  FileText,
  Tag,
  X,
  Eye
} from "lucide-react";

// DEFAULT_MOCK_SUPPLIERS is kept empty to delete all mock supplier data
const DEFAULT_MOCK_SUPPLIERS = [];

export default function SupplierManagement() {
  const {
    suppliers,
    fetchSuppliers,
    createSupplier,
    updateSupplier,
    deleteSupplier,
    supplierRequests = [],
    fetchSupplierRequests,
    approveSupplierRequest,
    rejectSupplierRequest
  } = useMedicines();

  const [searchQuery, setSearchQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [approveRequestTarget, setApproveRequestTarget] = useState(null);
  const [rejectRequestTarget, setRejectRequestTarget] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [viewingSupplier, setViewingSupplier] = useState(null);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [typedCategory, setTypedCategory] = useState("");
  const [isInputFocused, setIsInputFocused] = useState(false);

  const parsePhoneField = (phoneStr) => {
    if (!phoneStr) return { countryCode: "+94", local: "" };
    const cleanStr = phoneStr.trim();
    const sortedCodes = Object.keys(COUNTRY_PHONE_CONFIG)
      .map(c => `+${c}`)
      .sort((a, b) => b.length - a.length);

    for (const cc of sortedCodes) {
      if (cleanStr.startsWith(cc)) {
        let localPart = cleanStr.substring(cc.length).trim();
        return { countryCode: cc, local: localPart };
      }
    }
    if (cleanStr.startsWith("+")) {
      const parts = cleanStr.split(" ");
      if (parts.length > 1) {
        return { countryCode: parts[0], local: parts.slice(1).join(" ") };
      }
    }
    return { countryCode: "+94", local: cleanStr };
  };

  const [error, setError] = useState("");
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

  // Form state
  const [form, setForm] = useState({
    name: "",
    contactPerson: "",
    email: "",
    phone: "",
    address: "",
    category: "",
    status: "ACTIVE",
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

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  // Load suppliers on mount and poll in background
  useEffect(() => {
    fetchSuppliers?.();
    fetchSupplierRequests?.();

    const interval = setInterval(() => {
      fetchSuppliers?.();
      fetchSupplierRequests?.();
    }, 4000);

    const handleSync = () => {
      fetchSuppliers?.();
      fetchSupplierRequests?.();
    };

    window.addEventListener("focus", handleSync);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchSuppliers?.();
        fetchSupplierRequests?.();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleSync);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchSuppliers, fetchSupplierRequests]);

  // Get list of unique categories for the filter dropdown
  const categoriesList = useMemo(() => {
    const cats = new Set();
    const listToProcess = suppliers.length > 0 ? suppliers : DEFAULT_MOCK_SUPPLIERS;
    listToProcess.forEach(s => {
      if (s.category) {
        s.category.split(",").forEach(c => cats.add(c.trim()));
      }
    });
    return ["All Categories", ...Array.from(cats)];
  }, [suppliers]);

  const uniqueCategories = useMemo(() => {
    const cats = new Set();
    const listToProcess = suppliers.length > 0 ? suppliers : DEFAULT_MOCK_SUPPLIERS;
    listToProcess.forEach((s) => {
      if (s.category) {
        s.category
          .split(",")
          .map((c) => c.trim())
          .filter((c) => c.length > 0)
          .forEach((c) => cats.add(c));
      }
    });
    return Array.from(cats);
  }, [suppliers]);

  // Handle open modal for adding supplier
  const handleOpenAddModal = () => {
    setError("");
    setSelectedCountryCode("+94");
    setLocalPhone("");
    setEditingSupplier(null);
    setForm({
      name: "",
      contactPerson: "",
      email: "",
      phone: "",
      address: "",
      category: "",
      status: "ACTIVE",
      notes: ""
    });
    setTypedCategory("");
    setIsModalOpen(true);
  };

  // Handle open modal for editing supplier
  const handleOpenEditModal = (supplier) => {
    setError("");
    const parsed = parsePhoneField(supplier.phone);
    setSelectedCountryCode(parsed.countryCode);
    setLocalPhone(parsed.local);
    setEditingSupplier(supplier);
    setForm({
      name: supplier.name || "",
      contactPerson: supplier.contactPerson || "",
      email: supplier.email || "",
      phone: supplier.phone || "",
      address: supplier.address || "",
      category: supplier.category || "",
      status: supplier.status || "ACTIVE",
      notes: supplier.notes || ""
    });
    setTypedCategory("");
    setIsModalOpen(true);
  };

  // Form submit handler (Add / Edit)
  const handleSubmit = async (e) => {
    e.preventDefault();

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

    if (!form.name || !form.email || !finalCategory) {
      customSwal.error("Please fill in Name, Email, and Categories Supplied.");
      return;
    }

    if (form.phone && form.phone.trim()) {
      const valRes = validatePhoneNumber(form.phone);
      if (!valRes.valid) {
        setError(valRes.message);
        customSwal.error(valRes.message);
        return;
      }
    }

    try {
      if (editingSupplier) {
        await updateSupplier(editingSupplier.id, form);
        customSwal.success(`Successfully updated supplier "${form.name}".`);
      } else {
        await createSupplier(form);
        customSwal.success(`Successfully added supplier "${form.name}".`);
      }
      setIsModalOpen(false);
      fetchSuppliers();
    } catch (err) {
      console.error("Failed to save supplier:", err);
      customSwal.error("An error occurred while trying to save the supplier details.");
    }
  };

  // Delete handler
  const handleDelete = (supplier) => {
    setDeleteTarget(supplier);
  };

  const confirmDeleteAction = async (reason) => {
    if (!deleteTarget) return;
    const supplier = deleteTarget;
    setDeleteTarget(null);

    try {
      if (supplier.id) {
        await deleteSupplier(supplier.id);
        customSwal.success(`Supplier "${supplier.name}" removed successfully.`);
        fetchSuppliers();
      }
    } catch (err) {
      console.error("Failed to delete supplier:", err);
      customSwal.error("Failed to remove the supplier from the server.");
    }
  };

  // Generate circular initials badge helper
  const getInitials = (name) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  // Initials badge color palette generator
  const getInitialsBadgeColor = (name) => {
    const colors = [
      "bg-blue-100 text-[#061E8A]",
      "bg-purple-100 text-purple-700",
      "bg-emerald-100 text-emerald-700",
      "bg-amber-100 text-amber-700",
      "bg-indigo-100 text-indigo-700",
      "bg-pink-100 text-pink-700"
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  };

  // Get active supplier list to work with
  const activeSuppliersList = useMemo(() => {
    return suppliers.length > 0 ? suppliers : DEFAULT_MOCK_SUPPLIERS;
  }, [suppliers]);

  // Filtered suppliers
  const filteredSuppliers = useMemo(() => {
    return activeSuppliersList.filter((s) => {
      const matchesSearch =
        s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.contactPerson?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.phone?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        selectedCategory === "All Categories" ||
        s.category?.toLowerCase().includes(selectedCategory.toLowerCase());

      return matchesSearch && matchesCategory;
    });
  }, [activeSuppliersList, searchQuery, selectedCategory]);

  // Pagination math
  const totalItems = filteredSuppliers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const paginatedSuppliers = useMemo(() => {
    const startIdx = (currentPage - 1) * itemsPerPage;
    return filteredSuppliers.slice(startIdx, startIdx + itemsPerPage);
  }, [filteredSuppliers, currentPage, itemsPerPage]);

  useEffect(() => {
    // Reset to page 1 if search/filter changes the dataset size significantly
    setCurrentPage(1);
  }, [searchQuery, selectedCategory]);

  // Metrics Calculations
  const metrics = useMemo(() => {
    const total = activeSuppliersList.length;
    const active = activeSuppliersList.filter((s) => (s.status || "").toUpperCase() === "ACTIVE").length;
    const pending = activeSuppliersList.filter((s) => {
      const st = (s.status || "").toUpperCase();
      return st === "PENDING" || st === "VERIFYING";
    }).length + (supplierRequests?.length || 0);
    return {
      total,
      active,
      pending
    };
  }, [activeSuppliersList, supplierRequests]);

  // Export PDF helper
  const handleExportPDF = () => {
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const now = new Date();

      // Top Decorative Accent Bar (#061E8A)
      doc.setFillColor(6, 30, 138);
      doc.rect(36, 20, pageWidth - 72, 4, "F");

      // Hospital & Report Title
      doc.setFontSize(18);
      doc.setTextColor(6, 30, 138);
      doc.setFont("helvetica", "bold");
      doc.text("Healing Nest Care", 36, 45);

      doc.setFontSize(12);
      doc.setTextColor(30, 41, 59);
      doc.setFont("helvetica", "bold");
      doc.text("SUPPLIER & VENDOR MANAGEMENT REGISTRY REPORT", 36, 64);

      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.setFont("helvetica", "normal");
      doc.text(`Generated on: ${now.toLocaleString("en-GB")}   |   Category: ${selectedCategory || "All Categories"}   |   Search: ${searchQuery ? `"${searchQuery}"` : "All"}   |   Total Listed: ${filteredSuppliers.length}`, 36, 80);

      // Summary Info Card
      doc.setFillColor(243, 246, 250);
      doc.roundedRect(36, 92, pageWidth - 72, 44, 4, 4, "F");

      doc.setFontSize(8.5);
      doc.setTextColor(6, 30, 138);
      doc.setFont("helvetica", "bold");
      doc.text("Total Suppliers:", 52, 110);
      doc.text("Active Suppliers:", 240, 110);
      doc.text("Pending Requests:", 430, 110);
      doc.text("Categories Represented:", 620, 110);

      const uniqueCats = [...new Set(filteredSuppliers.map(s => s.category).filter(Boolean))].length;

      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.setFont("helvetica", "bold");
      doc.text(`${metrics.total}`, 52, 126);
      doc.text(`${metrics.active}`, 240, 126);
      doc.text(`${metrics.pending}`, 430, 126);
      doc.text(`${uniqueCats} Categories`, 620, 126);

      const tableHeaders = [
        ["Supplier ID", "Supplier Name", "Contact Person", "Email", "Phone", "Categories", "Status", "Address"]
      ];

      const tableRows = filteredSuppliers.map((s, idx) => [
        s.id ? `SUP-${s.id}` : `SUP-MOCK${idx}`,
        s.name || "-",
        s.contactPerson || "-",
        s.email || "-",
        s.phone || "-",
        s.category || "-",
        s.status || "Active",
        s.address || "-"
      ]);

      autoTable(doc, {
        head: tableHeaders,
        body: tableRows,
        startY: 148,
        styles: { fontSize: 8, cellPadding: 5, textColor: [30, 41, 59] },
        headStyles: { fillColor: [6, 30, 138], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8.5 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        theme: "striped",
        margin: { left: 36, right: 36, bottom: 40 },
        columnStyles: {
          0: { cellWidth: 70 },
          1: { cellWidth: 120 },
          2: { cellWidth: 95 },
          3: { cellWidth: 120 },
          4: { cellWidth: 85 },
          5: { cellWidth: 85 },
          6: { cellWidth: 65 },
          7: { cellWidth: "auto" }
        },
        didDrawPage: (data) => {
          const pageCount = doc.internal.getNumberOfPages();
          doc.setFontSize(8);
          doc.setTextColor(148, 163, 184);
          doc.text(
            `Page ${data.pageNumber} of ${pageCount}`,
            pageWidth - 36,
            pageHeight - 20,
            { align: "right" }
          );
          doc.text(
            "Healing Nest Care — Official Healthcare Supplier & Vendor Management Report",
            36,
            pageHeight - 20
          );
        }
      });

      doc.save(`Suppliers_Management_Report_${now.toISOString().split("T")[0]}.pdf`);
      customSwal.success("PDF Downloaded", "Successfully downloaded the Supplier Management PDF report.");
    } catch (err) {
      console.error("Failed to generate PDF:", err);
      customSwal.error("Export Failed", "Could not generate PDF report.");
    }
  };

  if (isModalOpen) {
    const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-700 h-[42px]";
    const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";

    return (
      <div className="space-y-6 animate-in fade-in duration-300 p-6 font-sans">
        {/* Breadcrumb & Header Title Section */}
        <div>
          <Breadcrumbs
            items={[
              {
                label: "Inventory",
                to: "/admin/inventory-control",
                onClick: () => {
                  setIsModalOpen(false);
                  setEditingSupplier(null);
                }
              },
              {
                label: "Supplier Management",
                to: "/admin/inventory-control/suppliers",
                onClick: () => {
                  setIsModalOpen(false);
                  setEditingSupplier(null);
                }
              },
              { label: editingSupplier ? "Edit Supplier Details" : "Register New Supplier" }
            ]}
          />
          <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight mt-1">
            {editingSupplier ? "Edit Supplier Details" : "Register New Supplier"}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-12 gap-8 mt-6">
          {/* MAIN FORM AREA (Left 8 Columns) */}
          <div className="col-span-12 lg:col-span-8 space-y-6">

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
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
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
                      onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    />
                  </div>
                </div>

                {/* 3rd: Categories Supplied */}
                <div>
                  <label className={labelCls}>Categories Supplied <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <div
                      className={`flex flex-wrap gap-1.5 items-center w-full rounded-lg border bg-slate-50 px-3 py-1.5 text-sm outline-none transition-all min-h-[42px] ${isInputFocused ? "border-[#061E8A] bg-white ring-2 ring-[#061E8A]/10" : "border-slate-200"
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
                    {showCategoryDropdown && uniqueCategories.filter(cat => !selectedCategories.includes(cat)).length > 0 && (
                      <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg z-50 py-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                        {uniqueCategories
                          .filter(cat => !selectedCategories.includes(cat))
                          .map((cat, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                const updated = [...selectedCategories, cat];
                                setCategoriesList(updated);
                                setTypedCategory("");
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
                  <label className={labelCls}>Contact Person</label>
                  <div className="relative">
                    <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      placeholder="e.g. John Silva"
                      className={`${inputCls} pl-10`}
                      value={form.contactPerson}
                      onChange={(e) => setForm((p) => ({ ...p, contactPerson: e.target.value }))}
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
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                      required
                    />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className={labelCls}>Phone Number</label>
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
                          <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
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
                      />
                    </div>
                  </div>
                  {error && (
                    <p className="text-red-500 text-[11px] font-bold mt-2 select-none animate-bounce">
                      {error}
                    </p>
                  )}
                </div>
              </div>

            </div>
          </div>

          {/* SIDEBAR (Right 4 Columns) */}
          <div className="col-span-12 lg:col-span-4 space-y-6">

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
                    onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            {/* Safety Alert */}
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex gap-3">
              <HelpCircle size={20} className="text-[#061E8A] shrink-0 mt-1" />
              <p className="text-[11px] leading-relaxed text-blue-900 font-semibold">
                <span className="font-bold">Procurement Protocol:</span> Registering a supplier registers them as an eligible vendor for purchase orders and new batch shipments across all inventory portals.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <button
                type="submit"
                className="w-full bg-[#061E8A] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#04155f] transition-all shadow-lg shadow-blue-900/10 cursor-pointer"
              >
                <CheckCircle size={18} /> {editingSupplier ? "Update Supplier" : "Save Supplier Details"}
              </button>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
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

  const handleApproveRequest = (req) => {
    setApproveRequestTarget(req);
  };

  const executeApproveRequest = async () => {
    if (!approveRequestTarget) return;
    const req = approveRequestTarget;
    setApproveRequestTarget(null);

    try {
      await approveSupplierRequest(req.id);
      if (req?.name) {
        markReadByKeyword(req.name);
        markReadByKeyword("Supplier");
      }

      // Dispatch notification to Pharmacy portal
      try {
        const savedApproved = localStorage.getItem("hms_approved_notifications");
        const approvedList = savedApproved ? JSON.parse(savedApproved) : [];
        const newNotif = {
          id: `supplier-approved-${req.id || Date.now()}`,
          type: "approved-supplier",
          department: "Pharmacy",
          severity: "success",
          title: "Supplier Request Approved by Admin",
          message: `Admin approved new supplier "${req.name}". Supplier is now active in the directory.`,
          route: "/inventory",
          firstSeenAt: Date.now()
        };
        localStorage.setItem("hms_approved_notifications", JSON.stringify([newNotif, ...approvedList]));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("hms_notification_added"));
        window.dispatchEvent(new Event("pharmacist-notifications-sync"));
      } catch (err) {
        console.error("Failed to dispatch supplier approval notification:", err);
      }

      customSwal.success(`Supplier "${req.name}" is now active in the directory.`);
      fetchSuppliers();
      fetchSupplierRequests?.();
    } catch (e) {
      console.error("Failed to approve supplier:", e);
      customSwal.error("Failed to approve supplier request.");
    }
  };

  const handleRejectRequest = (req) => {
    setRejectRequestTarget(req);
  };

  const executeRejectRequest = async (reason) => {
    if (!rejectRequestTarget) return;
    const req = rejectRequestTarget;
    setRejectRequestTarget(null);

    try {
      await rejectSupplierRequest(req.id);
      if (req?.name) {
        markReadByKeyword(req.name);
        markReadByKeyword("Supplier");
      }

      // Dispatch notification to Pharmacy portal
      try {
        const savedApproved = localStorage.getItem("hms_approved_notifications");
        const approvedList = savedApproved ? JSON.parse(savedApproved) : [];
        const reasonText = reason ? ` Reason: ${reason}` : "";
        const newNotif = {
          id: `supplier-rejected-${req.id || Date.now()}`,
          type: "rejected-supplier",
          department: "Pharmacy",
          severity: "error",
          title: "Supplier Request Rejected by Admin",
          message: `Admin rejected supplier request for "${req.name}".${reasonText}`,
          route: "/inventory",
          firstSeenAt: Date.now()
        };
        localStorage.setItem("hms_approved_notifications", JSON.stringify([newNotif, ...approvedList]));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("hms_notification_added"));
        window.dispatchEvent(new Event("pharmacist-notifications-sync"));
      } catch (err) {
        console.error("Failed to dispatch supplier rejection notification:", err);
      }

      customSwal.success(`Supplier request for "${req.name}" rejected.`);
      fetchSupplierRequests?.();
    } catch (e) {
      console.error("Failed to reject supplier request:", e);
      customSwal.error("Failed to reject supplier request.");
    }
  };

  return (
    <>
      <div className="space-y-6 animate-in fade-in duration-300 p-6 font-sans">
        {/* Breadcrumb & Header Title Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Breadcrumbs
              items={[
                { label: "Inventory", to: "/admin/inventory-control" },
                { label: "Supplier Management" }
              ]}
            />
            <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight">
              Supplier Management
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleExportPDF}
              className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 hover:border-[#061E8A] rounded-xl text-xs font-bold text-gray-700 hover:text-[#061E8A] bg-white hover:bg-slate-50 transition-all cursor-pointer shadow-xs"
              title="Export Suppliers PDF Report"
            >
              <Download size={14} className="text-[#061E8A]" />
              <span>Export PDF Report</span>
            </button>
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <Plus size={14} />
              <span>Add New Supplier</span>
            </button>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <SupplierStatCard
            label="Total Suppliers"
            value={metrics.total}
            trend="+1.2% this month"
            trendColor="text-emerald-500"
            isBlueBorder
          />
          <SupplierStatCard
            label="Active Contracts"
            value={metrics.active}
            trend={`${metrics.active} suppliers active`}
            isBlueBorder
            trendColor="text-emerald-500"
          />
          <SupplierStatCard
            label="Pending Verifications"
            value={metrics.pending.toString().padStart(2, "0")}
            trend="Requires action"
            trendColor={metrics.pending > 0 ? "text-orange-500 font-bold animate-pulse" : ""}
            isOrangeBorder={metrics.pending > 0}
          />
        </div>

        {/* Supplier Management Container */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mt-6">
          {/* Toolbar Header */}
          <div className="flex flex-col md:flex-row items-center justify-between px-6 py-4 gap-4 border-b border-slate-100">
            <h2 className="text-xs font-black text-[#061E8A] uppercase tracking-wider select-none">
              Supplier Management
            </h2>

            {/* Controls: Search, Category Filter */}
            <div className="flex items-center gap-3 w-full md:w-auto justify-end">
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                <input
                  type="text"
                  placeholder="Search supplier, contact, email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#F3F6FA] border border-transparent rounded-xl py-1.5 pl-9 pr-4 text-xs focus:bg-white focus:border-gray-200 focus:ring-2 focus:ring-[#061E8A]/5 transition-all outline-none text-gray-700 font-medium"
                />
              </div>

              <div className="relative">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="appearance-none flex items-center gap-1.5 pl-3 pr-8 py-1.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-750 bg-white hover:bg-slate-50 transition-all cursor-pointer h-[32px] outline-none"
                >
                  {categoriesList.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <div className="absolute pointer-events-none right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <Filter size={11} />
                </div>
              </div>
            </div>
          </div>

          {/* Supplier Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider select-none">
                  <th className="py-3 px-6">Supplier </th>
                  <th className="py-3 px-6">Contact Details</th>
                  <th className="py-3 px-6">Categories Supplied</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
                {paginatedSuppliers.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-12 text-center text-gray-400 font-medium bg-white">
                      No suppliers found matching the selected filters.
                    </td>
                  </tr>
                ) : (
                  paginatedSuppliers.map((supplier, idx) => (
                    <tr key={supplier.id || idx} className="hover:bg-slate-50/50 transition-colors bg-white">
                      {/* Supplier Name with Avatar Initial Badge */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shadow-sm shrink-0 ${getInitialsBadgeColor(
                              supplier.name
                            )}`}
                          >
                            {getInitials(supplier.name)}
                          </div>
                          <div>
                            <p className="font-bold text-[#061E8A] leading-tight hover:underline cursor-pointer">
                              {supplier.name}
                            </p>
                            <p className="text-[10px] text-gray-400 mt-1 font-semibold">
                              {supplier.id ? `ID: SUP-${supplier.id.toString().padStart(4, "0")}` : "ID: MOCK"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Contact details */}
                      <td className="py-4 px-6 font-semibold text-gray-650">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-gray-500 font-medium text-[11px]">
                            <Mail size={12} className="text-gray-450 shrink-0" />
                            <span>{supplier.email}</span>
                          </div>
                          {supplier.phone && (
                            <div className="flex items-center gap-1.5 text-gray-400 font-medium text-[10px]">
                              <Phone size={11} className="text-gray-450 shrink-0" />
                              <span>{supplier.phone}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Categories tag list */}
                      <td className="py-4 px-6">
                        <div className="flex flex-wrap gap-1.5 max-w-[280px]">
                          {(supplier.category || "")
                            .split(",")
                            .map((cat) => cat.trim())
                            .filter((cat) => cat.length > 0)
                            .map((cat, i) => (
                              <span
                                key={i}
                                className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-slate-100 text-[#061E8A]"
                              >
                                {cat}
                              </span>
                            ))}
                        </div>
                      </td>

                      {/* Status badge pill */}
                      <td className="py-4 px-6">
                        <span
                          className={`text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wide ${(supplier.status || "").toUpperCase() === "ACTIVE"
                            ? "bg-[#0D7A5F] text-white"
                            : (supplier.status || "").toUpperCase() === "PENDING"
                              ? "bg-orange-50 text-orange-500 border border-orange-100"
                              : "bg-[#FFEBEE] text-[#D84B4B] border border-red-100"
                            }`}
                        >
                          {supplier.status}
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td className="py-4 px-6">
                        <div className="flex items-center justify-center gap-3">
                          <button
                            onClick={() => setViewingSupplier(supplier)}
                            className="p-1.5 text-gray-400 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-all cursor-pointer"
                            title="View Details"
                          >
                            <Eye size={13} />
                          </button>
                          <button
                            onClick={() => handleOpenEditModal(supplier)}
                            className="p-1.5 text-gray-400 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-all cursor-pointer"
                            title="Edit Supplier"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleDelete(supplier)}
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                            title="Delete Supplier"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Table Pagination */}
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-gray-100 bg-white gap-3">
            <div className="flex items-center gap-3">
              <p className="text-[11px] text-gray-400 font-bold select-none">
                Showing {Math.min(totalItems, (currentPage - 1) * itemsPerPage + 1)}-
                {Math.min(totalItems, currentPage * itemsPerPage)} of {totalItems} suppliers
              </p>
              <div className="flex items-center gap-1.5 pl-2 border-l border-gray-200 text-xs">
                <span className="text-gray-400 font-bold text-[11px]">Rows:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="border border-gray-200 rounded-lg px-2 py-0.5 font-bold text-gray-700 bg-white cursor-pointer focus:outline-none focus:border-[#061E8A]"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className={`p-1.5 rounded-lg border border-gray-200 transition-all ${currentPage === 1 ? "text-gray-250 cursor-not-allowed" : "text-gray-500 hover:bg-slate-50 cursor-pointer"
                  }`}
              >
                <ChevronLeft size={13} />
              </button>
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentPage(idx + 1)}
                  className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-bold transition-all cursor-pointer ${currentPage === idx + 1
                    ? "bg-[#061E8A] text-white shadow-sm shadow-[#061E8A]/20"
                    : "border border-gray-200 text-gray-600 hover:bg-slate-50"
                    }`}
                >
                  {idx + 1}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className={`p-1.5 rounded-lg border border-gray-200 transition-all ${currentPage === totalPages ? "text-gray-250 cursor-not-allowed" : "text-gray-500 hover:bg-slate-50 cursor-pointer"
                  }`}
              >
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom widget grid */}
        <div className="grid grid-cols-1 gap-6 mt-6">
          {/* Pending Supplier Requests */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-[#061E8A] select-none">
                  <Truck size={16} className="text-[#061E8A]" />
                  <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-800">
                    Pending Supplier Requests
                  </h3>
                </div>
                {supplierRequests.length > 0 && (
                  <span className="bg-orange-100 text-orange-700 text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse">
                    {supplierRequests.length} PENDING
                  </span>
                )}
              </div>

              <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
                {supplierRequests.length === 0 ? (
                  <div className="py-12 text-center text-gray-400 font-medium flex flex-col items-center justify-center gap-2">
                    <CheckCircle size={24} className="text-emerald-500" />
                    <p className="text-xs">No pending supplier requests</p>
                  </div>
                ) : (
                  supplierRequests.map((req) => (
                    <div key={req.id} className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-slate-200 transition-all">
                      <div className="flex justify-between items-start gap-4">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-xs text-[#061E8A]">
                            {req.name}
                          </h4>
                          <p className="text-[10px] text-gray-400 font-semibold mt-0.5">
                            Category: {req.category}
                          </p>
                          <div className="flex flex-col gap-0.5 mt-2 text-[10px] text-gray-500">
                            <span className="font-medium">Contact: {req.contactPerson || "—"}</span>
                            <span>Email: {req.email}</span>
                            {req.phone && <span>Phone: {req.phone}</span>}
                            {req.address && <span>Address: {req.address}</span>}
                          </div>

                          {/* Internal Procurement Notes */}
                          {req.notes ? (
                            <div className="mt-2.5 bg-amber-50/80 border border-amber-200/70 rounded-lg p-2.5 text-[11px]">
                              <span className="font-extrabold text-[9px] uppercase tracking-wider text-amber-800 block mb-0.5">
                                Internal Procurement Notes
                              </span>
                              <p className="text-slate-800 font-medium whitespace-pre-wrap leading-relaxed">
                                {req.notes}
                              </p>
                            </div>
                          ) : (
                            <p className="mt-2 text-[10px] text-slate-400 italic">
                              No internal procurement notes provided.
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col gap-1.5 shrink-0">
                          <button
                            onClick={() => handleApproveRequest(req)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold shadow-sm transition-all cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleRejectRequest(req)}
                            className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-655 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>


      </div>

      {/* View Details Modal */}
      {viewingSupplier && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40  p-4 animate-in fade-in" onClick={() => setViewingSupplier(null)}>
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in duration-200 font-sans" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="bg-[#061E8A] px-6 py-4 flex justify-between items-center text-white">
              <div className="flex items-center gap-2">
                <Truck size={18} />
                <h3 className="font-extrabold text-sm tracking-wide uppercase">
                  Supplier Details
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingSupplier(null)}
                className="text-white/80 hover:text-white transition-colors text-lg font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4 text-xs">
              <div className="flex items-center gap-4 mb-2">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shadow-sm shrink-0 bg-blue-100 text-[#061E8A]`}>
                  {viewingSupplier.name ? viewingSupplier.name.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase() : "?"}
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-[#061E8A] leading-tight">{viewingSupplier.name}</h4>
                  <p className="text-[10px] text-gray-400 mt-1 font-semibold">
                    {viewingSupplier.id ? `ID: SUP-${viewingSupplier.id.toString().padStart(4, "0")}` : "ID: MOCK"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 font-semibold">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Contact Person</span>
                  <span className="text-slate-700">{viewingSupplier.contactPerson || "—"}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 font-semibold">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Status</span>
                  <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wide inline-block ${(viewingSupplier.status || "").toUpperCase() === "ACTIVE"
                    ? "bg-[#0D7A5F] text-white"
                    : (viewingSupplier.status || "").toUpperCase() === "PENDING"
                      ? "bg-orange-50 text-orange-500 border border-orange-100"
                      : "bg-[#FFEBEE] text-[#D84B4B] border border-red-100"
                    }`}>
                    {viewingSupplier.status || "ACTIVE"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 font-semibold">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Email Address</span>
                  <span className="text-slate-700">{viewingSupplier.email || "—"}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 font-semibold">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Phone Number</span>
                  <span className="text-slate-700">{viewingSupplier.phone || "—"}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 font-semibold">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Categories Supplied</span>
                <div className="flex flex-wrap gap-1.5 mt-1 font-semibold">
                  {(viewingSupplier.category || "")
                    .split(",")
                    .map((cat) => cat.trim())
                    .filter((cat) => cat.length > 0)
                    .map((cat, i) => (
                      <span key={i} className="text-[9px] font-extrabold px-2 py-0.5 rounded bg-white text-[#061E8A] border border-slate-200">
                        {cat}
                      </span>
                    ))}
                  {!viewingSupplier.category && <span className="text-slate-700">—</span>}
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 font-semibold">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Office Address</span>
                <span className="text-slate-700 leading-relaxed">{viewingSupplier.address || "—"}</span>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 font-semibold">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Internal Notes</span>
                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{viewingSupplier.notes || "No internal notes recorded."}</p>
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t border-slate-100 justify-end">
              <button
                type="button"
                onClick={() => setViewingSupplier(null)}
                className="px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] text-white text-xs font-bold rounded-xl shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <AdminConfirmModal
        open={!!deleteTarget}
        title={`Delete Supplier: ${deleteTarget?.name}`}
        message={`Are you sure you want to remove "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Confirm Delete"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Deletion --"
        reasons={[
          { value: "Inactive Service", label: "Supplier is no longer active" },
          { value: "Pricing Issues", label: "Pricing / Cost issues" },
          { value: "Quality Issues", label: "Product quality concerns" },
          { value: "Contract Expired", label: "Contract Expired" },
          { value: "Incorrect Entry", label: "Incorrect Entry" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={confirmDeleteAction}
        onCancel={() => setDeleteTarget(null)}
      />
      <AdminConfirmModal
        open={!!approveRequestTarget}
        title="Approve Supplier Request"
        message={`Are you sure you want to approve "${approveRequestTarget?.name}"? This will save the supplier to the active directory.`}
        confirmText="Yes, Approve"
        cancelText="Cancel"
        confirmColor="bg-[#10B981] hover:bg-[#059669] focus:ring-emerald-500/20"
        iconType="success"
        onConfirm={executeApproveRequest}
        onCancel={() => setApproveRequestTarget(null)}
      />

      <AdminConfirmModal
        open={!!rejectRequestTarget}
        title="Reject Supplier Request"
        message={`Are you sure you want to reject the supplier onboarding request for "${rejectRequestTarget?.name}"?`}
        confirmText="Confirm Reject"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Rejection --"
        reasons={[
          { value: "Incomplete Details", label: "Incomplete details provided" },
          { value: "Unverified Credentials", label: "Unverified credentials / license" },
          { value: "Quality Verification Failed", label: "Quality verification failed" },
          { value: "Incorrect Entry", label: "Incorrect Entry" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={executeRejectRequest}
        onCancel={() => setRejectRequestTarget(null)}
      />
    </>
  );
}

// ─── Subcomponents ────────────────────────────────────────────────────────────

function SupplierStatCard({
  label,
  value,
  trend,
  trendColor,
  isBlueBorder,
  isOrangeBorder,
  isGreenBorder,
  onClick
}) {
  const borderLeftClass = isBlueBorder
    ? "border-l-[#061E8A]"
    : isOrangeBorder
      ? "border-l-orange-500"
      : isGreenBorder
        ? "border-l-emerald-500"
        : "border-l-transparent";

  return (
    <div
      onClick={onClick}
      className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-l-4 text-left transition-all hover:shadow-md flex flex-col justify-between min-h-[135px] ${borderLeftClass} ${onClick ? "cursor-pointer" : ""
        }`}
    >
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1 select-none">
        {label}
      </p>
      <div className="flex items-baseline justify-between gap-2 w-full mt-auto">
        <span className="text-3xl font-black leading-none text-[#061E8A]">{value}</span>
      </div>
      <p className={`text-[10px] mt-2 font-bold leading-none ${trendColor ? trendColor : "text-gray-400"}`}>
        {trend}
      </p>
    </div>
  );
}
