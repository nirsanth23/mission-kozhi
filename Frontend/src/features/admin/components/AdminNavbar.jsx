import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Bell,
  LogOut,
  CheckCircle,
  CheckCheck,
  Info,
  Search,
  ChevronDown,
  User,
  X,
  LayoutDashboard,
  BedDouble,
  DollarSign,
  Package,
  Users,
  ShieldCheck,
  Droplet,
  HardDrive,
  Settings,
  Activity,
  FileText,
  Boxes,
  CalendarRange,
  TrendingUp,
  Truck,
  Trash2,
  Lock,
  Building2,
  Coins,
  Layers,
  FlaskConical,
  ArrowRight,
  Stethoscope,
  Pill,
  Sparkles,
  Receipt,
  HeartPulse
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { logout } from "../../auth/services/authService";
import * as notificationService from "../services/adminNotificationService";
import {
  getAllUsers,
  getAdminInventoryMedicines,
  getAllInventoryItems,
  getAllWards,
  getDepartments,
  getBillingInvoices,
  getInsuranceClaims,
  getAllBloodUnits,
  getAllAssets,
  getAllDisposals
} from "../../../services/adminService";
import { useHospitalLogo } from "../../../hooks/useHospitalLogo";

// Catalog of all administrative pages and features
const ALL_ADMIN_PAGES = [
  { title: "Dashboard", category: "Navigation", path: "/admin", description: "Admin overview & system KPI statistics", icon: LayoutDashboard, keywords: "home main analytics kpi dashboard overview" },
  { title: "Ward & Bed Management", category: "Clinical Operations", path: "/admin/ward", description: "Live bed occupancy, inpatient wards & clinical units", icon: BedDouble, keywords: "beds rooms icu opd ward inpatient admission emergency bed clinical" },
  { title: "Billing & Financial Analytics", category: "Finance", path: "/admin/billing", description: "Invoices, revenue metrics, payment logs & cashier audits", icon: DollarSign, keywords: "finance invoices revenue payments cashier money billing transactions refunds receipt accounts" },
  { title: "Inventory Control", category: "Supplies & Stock", path: "/admin/inventory-control", description: "Stock balance, items, SKU tracking & stock movements", icon: Package, keywords: "stock supplies warehouse storage items catalog inventory management" },
  { title: "Add Inventory Stock", category: "Supplies & Stock", path: "/admin/inventory-control-add", description: "Receive batches & restock existing items", icon: Boxes, keywords: "restock new batch intake receive stock items" },
  { title: "Add New Medicine", category: "Supplies & Stock", path: "/admin/inventory-control-add-medicine", description: "Register new pharmaceutical products to the hospital catalog", icon: Pill, keywords: "drug pharmaceutical new medicine register add drug catalog" },
  { title: "Pending Stock Requests", category: "Supplies & Stock", path: "/admin/inventory-control/pending-requests", description: "Review and approve ward & department supply requisitions", icon: TrendingUp, keywords: "requests approvals requisitions transfer nurse supply requisition" },
  { title: "Stock Reports & Analytics", category: "Supplies & Stock", path: "/admin/inventory-control/reports-analytics", description: "Inventory valuation, consumption & turnover metrics", icon: TrendingUp, keywords: "stock report inventory trends consumption turnover metrics charts" },
  { title: "Supplier Management", category: "Supplies & Stock", path: "/admin/inventory-control/suppliers", description: "Vendor contacts, contracts & supply chain logs", icon: Truck, keywords: "vendors manufacturers suppliers contracts supply chain contact" },
  { title: "Disposal Management", category: "Audits & Compliance", path: "/admin/disposal-dispatch", description: "Audit trail of soft-deleted, expired, or decommissioned items", icon: Trash2, keywords: "waste write-off disposed discarded deleted dispatch condemnation audit" },
  { title: "User & Role Management", category: "Staff & Roles", path: "/admin/management/users", description: "Manage staff accounts, permissions & user roles", icon: Users, keywords: "staff users roles permission accounts access control roles" },
  { title: "Add New Staff / User", category: "Staff & Roles", path: "/admin/add-user", description: "Register a new doctor, nurse, pharmacist, or technician", icon: User, keywords: "create new user add employee register staff add doctor add nurse" },
  { title: "Doctors Directory", category: "Staff & Roles", path: "/admin/management/doctors", description: "Doctor profiles, specializations & qualifications", icon: Stethoscope, keywords: "physicians specialists dr doctors consultation medical staff" },
  { title: "Nurses Directory", category: "Staff & Roles", path: "/admin/management/nurses", description: "Nurse profiles, shifts & ward assignments", icon: Users, keywords: "nursing head nurse staff nurses roster shifts" },
  { title: "Receptionists Directory", category: "Staff & Roles", path: "/admin/management/receptionists", description: "Front desk & patient registration staff directory", icon: Users, keywords: "frontdesk registration receptionist reception appointments desk" },
  { title: "Lab Technicians", category: "Staff & Roles", path: "/admin/management/lab-technicians", description: "Laboratory staff & diagnostic specialists", icon: FlaskConical, keywords: "lab diagnostics pathology technician blood test radiology" },
  { title: "Pharmacists Directory", category: "Staff & Roles", path: "/admin/management/pharmacists", description: "Pharmacy dispensary & stock managers", icon: Pill, keywords: "pharmacy dispensary drugs pharmacist rx prescriptions medications" },
  { title: "Ambulance Management", category: "Emergency & Fleet", path: "/admin/ambulance", description: "Emergency vehicle fleet tracking & driver rosters", icon: Truck, keywords: "emergency fleet driver vehicle transport ambulance sirens 108" },
  { title: "Operation Theatre (OT)", category: "Clinical Operations", path: "/admin/operation-theatre", description: "Surgical suites, equipment status & schedules", icon: Activity, keywords: "surgery surgeon ot operating room theatre operations surgical" },
  { title: "Insurance & Claims", category: "Finance", path: "/admin/insurance", description: "Policyholder claims, insurance verifications & settlement", icon: ShieldCheck, keywords: "tpa claims coverage policy policyholder insurance pre-auth settlement" },
  { title: "Blood Bank", category: "Clinical Operations", path: "/admin/blood-bank", description: "Blood unit stock, donor logs & ABO group inventory", icon: Droplet, keywords: "blood units donor plasma platelets ab positive o negative transfusion" },
  { title: "Assets Management", category: "Facilities & Assets", path: "/admin/assets", description: "Hospital medical devices, furniture & machinery tracking", icon: HardDrive, keywords: "equipment machinery devices capital assets maintenance tracking" },
  { title: "Linen & Laundry", category: "Facilities & Assets", path: "/admin/laundry", description: "Clean sheets, uniforms & sterilization cycles", icon: Building2, keywords: "linens laundry bedding sterilization washing hygiene" },
  { title: "Waste Management", category: "Audits & Compliance", path: "/admin/waste", description: "Bio-hazard disposal, recycling & environmental safety", icon: Trash2, keywords: "biohazard garbage hazardous waste disposal biomedical" },
  { title: "System Audit Logs", category: "Audits & Compliance", path: "/admin/audit-logs", description: "Activity timestamps, security audits & administrative trace", icon: FileText, keywords: "logs history activity security trace audit events system trace" },
  { title: "Administrative Reports", category: "Reports", path: "/admin/reports", description: "Generated hospital reports, downloads & summaries", icon: FileText, keywords: "reports summaries generated pdf export analytics doc" },
  { title: "Hospital Profile", category: "System Settings", path: "/admin/settings/hospital-profile", description: "Hospital branding, logo, contacts & general information", icon: Building2, keywords: "logo branding name address hospital profile clinic details" },
  { title: "Department Management", category: "System Settings", path: "/admin/settings/department-lab", description: "Configure clinical departments & service units", icon: Layers, keywords: "departments units wards divisions lab config" },
  { title: "Doctor Duty & Fees", category: "System Settings", path: "/admin/settings/doctordutyfee", description: "Consultation rates, emergency duty charges & doctor fees", icon: Coins, keywords: "doctor fees rates charges consultation tariff fee master" },
  { title: "Staff Duty Settings", category: "System Settings", path: "/admin/settings/dutyschedule", description: "Shift rosters, nurse & support staff scheduling config", icon: CalendarRange, keywords: "roster shifts staff duty calendar schedule shifts roster" },
  { title: "Service & Lab Pricing", category: "System Settings", path: "/admin/settings/servicelabpricing", description: "Diagnostic tests, procedural costs & fee master", icon: Coins, keywords: "pricing test cost lab fees tariff price master service charges" },
  { title: "Lab Test Management", category: "System Settings", path: "/admin/settings/lab-tests", description: "Configure test parameters, ranges & lab units", icon: FlaskConical, keywords: "tests pathology biochemistry parameters test ranges lab tests" },
  { title: "Security Settings", category: "System Settings", path: "/admin/settings/security", description: "Password policies, 2FA, session timeout & lockouts", icon: Lock, keywords: "password security lock lockout 2fa auth login attempts settings" }
];

const AdminNavbar = () => {
  const navigate = useNavigate();
  const { logo: hospitalLogo, name: hospitalName } = useHospitalLogo();
  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  // Global Record Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [allStaff, setAllStaff] = useState([]);
  const [allMedicines, setAllMedicines] = useState([]);
  const [allInventory, setAllInventory] = useState([]);
  const [allWards, setAllWards] = useState([]);
  const [allDepartments, setAllDepartments] = useState([]);
  const [allInvoices, setAllInvoices] = useState([]);
  const [allClaims, setAllClaims] = useState([]);
  const [allBloodUnits, setAllBloodUnits] = useState([]);
  const [allAssets, setAllAssets] = useState([]);
  const [allDisposals, setAllDisposals] = useState([]);
  const [isLoadingSearchData, setIsLoadingSearchData] = useState(false);
  
  const notifDropdownRef = useRef(null);
  const userDropdownRef = useRef(null);
  const searchContainerRef = useRef(null);
  const searchInputRef = useRef(null);

  // Fetch session user details
  const sessionString = localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");
  let userFullName = "System Administrator";
  let userRole = "Administrator";
  if (sessionString) {
    try {
      const session = JSON.parse(sessionString);
      if (session?.fullName) userFullName = session.fullName;
      if (session?.role) {
        userRole = session.role.charAt(0).toUpperCase() + session.role.slice(1).toLowerCase();
      }
    } catch (e) {
      console.error(e);
    }
  }

  const fetchNotifications = async () => {
    try {
      const data = await notificationService.getNotifications();
      let notifsList = Array.isArray(data) ? [...data] : [];

      // Check if there are local/portal pending requests that should be alerted
      try {
        const savedReqsStr = localStorage.getItem("hms_pending_requests");
        if (savedReqsStr) {
          const reqs = JSON.parse(savedReqsStr);
          if (Array.isArray(reqs)) {
            reqs.forEach((r) => {
              if (r.id) {
                const reqTitle = `New Stock Request from ${r.department || 'Pharmacy'}`;
                const exists = notifsList.some(
                  (n) => (n.message && n.message.includes(r.id)) || (n.title === reqTitle && String(n.id) === `local-req-${r.id}`)
                );
                if (!exists) {
                  notifsList.unshift({
                    id: `local-req-${r.id}`,
                    title: reqTitle,
                    message: `${r.requester || 'Portal'} requested ${r.requestedQty || (r.items && r.items[0]?.qty) || 'stock'} units of "${r.medicineName || (r.items && r.items[0]?.name) || 'Supplies'}" (Req #${r.id}).`,
                    type: "STOCK_REQUEST",
                    read: false,
                    createdAt: r.requestedOn || new Date().toISOString()
                  });
                }
              }
            });
          }
        }
      } catch (localErr) {
        console.error("Failed to parse local pending requests for notifications:", localErr);
      }

      setNotifications(notifsList);
    } catch (err) {
      console.error("Failed to fetch admin notifications", err);
    }
  };

  const loadSearchData = async () => {
    if (allStaff.length > 0) return; // already loaded
    try {
      setIsLoadingSearchData(true);
      const [
        staffRes,
        medsRes,
        invRes,
        wardsRes,
        deptsRes,
        invcRes,
        claimsRes,
        bloodRes,
        assetsRes,
        dispRes
      ] = await Promise.allSettled([
        getAllUsers(),
        getAdminInventoryMedicines(),
        getAllInventoryItems(),
        getAllWards(),
        getDepartments(),
        getBillingInvoices({ page: 0, size: 50 }),
        getInsuranceClaims({ page: 0, size: 50 }),
        getAllBloodUnits(),
        getAllAssets(),
        getAllDisposals()
      ]);

      if (staffRes.status === "fulfilled" && Array.isArray(staffRes.value)) {
        setAllStaff(staffRes.value);
      }
      if (medsRes.status === "fulfilled" && Array.isArray(medsRes.value)) {
        setAllMedicines(medsRes.value);
      }
      if (invRes.status === "fulfilled" && Array.isArray(invRes.value)) {
        setAllInventory(invRes.value);
      }
      if (wardsRes.status === "fulfilled") {
        const data = wardsRes.value?.data || wardsRes.value;
        if (Array.isArray(data)) setAllWards(data);
      }
      if (deptsRes.status === "fulfilled") {
        const data = deptsRes.value?.data || deptsRes.value;
        if (Array.isArray(data)) setAllDepartments(data);
      }
      if (invcRes.status === "fulfilled") {
        const data = invcRes.value?.data?.content || invcRes.value?.data || invcRes.value;
        if (Array.isArray(data)) setAllInvoices(data);
      }
      if (claimsRes.status === "fulfilled") {
        const data = claimsRes.value?.data?.content || claimsRes.value?.data || claimsRes.value;
        if (Array.isArray(data)) setAllClaims(data);
      }
      if (bloodRes.status === "fulfilled" && Array.isArray(bloodRes.value)) {
        setAllBloodUnits(bloodRes.value);
      }
      if (assetsRes.status === "fulfilled" && Array.isArray(assetsRes.value)) {
        setAllAssets(assetsRes.value);
      }
      if (dispRes.status === "fulfilled" && Array.isArray(dispRes.value)) {
        setAllDisposals(dispRes.value);
      }
    } catch (err) {
      console.error("Failed to load global search records data", err);
    } finally {
      setIsLoadingSearchData(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000); // Poll every 5s

    window.addEventListener("storage", fetchNotifications);
    window.addEventListener("admin_notifications_updated", fetchNotifications);
    window.addEventListener("hms_request_updated", fetchNotifications);
    window.addEventListener("nurse_supply_requests_updated", fetchNotifications);

    // Global shortcut: Cmd+K / Ctrl+K to focus search
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchOpen(true);
        loadSearchData();
      } else if (e.key === "Escape") {
        setIsSearchOpen(false);
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", fetchNotifications);
      window.removeEventListener("admin_notifications_updated", fetchNotifications);
      window.removeEventListener("hms_request_updated", fetchNotifications);
      window.removeEventListener("nurse_supply_requests_updated", fetchNotifications);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(e.target)) {
        setShowNotifDropdown(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
        setShowUserDropdown(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleMarkRead = async (id) => {
    if (String(id).startsWith("local-req-")) {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      return;
    }
    await notificationService.markAsRead(id);
    fetchNotifications();
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      fetchNotifications();
    } catch (err) {
      console.error("Failed to mark all notifications as read", err);
    }
  };

  // Search Results Computation across EVERYTHING in the Admin Portal
  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    // When empty query: show zero items so initial overlay displays clean search guide
    if (!query) {
      return {
        pages: [],
        staff: [],
        medicines: [],
        inventory: [],
        wards: [],
        invoices: [],
        claims: [],
        blood: [],
        assets: [],
        disposals: []
      };
    }

    // 1. Pages & Modules
    const pages = ALL_ADMIN_PAGES.filter((p) => {
      const titleMatch = p.title.toLowerCase().includes(query);
      const descMatch = p.description.toLowerCase().includes(query);
      const keyMatch = p.keywords.toLowerCase().includes(query);
      const catMatch = p.category.toLowerCase().includes(query);
      return titleMatch || descMatch || keyMatch || catMatch;
    }).slice(0, 4);

    // 2. Staff Directory (Doctors, Nurses, Pharmacists, Lab Techs, Receptionists)
    const staff = allStaff
      .filter((s) => {
        const name = (s.fullName || s.name || "").toLowerCase();
        const username = (s.username || "").toLowerCase();
        const role = (s.role || "").toLowerCase();
        const dept = (s.department || "").toLowerCase();
        const empId = (s.employeeId || s.doctorCode || s.nurseCode || "").toLowerCase();
        const spec = (s.specialization || "").toLowerCase();
        return (
          name.includes(query) ||
          username.includes(query) ||
          role.includes(query) ||
          dept.includes(query) ||
          empId.includes(query) ||
          spec.includes(query)
        );
      })
      .slice(0, 4)
      .map((s) => ({
        id: s.id,
        title: s.fullName || s.name || s.username,
        subtitle: `${s.role || "Staff"} • ${s.department || s.specialization || "Clinical Staff"}`,
        code: s.employeeId || s.doctorCode || s.nurseCode || s.username,
        role: s.role || "Doctor",
        path: `/admin/management/user/${s.id}?role=${encodeURIComponent(s.role || "Doctor")}`
      }));

    // 3. Medicines Catalog
    const medicines = allMedicines
      .filter((m) => {
        const name = (m.name || "").toLowerCase();
        const sku = (m.sku || "").toLowerCase();
        const group = (m.group || "").toLowerCase();
        const mfg = (m.manufacturer || "").toLowerCase();
        return name.includes(query) || sku.includes(query) || group.includes(query) || mfg.includes(query);
      })
      .slice(0, 4)
      .map((m) => ({
        id: m.id,
        title: m.name,
        subtitle: `Medicine • SKU: ${m.sku || "N/A"} • Stock: ${m.stock ?? 0} ${m.unit || "Units"}`,
        badge: m.group || "Pharmacy",
        path: "/admin/inventory-control"
      }));

    // 4. Inventory Items & Equipment
    const inventory = allInventory
      .filter((i) => {
        const name = (i.name || "").toLowerCase();
        const sku = (i.sku || "").toLowerCase();
        const cat = (i.category || "").toLowerCase();
        const loc = (i.storageLocation || "").toLowerCase();
        return name.includes(query) || sku.includes(query) || cat.includes(query) || loc.includes(query);
      })
      .slice(0, 4)
      .map((i) => ({
        id: i.id,
        title: i.name,
        subtitle: `Inventory • ${i.category || "General"} • Stock: ${i.stock ?? 0} ${i.unit || "Units"}`,
        badge: i.sku || i.category,
        path: "/admin/inventory-control"
      }));

    // 5. Clinical Wards & Hospital Departments
    const matchedWards = allWards
      .filter((w) => {
        const name = (w.name || "").toLowerCase();
        const cat = (w.category || "").toLowerCase();
        return name.includes(query) || cat.includes(query);
      })
      .slice(0, 3)
      .map((w) => ({
        id: w.id,
        title: w.name,
        subtitle: `Ward Unit • Floor: ${w.floor || "1"} • Capacity: ${w.capacity || 5} beds`,
        badge: w.category || "Inpatient",
        path: "/admin/ward"
      }));

    const matchedDepts = allDepartments
      .filter((d) => {
        const name = (d.name || "").toLowerCase();
        const head = (d.headOfDepartment || "").toLowerCase();
        return name.includes(query) || head.includes(query);
      })
      .slice(0, 3)
      .map((d) => ({
        id: d.id,
        title: `${d.name} Department`,
        subtitle: `Department • Head: ${d.headOfDepartment || "N/A"}`,
        badge: "Department",
        path: "/admin/settings/department-lab"
      }));

    // 6. Billing & Invoices
    const invoices = allInvoices
      .filter((inv) => {
        const invNum = (inv.invoiceNumber || "").toLowerCase();
        const patName = (inv.patientName || "").toLowerCase();
        const status = (inv.status || "").toLowerCase();
        return invNum.includes(query) || patName.includes(query) || status.includes(query);
      })
      .slice(0, 3)
      .map((inv) => ({
        id: inv.id,
        title: `${inv.invoiceNumber || "Invoice"} - ${inv.patientName || "Patient"}`,
        subtitle: `Billing • Rs ${inv.totalAmount || 0} • Status: ${inv.status || "Pending"}`,
        badge: inv.status || "Invoice",
        path: "/admin/billing"
      }));

    // 7. Insurance Claims
    const claims = allClaims
      .filter((c) => {
        const claimNum = (c.claimNumber || c.policyNumber || "").toLowerCase();
        const prov = (c.provider || c.insuranceCompany || "").toLowerCase();
        const pat = (c.patientName || "").toLowerCase();
        return claimNum.includes(query) || prov.includes(query) || pat.includes(query);
      })
      .slice(0, 3)
      .map((c) => ({
        id: c.id,
        title: `Claim #${c.claimNumber || c.id} (${c.provider || "Insurance"})`,
        subtitle: `Patient: ${c.patientName || "N/A"} • Amount: Rs ${c.claimedAmount || c.totalAmount || 0}`,
        badge: c.status || "Claim",
        path: "/admin/insurance"
      }));

    // 8. Blood Bank Units
    const blood = allBloodUnits
      .filter((b) => {
        const grp = (b.bloodGroup || "").toLowerCase();
        const unit = (b.unitNumber || "").toLowerCase();
        const donor = (b.donorName || "").toLowerCase();
        return grp.includes(query) || unit.includes(query) || donor.includes(query);
      })
      .slice(0, 3)
      .map((b) => ({
        id: b.id,
        title: `Blood Unit ${b.unitNumber || b.id} (${b.bloodGroup})`,
        subtitle: `Status: ${b.status || "Available"} • Donor: ${b.donorName || "Voluntary"}`,
        badge: b.bloodGroup || "Blood",
        path: "/admin/blood-bank"
      }));

    // 9. Assets Management
    const assets = allAssets
      .filter((a) => {
        const name = (a.name || a.assetName || "").toLowerCase();
        const cat = (a.category || "").toLowerCase();
        const serial = (a.serialNumber || "").toLowerCase();
        return name.includes(query) || cat.includes(query) || serial.includes(query);
      })
      .slice(0, 3)
      .map((a) => ({
        id: a.id,
        title: a.name || a.assetName,
        subtitle: `Asset • ${a.category || "Equipment"} • Status: ${a.status || "In Service"}`,
        badge: a.category || "Asset",
        path: "/admin/assets"
      }));

    // 10. Disposal & Dispatch Records
    const disposals = allDisposals
      .filter((d) => {
        const item = (d.itemName || "").toLowerCase();
        const reason = (d.reason || "").toLowerCase();
        const type = (d.recordType || "").toLowerCase();
        return item.includes(query) || reason.includes(query) || type.includes(query);
      })
      .slice(0, 3)
      .map((d) => ({
        id: d.id,
        title: `Disposed: ${d.itemName}`,
        subtitle: `Type: ${d.recordType} • Reason: ${d.reason || "Disposed"}`,
        badge: "Disposal",
        path: "/admin/disposal-dispatch"
      }));

    return {
      pages,
      staff,
      medicines,
      inventory,
      wards: [...matchedWards, ...matchedDepts].slice(0, 4),
      invoices,
      claims,
      blood,
      assets,
      disposals
    };
  }, [
    searchQuery,
    allStaff,
    allMedicines,
    allInventory,
    allWards,
    allDepartments,
    allInvoices,
    allClaims,
    allBloodUnits,
    allAssets,
    allDisposals
  ]);

  const handleSelectResult = (path) => {
    setIsSearchOpen(false);
    setSearchQuery("");
    navigate(path);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const totalResultsCount =
    searchResults.pages.length +
    searchResults.staff.length +
    searchResults.medicines.length +
    searchResults.inventory.length +
    searchResults.wards.length +
    searchResults.invoices.length +
    searchResults.claims.length +
    searchResults.blood.length +
    searchResults.assets.length +
    searchResults.disposals.length;

  return (
    <nav className="bg-white border-b border-gray-100 px-6 h-[75px] sticky top-0 z-50 flex items-center justify-between">
      
      {/* Left: Brand Logo */}
      <div className="flex items-center pl-1 gap-3 cursor-pointer" onClick={() => navigate("/admin")}>
        <img 
          src={hospitalLogo} 
          alt={`${hospitalName} Logo`} 
          className="object-contain" 
          style={{ width: "110px", height: "62px" }} 
        />
        <div className="hidden lg:flex items-center border-l border-gray-150 pl-3 h-8">
          <span className="text-[15px] font-bold text-[#0F2E6B] truncate max-w-[180px]" title={hospitalName}>{hospitalName}</span>
        </div>
      </div>

      {/* Middle: Functional Global Search Bar */}
      <div className="flex-1 max-w-lg mx-6 relative hidden md:block" ref={searchContainerRef}>
        <div className="relative group">
          <Search
            className={`absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${
              isSearchOpen ? "text-[#061E8A]" : "text-gray-400 group-hover:text-gray-600"
            }`}
            size={16}
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (!isSearchOpen) setIsSearchOpen(true);
            }}
            onFocus={() => {
              setIsSearchOpen(true);
              loadSearchData();
            }}
            placeholder="Search everything in admin portal... (⌘K)"
            className="w-full bg-[#F3F6FA] border border-transparent rounded-xl py-2 pl-10 pr-16 text-xs focus:bg-white focus:border-blue-200 focus:ring-4 focus:ring-[#061E8A]/5 transition-all outline-none text-gray-700 font-medium placeholder:text-gray-400"
          />

          {/* Right Action inside input (Clear or Shortcut Hint) */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none">
            {searchQuery ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
                className="pointer-events-auto p-0.5 text-gray-400 hover:text-gray-600 rounded-md transition-colors cursor-pointer"
              >
                <X size={14} />
              </button>
            ) : (
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-black text-gray-400 bg-white border border-gray-200 rounded shadow-2xs">
                ⌘K
              </kbd>
            )}
          </div>
        </div>

        {/* Global Search Results Dropdown */}
        {isSearchOpen && (
          <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200 text-left max-h-[520px] flex flex-col">
            
            {/* Dropdown Header */}
            <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-500">
              <span className="flex items-center gap-1.5 text-[#061E8A]">
                <Sparkles size={13} />
                {searchQuery ? `Results for "${searchQuery}"` : "Global Portal Search"}
              </span>
              <span className="text-[10px] text-slate-400 font-medium">
                {isLoadingSearchData ? "Indexing all data..." : searchQuery ? `${totalResultsCount} matches` : "Type any keyword"}
              </span>
            </div>

            {/* Scrollable Results Container */}
            <div className="overflow-y-auto flex-1 divide-y divide-slate-50 p-2 space-y-2">

              {/* State 1: Search query is empty -> show search hints */}
              {!searchQuery && (
                <div className="p-6 text-center">
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-[#061E8A] flex items-center justify-center mx-auto mb-2.5">
                    <Search size={18} />
                  </div>
                  <h4 className="text-xs font-bold text-slate-700">Search Entire Admin System</h4>
                  <p className="text-[11px] text-slate-400 mt-1 max-w-xs mx-auto">
                    Type any keyword to search pages, doctors, staff, medicines, inventory, wards, invoices, insurance, blood bank, or disposals.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3.5">
                    <button
                      type="button"
                      onClick={() => setSearchQuery("Doctor")}
                      className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 rounded-lg text-[10px] font-bold text-slate-600 cursor-pointer transition-colors"
                    >
                      🩺 Doctors
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchQuery("Billing")}
                      className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 rounded-lg text-[10px] font-bold text-slate-600 cursor-pointer transition-colors"
                    >
                      💳 Billing & Invoices
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchQuery("Ward")}
                      className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 rounded-lg text-[10px] font-bold text-slate-600 cursor-pointer transition-colors"
                    >
                      🏥 Wards & Beds
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchQuery("Medicine")}
                      className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 rounded-lg text-[10px] font-bold text-slate-600 cursor-pointer transition-colors"
                    >
                      💊 Medicines
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchQuery("Insurance")}
                      className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 rounded-lg text-[10px] font-bold text-slate-600 cursor-pointer transition-colors"
                    >
                      🛡️ Claims
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchQuery("Blood")}
                      className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 rounded-lg text-[10px] font-bold text-slate-600 cursor-pointer transition-colors"
                    >
                      🩸 Blood Bank
                    </button>
                  </div>
                </div>
              )}

              {/* State 2: No results match query */}
              {searchQuery && totalResultsCount === 0 && (
                <div className="p-8 text-center">
                  <div className="w-10 h-10 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
                    <Search size={18} />
                  </div>
                  <p className="text-xs font-bold text-slate-700">No matching items found</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Try searching with a different term or keyword.</p>
                </div>
              )}

              {/* Section 1: Pages & Features */}
              {searchResults.pages.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Admin Modules & Pages</span>
                    <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-bold">{searchResults.pages.length}</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {searchResults.pages.map((item) => {
                      const IconComponent = item.icon || LayoutDashboard;
                      return (
                        <div
                          key={item.path}
                          onClick={() => handleSelectResult(item.path)}
                          className="flex items-center justify-between p-2.5 hover:bg-[#061E8A]/5 rounded-xl cursor-pointer transition-all group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 text-[#061E8A] group-hover:bg-[#061E8A] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                              <IconComponent size={15} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-800 group-hover:text-[#061E8A] transition-colors truncate">
                                {item.title}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {item.description}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 ml-2">
                            <span className="text-[9px] font-bold text-slate-400 uppercase bg-slate-100 px-1.5 py-0.5 rounded">
                              {item.category}
                            </span>
                            <ArrowRight size={13} className="text-slate-300 group-hover:text-[#061E8A] transition-colors" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Section 2: Staff & Doctors */}
              {searchResults.staff.length > 0 && (
                <div className="pt-2">
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Staff & Doctors</span>
                    <span className="text-[9px] bg-blue-50 text-blue-700 px-1.5 py-0.2 rounded font-bold">{searchResults.staff.length}</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {searchResults.staff.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => handleSelectResult(s.path)}
                        className="flex items-center justify-between p-2.5 hover:bg-blue-50/50 rounded-xl cursor-pointer transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-[#061E8A]/10 text-[#061E8A] font-black text-xs flex items-center justify-center shrink-0">
                            {s.title.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-[#061E8A] transition-colors truncate">
                              {s.title}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate font-medium">
                              {s.subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="text-[9px] font-bold text-[#061E8A] bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded uppercase">
                            {s.code}
                          </span>
                          <ArrowRight size={13} className="text-slate-300 group-hover:text-[#061E8A] transition-colors" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 3: Medicines Catalog */}
              {searchResults.medicines.length > 0 && (
                <div className="pt-2">
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Medicines Catalog</span>
                    <span className="text-[9px] bg-emerald-50 text-emerald-700 px-1.5 py-0.2 rounded font-bold">{searchResults.medicines.length}</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {searchResults.medicines.map((m) => (
                      <div
                        key={m.id}
                        onClick={() => handleSelectResult(m.path)}
                        className="flex items-center justify-between p-2.5 hover:bg-emerald-50/40 rounded-xl cursor-pointer transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <Pill size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-emerald-700 transition-colors truncate">
                              {m.title}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate font-medium">
                              {m.subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded">
                            {m.badge}
                          </span>
                          <ArrowRight size={13} className="text-slate-300 group-hover:text-emerald-600 transition-colors" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 4: Inventory Items */}
              {searchResults.inventory.length > 0 && (
                <div className="pt-2">
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Inventory & Warehouse Items</span>
                    <span className="text-[9px] bg-teal-50 text-teal-700 px-1.5 py-0.2 rounded font-bold">{searchResults.inventory.length}</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {searchResults.inventory.map((it) => (
                      <div
                        key={it.id}
                        onClick={() => handleSelectResult(it.path)}
                        className="flex items-center justify-between p-2.5 hover:bg-teal-50/40 rounded-xl cursor-pointer transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                            <Package size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-teal-700 transition-colors truncate">
                              {it.title}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate font-medium">
                              {it.subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="text-[9px] font-bold text-teal-700 bg-teal-50 border border-teal-100 px-1.5 py-0.5 rounded">
                            {it.badge}
                          </span>
                          <ArrowRight size={13} className="text-slate-300 group-hover:text-teal-600 transition-colors" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 5: Wards & Departments */}
              {searchResults.wards.length > 0 && (
                <div className="pt-2">
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Wards & Departments</span>
                    <span className="text-[9px] bg-purple-50 text-purple-700 px-1.5 py-0.2 rounded font-bold">{searchResults.wards.length}</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {searchResults.wards.map((w) => (
                      <div
                        key={w.id}
                        onClick={() => handleSelectResult(w.path)}
                        className="flex items-center justify-between p-2.5 hover:bg-purple-50/40 rounded-xl cursor-pointer transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                            <BedDouble size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-purple-700 transition-colors truncate">
                              {w.title}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate font-medium">
                              {w.subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="text-[9px] font-bold text-purple-700 bg-purple-50 border border-purple-100 px-1.5 py-0.5 rounded">
                            {w.badge}
                          </span>
                          <ArrowRight size={13} className="text-slate-300 group-hover:text-purple-600 transition-colors" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 6: Billing Invoices */}
              {searchResults.invoices.length > 0 && (
                <div className="pt-2">
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Billing Invoices</span>
                    <span className="text-[9px] bg-amber-50 text-amber-700 px-1.5 py-0.2 rounded font-bold">{searchResults.invoices.length}</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {searchResults.invoices.map((inv) => (
                      <div
                        key={inv.id}
                        onClick={() => handleSelectResult(inv.path)}
                        className="flex items-center justify-between p-2.5 hover:bg-amber-50/40 rounded-xl cursor-pointer transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                            <Receipt size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-amber-700 transition-colors truncate">
                              {inv.title}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate font-medium">
                              {inv.subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded">
                            {inv.badge}
                          </span>
                          <ArrowRight size={13} className="text-slate-300 group-hover:text-amber-600 transition-colors" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 7: Insurance Claims */}
              {searchResults.claims.length > 0 && (
                <div className="pt-2">
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Insurance Claims</span>
                    <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.2 rounded font-bold">{searchResults.claims.length}</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {searchResults.claims.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => handleSelectResult(c.path)}
                        className="flex items-center justify-between p-2.5 hover:bg-indigo-50/40 rounded-xl cursor-pointer transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                            <ShieldCheck size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-indigo-700 transition-colors truncate">
                              {c.title}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate font-medium">
                              {c.subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded">
                            {c.badge}
                          </span>
                          <ArrowRight size={13} className="text-slate-300 group-hover:text-indigo-600 transition-colors" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 8: Blood Bank */}
              {searchResults.blood.length > 0 && (
                <div className="pt-2">
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Blood Bank Units</span>
                    <span className="text-[9px] bg-rose-50 text-rose-700 px-1.5 py-0.2 rounded font-bold">{searchResults.blood.length}</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {searchResults.blood.map((b) => (
                      <div
                        key={b.id}
                        onClick={() => handleSelectResult(b.path)}
                        className="flex items-center justify-between p-2.5 hover:bg-rose-50/40 rounded-xl cursor-pointer transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                            <Droplet size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-rose-700 transition-colors truncate">
                              {b.title}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate font-medium">
                              {b.subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="text-[9px] font-bold text-rose-700 bg-rose-50 border border-rose-100 px-1.5 py-0.5 rounded">
                            {b.badge}
                          </span>
                          <ArrowRight size={13} className="text-slate-300 group-hover:text-rose-600 transition-colors" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 9: Assets & Machinery */}
              {searchResults.assets.length > 0 && (
                <div className="pt-2">
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Hospital Assets & Machinery</span>
                    <span className="text-[9px] bg-sky-50 text-sky-700 px-1.5 py-0.2 rounded font-bold">{searchResults.assets.length}</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {searchResults.assets.map((a) => (
                      <div
                        key={a.id}
                        onClick={() => handleSelectResult(a.path)}
                        className="flex items-center justify-between p-2.5 hover:bg-sky-50/40 rounded-xl cursor-pointer transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                            <HardDrive size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-sky-700 transition-colors truncate">
                              {a.title}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate font-medium">
                              {a.subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="text-[9px] font-bold text-sky-700 bg-sky-50 border border-sky-100 px-1.5 py-0.5 rounded">
                            {a.badge}
                          </span>
                          <ArrowRight size={13} className="text-slate-300 group-hover:text-sky-600 transition-colors" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 10: Disposal Management */}
              {searchResults.disposals.length > 0 && (
                <div className="pt-2">
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Disposal Management Audit</span>
                    <span className="text-[9px] bg-red-50 text-red-700 px-1.5 py-0.2 rounded font-bold">{searchResults.disposals.length}</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {searchResults.disposals.map((d) => (
                      <div
                        key={d.id}
                        onClick={() => handleSelectResult(d.path)}
                        className="flex items-center justify-between p-2.5 hover:bg-red-50/40 rounded-xl cursor-pointer transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                            <Trash2 size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-800 group-hover:text-red-700 transition-colors truncate">
                              {d.title}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate font-medium">
                              {d.subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="text-[9px] font-bold text-red-700 bg-red-50 border border-red-100 px-1.5 py-0.5 rounded">
                            {d.badge}
                          </span>
                          <ArrowRight size={13} className="text-slate-300 group-hover:text-red-600 transition-colors" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>

            {/* Dropdown Footer */}
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
              <span>Press <kbd className="px-1 py-0.5 bg-white border border-slate-200 rounded font-semibold text-slate-600">Esc</kbd> to close</span>
              <span>Click record or module to navigate</span>
            </div>

          </div>
        )}
      </div>

      {/* Right: Actions (Notification & User Profile Dropdown) */}
      <div className="flex items-center gap-4 pr-[30px]">
        
        {/* Notification Bell */}
        <div className="relative" ref={notifDropdownRef}>
          <button 
            type="button"
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            className={`p-2.5 rounded-xl transition-all relative cursor-pointer ${
              showNotifDropdown ? "bg-slate-50 text-[#061E8A]" : "hover:bg-slate-50 text-gray-500 hover:text-gray-800"
            }`}
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-black flex items-center justify-center rounded-full border-2 border-white shadow-sm animate-pulse z-10">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifDropdown && (
            <div className="absolute right-0 mt-2.5 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="p-4 bg-slate-50 border-b border-gray-100 flex justify-between items-center text-left">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-xs text-[#061E8A] uppercase tracking-wider">Notifications</h3>
                  {unreadCount > 0 && (
                    <span className="text-[9px] font-black bg-red-500 text-white px-2 py-0.5 rounded-full">
                      {unreadCount} New
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-[10px] font-bold text-[#061E8A] hover:text-blue-800 hover:underline flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <CheckCheck size={13} />
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-gray-50 text-left">
                {notifications.filter(n => !n.read).length === 0 ? (
                  <div className="p-8 text-center text-gray-400 text-xs font-semibold">No notifications yet</div>
                ) : (
                  notifications.filter(n => !n.read).map((n) => (
                    <div 
                      key={n.id} 
                      className={`p-4 transition-colors flex gap-3 cursor-pointer ${!n.read ? "bg-[#061E8A]/5 hover:bg-[#061E8A]/10" : "hover:bg-slate-50"}`}
                      onClick={async () => {
                        if (!n.read) await handleMarkRead(n.id);
                        setShowNotifDropdown(false);
                        const titleLower = (n.title || "").toLowerCase();
                        const msgLower = (n.message || "").toLowerCase();
                        const isBloodRequest = n.type === "BLOOD_REQUEST" || titleLower.includes("blood") || msgLower.includes("blood");
                        const isStockRequest = n.type === "STOCK_REQUEST" || titleLower.includes("stock") || msgLower.includes("stock") || (!isBloodRequest && (titleLower.includes("request") || msgLower.includes("request")));
                        if (isBloodRequest) {
                          navigate("/admin/blood-bank");
                        } else if (isStockRequest) {
                          navigate("/admin/inventory-control/pending-requests");
                        } else if (titleLower.includes("medicine") || msgLower.includes("medicine")) {
                          navigate("/admin/inventory-control/reports-analytics");
                        }
                      }}
                    >
                      <div className="mt-1">
                        {n.type === "FIRST_LOGIN" ? (
                          <CheckCircle className="text-green-500" size={15} />
                        ) : n.type === "BLOOD_REQUEST" || (n.title || "").toLowerCase().includes("blood") ? (
                          <Droplet className="text-red-500" size={15} />
                        ) : (
                          <Info className="text-[#061E8A]" size={15} />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className={`text-xs leading-tight ${!n.read ? "font-bold text-gray-900" : "text-gray-600"}`}>{n.title}</p>
                        <p className="text-[10px] text-gray-500 mt-1 leading-snug">{n.message}</p>
                        <p className="text-[9px] text-gray-400 mt-2 font-medium">
                          {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Vertical Separator */}
        <div className="w-px h-6 bg-gray-150"></div>

        {/* User Profile Widget (Figma Style) */}
        <div className="relative" ref={userDropdownRef}>
          <button 
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center gap-3 p-1.5 hover:bg-slate-50 rounded-xl transition-all cursor-pointer text-left"
          >
            {/* Avatar image/initials */}
            <div className="w-9 h-9 rounded-full bg-[#061E8A] text-white flex items-center justify-center font-bold text-xs shadow-sm shadow-[#061E8A]/10">
              {userFullName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
            </div>
            
            {/* Name and Role */}
            <div className="hidden sm:flex flex-col">
              <span className="text-xs font-bold text-gray-800 leading-tight">{userFullName}</span>
              <span className="text-[9px] font-semibold text-gray-400 mt-0.5">{userRole}</span>
            </div>
            <ChevronDown size={14} className="text-gray-400 hidden sm:block" />
          </button>

          {/* User Profile Dropdown Menu */}
          {showUserDropdown && (
            <div className="absolute right-0 mt-2.5 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 p-2 animate-in fade-in slide-in-from-top-2 duration-200 text-left">
              <div className="px-3 py-2 border-b border-gray-50 mb-1">
                <p className="text-xs font-bold text-gray-800">{userFullName}</p>
                <p className="text-[9px] text-gray-400">{userRole}</p>
              </div>

              <button
                onClick={() => {
                  setShowUserDropdown(false);
                  navigate("/admin/settings/security");
                }}
                className="flex items-center gap-2.5 w-full px-3 py-2 text-xs text-gray-700 hover:bg-slate-50 rounded-lg transition-all font-semibold cursor-pointer"
              >
                <User size={14} className="text-gray-400" />
                <span>Security Settings</span>
              </button>
              <div className="h-px bg-gray-50 my-1"></div>
              <button
                onClick={() => {
                  setShowUserDropdown(false);
                  handleLogout();
                }}
                className="flex items-center gap-2.5 w-full px-3 py-2 text-xs text-red-500 hover:bg-red-50 rounded-lg transition-all font-bold cursor-pointer"
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>

      </div>

    </nav>
  );
};

export default AdminNavbar;
