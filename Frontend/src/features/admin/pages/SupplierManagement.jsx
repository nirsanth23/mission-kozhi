import React, { useState, useMemo, useEffect } from "react";
import { useMedicines } from "../../pharmacist/context/MedicineContext";
import Swal from "sweetalert2";
import {
  Search,
  Filter,
  Download,
  Plus,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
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
  FileText
} from "lucide-react";

const DEFAULT_MOCK_SUPPLIERS = [
  {
    name: "PharmaLink Int'l",
    contactPerson: "John Doe",
    email: "contact@pharmalink.com",
    phone: "+1 (555) 012-3456",
    address: "123 Pharma Way, Suite 100, New York, NY 10001",
    category: "Pharmaceuticals, Vaccines",
    status: "ACTIVE",
    notes: "Primary vaccine and pharmaceutical supplier. GMP Certified."
  },
  {
    name: "MedSurg Solutions",
    contactPerson: "Sarah Jenkins",
    email: "logistics@medsurg.io",
    phone: "+1 (555) 987-6543",
    address: "456 Surgical Pkwy, Chicago, IL 60601",
    category: "Surgical, Orthopedic",
    status: "ACTIVE",
    notes: "Surgical instrument supplier. Weekly delivery schedule."
  },
  {
    name: "Global Bio-Care",
    contactPerson: "David Lee",
    email: "info@globalbiocare.com",
    phone: "+1 (555) 234-5678",
    address: "789 Bioscience Dr, San Francisco, CA 94107",
    category: "Lab Supplies, Diagnostics",
    status: "ACTIVE",
    notes: "Supplier for diagnostic kits and lab reagents."
  },
  {
    name: "Apex Consumables",
    contactPerson: "Emily Davis",
    email: "sales@apexconsumables.com",
    phone: "+1 (555) 876-5432",
    address: "321 Supply Rd, Dallas, TX 75201",
    category: "Consumables",
    status: "PENDING",
    notes: "Supplier for gloves, masks, and syringes. Verification in progress."
  }
];

export default function SupplierManagement() {
  const {
    suppliers,
    fetchSuppliers,
    createSupplier,
    updateSupplier,
    deleteSupplier
  } = useMedicines();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [seeding, setSeeding] = useState(false);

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

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Load suppliers on mount
  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  // Seeding check: if database has 0 suppliers, seed default mock data
  useEffect(() => {
    const autoSeed = async () => {
      if (!seeding && suppliers !== null && suppliers.length === 0) {
        setSeeding(true);
        try {
          console.log("Seeding default suppliers to backend...");
          for (const s of DEFAULT_MOCK_SUPPLIERS) {
            await createSupplier(s);
          }
          await fetchSuppliers();
        } catch (e) {
          console.error("Failed to seed default suppliers to server:", e);
        } finally {
          setSeeding(false);
        }
      }
    };
    autoSeed();
  }, [suppliers, seeding, createSupplier, fetchSuppliers]);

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

  // Handle open modal for adding supplier
  const handleOpenAddModal = () => {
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
    setIsModalOpen(true);
  };

  // Handle open modal for editing supplier
  const handleOpenEditModal = (supplier) => {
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
    setIsModalOpen(true);
  };

  // Form submit handler (Add / Edit)
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.category) {
      Swal.fire({
        icon: "warning",
        title: "Required Fields",
        text: "Please fill in Name, Email, and Categories Supplied."
      });
      return;
    }

    try {
      if (editingSupplier) {
        await updateSupplier(editingSupplier.id, form);
        Swal.fire({
          icon: "success",
          title: "Supplier Updated",
          text: `Successfully updated supplier details for "${form.name}".`,
          confirmButtonColor: "#0B2265"
        });
      } else {
        await createSupplier(form);
        Swal.fire({
          icon: "success",
          title: "Supplier Created",
          text: `Successfully added supplier "${form.name}" to directory.`,
          confirmButtonColor: "#0B2265"
        });
      }
      setIsModalOpen(false);
      fetchSuppliers();
    } catch (err) {
      console.error("Failed to save supplier:", err);
      Swal.fire({
        icon: "error",
        title: "Failed to Save",
        text: "An error occurred while trying to save the supplier details."
      });
    }
  };

  // Delete handler
  const handleDelete = (supplier) => {
    Swal.fire({
      title: "Delete Supplier?",
      text: `Are you sure you want to remove "${supplier.name}"? This action cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#D84B4B",
      cancelButtonColor: "#78909C",
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      borderRadius: "12px",
      customClass: {
        popup: 'shadow-2xl border border-gray-100 font-sans',
        title: 'text-lg font-bold tracking-tight text-slate-800',
        htmlContainer: 'text-sm text-gray-500 font-medium'
      }
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          if (supplier.id) {
            await deleteSupplier(supplier.id);
            Swal.fire({
              title: "Deleted!",
              text: "Supplier has been removed from records.",
              icon: "success",
              confirmButtonColor: "#0B2265",
              timer: 1500,
              showConfirmButton: false
            });
            fetchSuppliers();
          }
        } catch (err) {
          console.error("Failed to delete supplier:", err);
          Swal.fire({
            icon: "error",
            title: "Delete Failed",
            text: "Failed to remove the supplier from the server."
          });
        }
      }
    });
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
      "bg-blue-100 text-[#0B2265]",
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
  }, [filteredSuppliers, currentPage]);

  useEffect(() => {
    // Reset to page 1 if search/filter changes the dataset size significantly
    setCurrentPage(1);
  }, [searchQuery, selectedCategory]);

  // Metrics Calculations
  const metrics = useMemo(() => {
    const total = activeSuppliersList.length;
    const active = activeSuppliersList.filter((s) => s.status === "ACTIVE").length;
    const pending = activeSuppliersList.filter((s) => s.status === "PENDING" || s.status === "VERIFYING").length;
    return {
      total,
      active,
      pending
    };
  }, [activeSuppliersList]);

  // Export CSV helper
  const handleExportCSV = () => {
    const headers = ["ID", "Supplier Name", "Contact Person", "Email", "Phone", "Categories", "Status", "Address"];
    const csvRows = [headers.join(",")];

    filteredSuppliers.forEach((s, idx) => {
      const row = [
        s.id ? `SUP-${s.id}` : `SUP-MOCK${idx}`,
        `"${s.name.replace(/"/g, '""')}"`,
        `"${(s.contactPerson || "").replace(/"/g, '""')}"`,
        s.email,
        s.phone || "",
        `"${s.category.replace(/"/g, '""')}"`,
        s.status,
        `"${(s.address || "").replace(/"/g, '""')}"`
      ];
      csvRows.push(row.join(","));
    });

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("href", url);
    a.setAttribute("download", `Suppliers_Export_${new Date().toISOString().split("T")[0]}.csv`);
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Breadcrumb & Header Title Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-1 select-none">
            <span>Inventory</span>
            <span className="text-[9px] text-slate-300">&#9658;</span>
            <span className="text-[#0B2265]">Supplier Directory</span>
          </div>
          <h1 className="text-[26px] font-extrabold text-[#0B2265] leading-tight">
            Supplier Management
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 hover:border-[#0B2265] rounded-xl text-xs font-bold text-gray-700 bg-white hover:bg-slate-50 transition-all cursor-pointer"
          >
            <Download size={14} className="text-[#0B2265]" />
            <span>Export Data</span>
          </button>
          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#0B2265] hover:bg-[#081a4d] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#0B2265]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <Plus size={14} />
            <span>Add New Supplier</span>
          </button>
        </div>
      </div>

      {/* Metrics Row: 4 cards matching Figma values */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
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
        />
        <SupplierStatCard
          label="Pending Verifications"
          value={metrics.pending.toString().padStart(2, "0")}
          trend="Requires action"
          trendColor={metrics.pending > 0 ? "text-orange-500 font-bold animate-pulse" : ""}
          isOrangeBorder={metrics.pending > 0}
        />
        <SupplierStatCard
          label="Last Procurement Value"
          value="$1.2M"
          trend="Updated today"
          isBlueBorder
        />
      </div>

      {/* Supplier Directory Container */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mt-6">
        {/* Toolbar Header */}
        <div className="flex flex-col md:flex-row items-center justify-between px-6 py-4 gap-4 border-b border-slate-100">
          <h2 className="text-xs font-black text-[#0B2265] uppercase tracking-wider select-none">
            Supplier Directory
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
                className="w-full bg-[#F3F6FA] border border-transparent rounded-xl py-1.5 pl-9 pr-4 text-xs focus:bg-white focus:border-gray-200 focus:ring-2 focus:ring-[#0B2265]/5 transition-all outline-none text-gray-700 font-medium"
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
              <tr className="bg-[#0B2265] text-white text-[11px] font-bold uppercase tracking-wider select-none">
                <th className="py-3 px-6">Supplier Name</th>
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
                          <p className="font-bold text-[#0B2265] leading-tight hover:underline cursor-pointer">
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
                              className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-slate-100 text-[#0B2265]"
                            >
                              {cat}
                            </span>
                          ))}
                      </div>
                    </td>

                    {/* Status badge pill */}
                    <td className="py-4 px-6">
                      <span
                        className={`text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wide ${
                          supplier.status === "ACTIVE"
                            ? "bg-[#0D7A5F] text-white"
                            : supplier.status === "PENDING"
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
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-white">
          <p className="text-[11px] text-gray-400 font-bold select-none">
            Showing {Math.min(totalItems, (currentPage - 1) * itemsPerPage + 1)}-
            {Math.min(totalItems, currentPage * itemsPerPage)} of {totalItems} suppliers
          </p>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`p-1.5 rounded-lg border border-gray-200 transition-all ${
                currentPage === 1 ? "text-gray-250 cursor-not-allowed" : "text-gray-500 hover:bg-slate-50 cursor-pointer"
              }`}
            >
              <ChevronLeft size={13} />
            </button>
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentPage(idx + 1)}
                className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  currentPage === idx + 1
                    ? "bg-[#0B2265] text-white shadow-sm shadow-[#0B2265]/20"
                    : "border border-gray-200 text-gray-600 hover:bg-slate-50"
                }`}
              >
                {idx + 1}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className={`p-1.5 rounded-lg border border-gray-200 transition-all ${
                currentPage === totalPages ? "text-gray-250 cursor-not-allowed" : "text-gray-500 hover:bg-slate-50 cursor-pointer"
              }`}
            >
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom widgets grid (Supply Chain Alerts & Automated Procurement) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        {/* Widget 1: Supply Chain Alerts */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-red-500 mb-4 select-none">
              <AlertTriangle size={16} />
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-800">
                Supply Chain Alerts
              </h3>
            </div>

            <div className="space-y-4">
              {/* Alert Item 1 */}
              <div className="bg-[#FFF8F8] border-l-4 border-red-500 rounded-xl p-4 flex gap-3.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0 mt-1"></div>
                <div>
                  <h4 className="font-bold text-xs text-[#0B2265] flex items-center gap-1.5">
                    PharmaLink License Expiring
                  </h4>
                  <p className="text-[10px] text-gray-500 font-semibold mt-1 leading-relaxed">
                    The GMP certification for PharmaLink Int'l expires in 12 days. Renew documentation.
                  </p>
                </div>
              </div>

              {/* Alert Item 2 */}
              <div className="bg-[#FFFDF3] border-l-4 border-amber-500 rounded-xl p-4 flex gap-3.5">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0 mt-1"></div>
                <div>
                  <h4 className="font-bold text-xs text-[#0B2265] flex items-center gap-1.5">
                    Delayed Shipment
                  </h4>
                  <p className="text-[10px] text-gray-500 font-semibold mt-1 leading-relaxed">
                    DiaXenon Labs reports a 2-day delay on order #ORD-5541 due to logistical constraints.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Widget 2: Automated Procurement AI Banner */}
        <div className="bg-[#0B2265] rounded-2xl p-6 text-white flex flex-col justify-between relative overflow-hidden shadow-lg shadow-[#0B2265]/10 min-h-[200px]">
          {/* Decorative subtle background pattern */}
          <div className="absolute right-[-20px] bottom-[-20px] opacity-10 pointer-events-none text-white scale-[1.5]">
            <Cpu size={180} />
          </div>

          <div className="space-y-3 relative z-10">
            <span className="bg-[#4FC3F7]/25 text-[#4FC3F7] text-[9px] font-black tracking-widest px-2.5 py-0.5 rounded-md uppercase select-none inline-block">
              AI Powered Feature
            </span>
            <h3 className="font-extrabold text-base tracking-wide mt-1">
              Automated Procurement
            </h3>
            <p className="text-xs text-white/80 font-medium leading-relaxed max-w-[85%]">
              HealthAdmin AI now monitors your stock levels and suggests optimal replenishment from your top-rated suppliers.
            </p>
          </div>

          <div className="relative z-10 pt-4">
            <button
              onClick={() => {
                Swal.fire({
                  title: "AI Auto-Procurement",
                  text: "AI replenishment rules are currently running in optimization mode based on current hospital demand forecasts.",
                  icon: "info",
                  confirmButtonColor: "#0B2265",
                  confirmButtonText: "OK"
                });
              }}
              className="px-5 py-2.5 bg-white text-[#0B2265] hover:bg-slate-100 transition-all font-bold text-xs rounded-xl shadow-md cursor-pointer inline-block"
            >
              Manage Rules
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Supplier Dialog Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-[#0B2265]/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all duration-300 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in duration-200 font-sans">
            {/* Modal Header */}
            <div className="bg-[#0B2265] px-6 py-4 flex justify-between items-center text-white">
              <div className="flex items-center gap-2">
                <Truck size={18} />
                <h3 className="font-extrabold text-sm tracking-wide uppercase">
                  {editingSupplier ? "Edit Supplier Details" : "Register New Supplier"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-white/80 hover:text-white transition-colors text-lg font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Row 1: Supplier Name & Contact Person */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">
                    Supplier Name *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
                    <input
                      type="text"
                      placeholder="e.g. PharmaLink Int'l"
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-4 py-2.5 text-xs outline-none focus:border-[#0B2265] focus:bg-white transition-all font-semibold text-slate-700 h-[40px]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">
                    Contact Person
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
                    <input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={form.contactPerson}
                      onChange={(e) => setForm((p) => ({ ...p, contactPerson: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-4 py-2.5 text-xs outline-none focus:border-[#0B2265] focus:bg-white transition-all font-semibold text-slate-700 h-[40px]"
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: Email & Phone */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
                    <input
                      type="email"
                      placeholder="e.g. info@supplier.com"
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-4 py-2.5 text-xs outline-none focus:border-[#0B2265] focus:bg-white transition-all font-semibold text-slate-700 h-[40px]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
                    <input
                      type="text"
                      placeholder="e.g. +1 (555) 012-3456"
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-4 py-2.5 text-xs outline-none focus:border-[#0B2265] focus:bg-white transition-all font-semibold text-slate-700 h-[40px]"
                    />
                  </div>
                </div>
              </div>

              {/* Row 3: Categories & Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">
                    Categories Supplied *
                  </label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
                    <input
                      type="text"
                      placeholder="e.g. Pharmaceuticals, Vaccines"
                      value={form.category}
                      onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-4 py-2.5 text-xs outline-none focus:border-[#0B2265] focus:bg-white transition-all font-semibold text-slate-700 h-[40px]"
                      required
                    />
                  </div>
                  <span className="text-[9px] text-gray-400 mt-1 block select-none">
                    Separate multiple categories with commas
                  </span>
                </div>

                <div>
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs outline-none focus:border-[#0B2265] focus:bg-white transition-all font-semibold text-slate-700 h-[40px] cursor-pointer"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="PENDING">PENDING</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              {/* Row 4: Address */}
              <div>
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">
                  Office Address
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 text-gray-400" size={13} />
                  <textarea
                    placeholder="e.g. 123 Pharma Way, Suite 100, New York, NY 10001"
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-4 py-2.5 text-xs outline-none focus:border-[#0B2265] focus:bg-white transition-all font-semibold text-slate-700 min-h-[60px]"
                  />
                </div>
              </div>

              {/* Row 5: Notes */}
              <div>
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">
                  Internal Notes
                </label>
                <textarea
                  placeholder="Additional details, certificates, delivery schedule details..."
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs outline-none focus:border-[#0B2265] focus:bg-white transition-all font-semibold text-slate-700 min-h-[60px]"
                />
              </div>

              {/* Form Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-slate-100 justify-end">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-50 text-slate-500 text-xs font-bold rounded-xl border border-slate-200 hover:bg-slate-100 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#0B2265] hover:bg-[#081a4d] text-white text-xs font-bold rounded-xl shadow-lg shadow-[#0B2265]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                  {editingSupplier ? "Update Supplier" : "Register Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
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
  onClick
}) {
  const borderLeftClass = isBlueBorder
    ? "border-l-[#0B2265]"
    : isOrangeBorder
    ? "border-l-orange-500"
    : "border-l-transparent";

  return (
    <div
      onClick={onClick}
      className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-l-4 text-left transition-all hover:shadow-md flex flex-col justify-between min-h-[135px] ${borderLeftClass} ${
        onClick ? "cursor-pointer" : ""
      }`}
    >
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1 select-none">
        {label}
      </p>
      <div className="flex items-baseline justify-between gap-2 w-full mt-auto">
        <span className="text-3xl font-black leading-none text-[#0B2265]">{value}</span>
      </div>
      <p className={`text-[10px] mt-2 font-bold leading-none ${trendColor ? trendColor : "text-gray-400"}`}>
        {trend}
      </p>
    </div>
  );
}
