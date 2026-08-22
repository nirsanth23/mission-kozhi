import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNavigate, Link } from "react-router-dom";
import customSwal from "../../../utils/customSwal.js";
import { getAllInventoryItems, deleteInventoryItem, updateInventoryItem, getDepartments, getAdminInventoryMedicines, createAdminInventoryMedicine, updateAdminInventoryMedicine, deleteAdminInventoryMedicine, transferAdminInventoryMedicineToPharmacy, createStockMovement, createDirectTransfer, getPendingNurseSupplyRequests, getStockMovements } from "../../../services/adminService";
import AdminConfirmModal from "../components/AdminConfirmModal";
import Breadcrumbs from "../components/Breadcrumbs";

import { useMedicines } from "../../pharmacist/context/MedicineContext";
import InventoryItemDetails from "./InventoryItemDetails";
import EditInventoryModal from "./EditInventoryModal";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  AlertCircle,
  AlertTriangle,
  Plus,
  Pill,
  Eye,
  Edit2,
  Trash2,
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Activity,
  Boxes,
  Truck,
  Droplet,
  Clock,
  Wind,
  HardDrive,
  Zap,
  ArrowLeft,
  DollarSign,
  Tag,
  Info,
  X,
  FileText,
  Calendar,
  ShoppingCart
} from "lucide-react";

const FALLBACK_DEPARTMENTS = [
  "Pharmacy"
];

const getTransferMovementType = (category) => (
  String(category || "").trim().toLowerCase() === "equipment" ? "XFER" : "OUT"
);

const buildInventoryTransferPayload = (item, stock, status) => ({
  name: item.name,
  sku: item.sku,
  category: item.category,
  batchId: item.batchId,
  stock,
  unit: item.unit,
  cost: item.cost,
  status,
  storageLocation: item.storageLocation,
  expirationDate: item.expirationDate,
  supplier: item.supplier
});

export default function InventoryControl() {
  const [activeTab, setActiveTab] = useState("All Items");
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const tabs = ["All Items", "Consumables", "Equipment", "Medicines", "Pharmacy"];

  const navigate = useNavigate();


  const { fetchMedicines, updateMedicine, fetchActiveSuppliers, medicines } = useMedicines();
  const [inventoryItems, setInventoryItems] = useState([]);
  const [adminMedicines, setAdminMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState([]);
  const [activeSuppliers, setActiveSuppliers] = useState([]);
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [movementTab, setMovementTab] = useState("All Items");
  const [viewingItem, setViewingItem] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [movementForm, setMovementForm] = useState({
    itemId: "",
    toDepartment: "",
    quantity: 1
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [stockMovementsCount, setStockMovementsCount] = useState(0);

  useEffect(() => {
    let active = true;
    if (fetchActiveSuppliers) {
      fetchActiveSuppliers()
        .then((data) => {
          if (active) setActiveSuppliers(data);
        })
        .catch((err) => console.error("Failed to load active suppliers:", err));
    }
    return () => {
      active = false;
    };
  }, [fetchActiveSuppliers]);

  const loadDepartments = async () => {
    try {
      const data = await getDepartments();
      if (Array.isArray(data) && data.length > 0) {
        let fetchedDepts = data.map(d => d.name || d)
          .filter(name => name !== "Pharmacist" && name !== "General Ward" && name !== "General Medicine");
        if (!fetchedDepts.includes("Pharmacy")) fetchedDepts.unshift("Pharmacy");
        setDepartments(fetchedDepts);
      } else {
        setDepartments(FALLBACK_DEPARTMENTS);
      }
    } catch (err) {
      console.warn("Failed to fetch departments from server, using fallback list:", err);
      setDepartments(FALLBACK_DEPARTMENTS);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const combinedMovementItems = useMemo(() => {
    const list = [];
    const addedNames = new Set();

    (inventoryItems || []).forEach(item => {
      const cat = item.category || "Consumables";
      list.push({
        id: String(item.id),
        source: "inventory",
        name: item.name,
        category: cat,
        stock: Number(item.stock) || 0,
        unit: item.unit || "Units",
        sku: item.sku || `SKU-${item.id}`,
        batchNo: item.batchId || (item.sku ? `${item.sku}-B1` : "N/A"),
        rawItem: item
      });
      addedNames.add(item.name.toLowerCase().trim());
    });

    (adminMedicines || []).forEach(med => {
      if (!addedNames.has(med.name?.toLowerCase()?.trim())) {
        const activeStock = Number(med.activeStock ?? med.stock ?? 0);
        list.push({
          id: `med-${med.id}`,
          originalMedId: med.id,
          source: "medicine",
          name: med.name,
          category: "Pharmacy",
          stock: activeStock,
          unit: med.dosageForm || "Units",
          sku: med.sku || `MED-${med.id}`,
          batchNo: med.batchId || med.vendorBatchId || (med.sku ? `${med.sku}-B1` : "N/A"),
          rawItem: med
        });
      }
    });

    return list;
  }, [inventoryItems, adminMedicines]);

  const filteredMovementItems = useMemo(() => {
    if (movementTab === "All Items") return combinedMovementItems;
    return combinedMovementItems.filter(item => item.category === movementTab);
  }, [combinedMovementItems, movementTab]);

  const selectedMovementItem = useMemo(() => {
    return combinedMovementItems.find(i => String(i.id) === String(movementForm.itemId));
  }, [combinedMovementItems, movementForm.itemId]);

  const effectiveMovementCategory = useMemo(() => {
    if (selectedMovementItem?.category) return selectedMovementItem.category;
    if (movementTab && movementTab !== "All Items") return movementTab;
    return "";
  }, [selectedMovementItem, movementTab]);

  const availableTransferDepartments = useMemo(() => {
    if (
      effectiveMovementCategory === "Equipment" ||
      effectiveMovementCategory === "Consumables" ||
      movementTab === "Equipment" ||
      movementTab === "Consumables"
    ) {
      return departments.filter(d => d !== "Pharmacy" && d !== "Pharmacist");
    }
    return departments;
  }, [departments, effectiveMovementCategory, movementTab]);

  const handleOpenMovementModal = (selectedItem = null) => {
    const initialTab = selectedItem ? (selectedItem.category === "Pharmacy" ? "Medicines" : selectedItem.category || "All Items") : "All Items";
    setMovementTab(initialTab);
    const defaultItem = selectedItem ? String(selectedItem.id) : (combinedMovementItems[0]?.id || "");
    const itemObj = selectedItem || combinedMovementItems[0];
    const isEquipmentOrConsumable = itemObj?.category === "Equipment" || itemObj?.category === "Consumables" || initialTab === "Equipment" || initialTab === "Consumables";
    const validDepts = isEquipmentOrConsumable ? departments.filter(d => d !== "Pharmacy" && d !== "Pharmacist") : departments;

    setMovementForm({
      itemId: defaultItem,
      toDepartment: validDepts[0] || "",
      quantity: 1
    });
    setIsMovementModalOpen(true);
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    const { itemId, toDepartment, quantity } = movementForm;
    if (!itemId || !toDepartment || !quantity) {
      customSwal.error("Please fill in all the details for stock transfer.");
      return;
    }

    const selectedItem = combinedMovementItems.find(item => item.id === itemId);
    if (!selectedItem) {
      customSwal.error("Selected inventory item not found.");
      return;
    }

    const qtyNum = Number(quantity);
    if (qtyNum <= 0) {
      customSwal.error("Transfer quantity must be greater than zero.");
      return;
    }

    if (qtyNum > selectedItem.stock) {
      customSwal.error(`Cannot transfer ${qtyNum} units. Only ${selectedItem.stock} units of "${selectedItem.name}" are available.`);
      return;
    }

    try {
      const isWardTransfer = toDepartment && toDepartment !== "Pharmacy" && toDepartment !== "Pharmacist";

      if (isWardTransfer) {
        // Atomic transfer on the backend (deducts admin stock, adds nurse stock, logs movement)
        if (selectedItem.source !== "inventory" || !selectedItem.rawItem?.id) {
          throw new Error("Only inventory equipment and consumables can be transferred to nurse units.");
        }
        const targetItemId = Number(selectedItem.rawItem.id);
        await createDirectTransfer(targetItemId, selectedItem.name, qtyNum, toDepartment);
        setInventoryItems(prev => prev.map(item => (
          String(item.id) === String(selectedItem.rawItem.id)
            ? { ...item, stock: Math.max(0, (Number(item.stock) || 0) - qtyNum) }
            : item
        )));
      } else {
        // Standard pharmacy transfer
        const updatedStock = selectedItem.stock - qtyNum;
        const newStatus = updatedStock === 0 ? "CRITICAL" : (updatedStock < 100 ? "LOW STOCK" : "Active");

        if (selectedItem.rawItem?.isAdminMed) {
          await transferAdminInventoryMedicineToPharmacy(selectedItem.rawItem.rawId, qtyNum, "Admin (Stock Transfer)");
        } else if (selectedItem.source === "inventory") {
          await updateInventoryItem(selectedItem.rawItem.id, {
            ...buildInventoryTransferPayload(selectedItem.rawItem, updatedStock, newStatus)
          });
          
          // Log central StockMovement record for general inventory items
          const now = new Date();
          const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          const movementEntry = {
            dateTime: formattedDate,
            item: selectedItem.name,
            category: selectedItem.category || "Consumables",
            batchNo: selectedItem.batchNo || selectedItem.rawItem?.batchId || (selectedItem.sku ? `${selectedItem.sku}-B1` : "N/A"),
            type: getTransferMovementType(selectedItem.category),
            qty: -Math.abs(qtyNum),
            sourceTarget: `${toDepartment || "Pharmacy"}`,
            user: "Admin (Stock Transfer)"
          };

          try {
            await createStockMovement(movementEntry);
          } catch (e) {
            console.error("Failed to log movement to database:", e);
          }

          try {
            const savedMovements = localStorage.getItem("hms_stock_movements");
            const movementList = savedMovements ? JSON.parse(savedMovements) : [];
            localStorage.setItem("hms_stock_movements", JSON.stringify([movementEntry, ...movementList]));
          } catch (e) {
            console.error("Failed to save local stock movement:", e);
          }
        } else if (selectedItem.source === "medicine") {
          await updateMedicine(selectedItem.originalMedId, {
            ...selectedItem.rawItem,
            stock: updatedStock
          });
        }

        window.dispatchEvent(new Event("stock_movements_updated"));

        // Create notification in pharmacist portal for received stock
        const isPharmacyTarget = !toDepartment || toDepartment === "Pharmacy" || toDepartment === "Pharmacist";
        if (isPharmacyTarget) {
          try {
            const savedApproved = localStorage.getItem("hms_approved_notifications");
            const approvedList = savedApproved ? JSON.parse(savedApproved) : [];
            const pharmacyMatch = (medicines || []).find(m =>
              (selectedItem.rawItem?.sku && m.sku === selectedItem.rawItem.sku) ||
              (selectedItem.name && m.name?.toLowerCase().trim() === selectedItem.name?.toLowerCase().trim()) ||
              (selectedItem.originalMedId && String(m.id) === String(selectedItem.originalMedId))
            );
            const targetMedId = pharmacyMatch?.id || selectedItem.originalMedId || (selectedItem.source === "medicine" ? selectedItem.id : null);
            const newNotif = {
              id: `admin-transfer-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              type: "approved-stock",
              department: "Pharmacy",
              severity: "success",
              title: "Stock Received from Admin",
              message: `Admin transferred ${qtyNum} units of "${selectedItem.name}" to Pharmacy. Stocks dispatched to inventory.`,
              medicineName: selectedItem.name,
              item: selectedItem.name,
              medicineId: targetMedId,
              route: targetMedId ? `/medicines/${targetMedId}` : "/inventory",
              firstSeenAt: Date.now()
            };
            localStorage.setItem("hms_approved_notifications", JSON.stringify([newNotif, ...approvedList]));
            window.dispatchEvent(new Event("storage"));
            window.dispatchEvent(new Event("hms_notification_added"));
            window.dispatchEvent(new Event("pharmacist-notifications-sync"));
          } catch (e) {
            console.error("Failed to save pharmacist notification:", e);
          }
        }
      }

      await customSwal.fire({
        icon: "success",
        title: "Stock Dispatched Successfully!",
        html: `Transferred <b class="text-slate-800 font-extrabold">${qtyNum} units</b> of <b class="text-slate-800 font-extrabold">${selectedItem.name}</b> to <b class="text-slate-800 font-extrabold">${toDepartment}</b>.`,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: false
      });

      setIsMovementModalOpen(false);
      loadInventory();
      fetchMedicines?.();
    } catch (err) {
      console.error("Failed to perform stock transfer:", err);
      customSwal.error("An error occurred while trying to process the stock transfer.");
    }
  };

  const loadInventory = async () => {
    try {
      setLoading(true);
      const [data, adminMeds] = await Promise.all([
        getAllInventoryItems().catch(() => []),
        getAdminInventoryMedicines().catch(() => [])
      ]);

      const mappedItems = (data || []).map(item => {
        const stockVal = Number(item.stock);
        const isLow = stockVal < 100;
        const calculatedStatus = stockVal === 0 ? "CRITICAL" : (stockVal < 100 ? "LOW STOCK" : "Active");
        let colorCls = calculatedStatus === "CRITICAL" ? "bg-[#E57373]" : (calculatedStatus === "LOW STOCK" ? "bg-orange-500" : "bg-[#4FC3F7]");
        return {
          ...item,
          status: calculatedStatus,
          isLow,
          progress: stockVal < 100 ? `w-[${stockVal}%]` : "w-[100%]",
          color: colorCls
        };
      });

      const mappedMeds = (adminMeds || []).map(med => {
        const stockVal = Number(med.stock || 0);
        const isLow = stockVal < 100;
        const calculatedStatus = stockVal === 0 ? "CRITICAL" : (stockVal < 100 ? "LOW STOCK" : "Active");
        let colorCls = calculatedStatus === "CRITICAL" ? "bg-[#E57373]" : (calculatedStatus === "LOW STOCK" ? "bg-orange-500" : "bg-[#4FC3F7]");
        return {
          ...med,
          id: `admin-med-${med.id}`,
          rawId: med.id,
          category: "Medicines",
          cost: med.price ? Number(med.price) : 0,
          status: calculatedStatus,
          isLow,
          progress: stockVal < 100 ? `w-[${stockVal}%]` : "w-[100%]",
          color: colorCls,
          isAdminMed: true
        };
      });

      setAdminMedicines(mappedMeds);
      setInventoryItems([...mappedItems, ...mappedMeds]);
    } catch (err) {
      console.error("Failed to load inventory:", err);
      customSwal.error("Failed to fetch inventory from the server.");
    } finally {
      setLoading(false);
    }
  };

  const loadLiveStats = async () => {
    // 1. Live Pending Requests (Database nurse requests + localStorage pharmacy requests)
    let dbReqCount = 0;
    let localReqCount = 0;
    try {
      const dbRequests = await getPendingNurseSupplyRequests();
      if (Array.isArray(dbRequests)) {
        dbReqCount = dbRequests.length;
      }
    } catch (e) {}

    try {
      const saved = localStorage.getItem("hms_pending_requests");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          localReqCount = parsed.filter(
            (r) => !r.isDbRequest && r.id !== "PR-9023" && r.id !== "PR-9024"
          ).length;
        }
      }
    } catch (e) {}

    setPendingRequestsCount(dbReqCount + localReqCount);

    // 2. Live Stock Movements
    let dbMovementsCount = 0;
    let localMovements = [];
    try {
      const dbMovements = await getStockMovements();
      if (Array.isArray(dbMovements)) {
        dbMovementsCount = dbMovements.length;
      }
    } catch (e) {}

    try {
      const savedMovements = localStorage.getItem("hms_stock_movements");
      if (savedMovements) {
        localMovements = JSON.parse(savedMovements);
      }
    } catch (e) {}

    setStockMovementsCount(Math.max(dbMovementsCount, localMovements.length));
  };

  useEffect(() => {
    loadInventory();
    loadLiveStats();
    fetchMedicines?.().catch(err => console.error("Failed to load medicines:", err));

    const handleSync = () => {
      loadLiveStats();
    };

    const interval = setInterval(() => {
      loadLiveStats();
    }, 4000);

    window.addEventListener("storage", handleSync);
    window.addEventListener("hms_request_updated", handleSync);
    window.addEventListener("stock_movements_updated", handleSync);
    window.addEventListener("admin_notifications_updated", handleSync);
    window.addEventListener("pharmacist-notifications-sync", handleSync);
    window.addEventListener("focus", handleSync);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadLiveStats();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("hms_request_updated", handleSync);
      window.removeEventListener("stock_movements_updated", handleSync);
      window.removeEventListener("admin_notifications_updated", handleSync);
      window.removeEventListener("pharmacist-notifications-sync", handleSync);
      window.removeEventListener("focus", handleSync);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchMedicines]);

  const uniqueCategories = useMemo(() => {
    const cats = new Set(["Consumables", "Equipment", "Medicines"]);
    inventoryItems.forEach(item => {
      if (item.category && item.category.trim().toLowerCase() !== "pharmacy") {
        cats.add(item.category.trim());
      }
    });
    return Array.from(cats);
  }, [inventoryItems]);

  const filteredMedicines = useMemo(() => {
    if (activeTab !== "Pharmacy") return [];
    return (medicines || []).filter(med => {
      const name = med.name || "";
      const group = med.group || "";
      const sku = med.sku || "";
      return name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        group.toLowerCase().includes(searchQuery.toLowerCase()) ||
        sku.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [activeTab, searchQuery, medicines]);

  const handleStartEdit = (item) => {
    setEditingItem(item);
  };

  const lowStockCount = useMemo(() => {
    return inventoryItems.filter(item => item.stock < 100).length;
  }, [inventoryItems]);

  const handleDeleteItem = (id, name) => {
    const itemToDelete = inventoryItems.find(item => item.id === id);
    setDeleteTarget({ id, name, itemToDelete });
  };

  const confirmDeleteAction = async (reason) => {
    if (!deleteTarget) return;
    const { id, name, itemToDelete } = deleteTarget;
    setDeleteTarget(null);

    try {
      if (itemToDelete?.isAdminMed) {
        await deleteAdminInventoryMedicine(itemToDelete.rawId || id, reason);
      } else {
        await deleteInventoryItem(id, reason);
      }
      setInventoryItems(prev => prev.filter(item => item.id !== id));
      if (viewingItem && viewingItem.id === id) {
        setViewingItem(null);
      }
      customSwal.success(`Item "${name}" removed from records.`);
    } catch (err) {
      console.error("Failed to delete item:", err);
      customSwal.error("Failed to remove the item from the server.");
    }
  };

  const filteredItems = useMemo(() => {
    return inventoryItems.filter(item => {
      const matchesTab = activeTab === "All Items" ||
        ((activeTab === "Medicines" || activeTab === "Medicine") ? Boolean(item.isAdminMed) : (item.category === activeTab && !item.isAdminMed));
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.batchId && item.batchId.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.sku && item.sku.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesTab && matchesSearch;
    });
  }, [activeTab, searchQuery, inventoryItems]);

  const activeDataset = useMemo(() => {
    return activeTab === "Pharmacy" ? filteredMedicines : filteredItems;
  }, [activeTab, filteredMedicines, filteredItems]);

  const totalPages = Math.max(1, Math.ceil(activeDataset.length / rowsPerPage));
  const paginatedDataset = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return activeDataset.slice(start, start + rowsPerPage);
  }, [activeDataset, currentPage, rowsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery]);

  // PDF Report Generator for Inventory Control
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
      doc.text("HOSPITAL INVENTORY & STOCK CONTROL REPORT", 36, 64);

      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.setFont("helvetica", "normal");
      doc.text(`Generated on: ${now.toLocaleString("en-GB")}   |   Category Tab: ${activeTab}   |   Search Filter: ${searchQuery ? `"${searchQuery}"` : "None"}   |   Total Listed Items: ${activeDataset.length}`, 36, 80);

      // Summary Info Card
      doc.setFillColor(243, 246, 250);
      doc.roundedRect(36, 92, pageWidth - 72, 44, 4, 4, "F");

      doc.setFontSize(8.5);
      doc.setTextColor(6, 30, 138);
      doc.setFont("helvetica", "bold");
      doc.text("Total Items Listed:", 52, 110);
      doc.text("Low / Critical Stock:", 220, 110);
      doc.text("Total Quantity:", 410, 110);
      doc.text("Total Valuation:", 600, 110);

      const totalQty = activeDataset.reduce((sum, item) => sum + Number(item.activeStock ?? item.stock ?? item.quantity ?? 0), 0);
      const lowStockCount = activeDataset.filter(item => {
        const stk = Number(item.activeStock ?? item.stock ?? item.quantity ?? 0);
        return stk < (item.minStock || 50);
      }).length;
      const totalVal = activeDataset.reduce((sum, item) => {
        const stk = Number(item.activeStock ?? item.stock ?? item.quantity ?? 0);
        const cost = parseFloat(item.cost ?? item.unitCost ?? item.price ?? 0) || 0;
        return sum + (stk * cost);
      }, 0);

      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.setFont("helvetica", "bold");
      doc.text(`${activeDataset.length}`, 52, 126);
      doc.text(`${lowStockCount} Items`, 220, 126);
      doc.text(`${totalQty.toLocaleString()}`, 410, 126);
      doc.text(`Rs ${totalVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 600, 126);

      const tableHeaders = [
        ["Item Code / SKU", "Item Name", "Category", "Batch No", "Current Stock", "Unit Cost", "Total Value", "Status"]
      ];

      const tableRows = activeDataset.map((item) => {
        const stock = Number(item.activeStock ?? item.stock ?? item.quantity ?? 0);
        const cost = parseFloat(item.cost ?? item.unitCost ?? item.price ?? 0) || 0;
        const totalLineVal = stock * cost;
        const sku = item.sku || item.itemCode || (item.id ? `ITEM-${item.id}` : "-");
        const category = item.group || item.category || (item.isAdminMed ? "Medicines" : "General");
        const batchNo = item.vendorBatchId || item.batchId || item.batchNo || "-";
        const isLow = stock < (item.minStock || 50);
        const status = stock === 0 ? "CRITICAL" : (isLow ? "LOW STOCK" : "ACTIVE");

        return [
          sku,
          item.name || "-",
          category,
          batchNo,
          `${stock} ${item.unit || item.dosageForm || "Units"}`,
          `Rs ${cost.toFixed(2)}`,
          `Rs ${totalLineVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
          status
        ];
      });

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
          0: { cellWidth: 80 },
          1: { cellWidth: 150 },
          2: { cellWidth: 95 },
          3: { cellWidth: 85 },
          4: { cellWidth: 85 },
          5: { cellWidth: 75 },
          6: { cellWidth: 85 },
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
            "Healing Nest Care — Confidential Hospital Inventory Control Report",
            36,
            pageHeight - 20
          );
        }
      });

      doc.save(`Inventory_Report_${activeTab.replace(/\s+/g, "_")}_${now.toISOString().split("T")[0]}.pdf`);
      customSwal.success("PDF Downloaded", "Successfully downloaded the Inventory Control report.");
    } catch (err) {
      console.error("Failed to generate PDF:", err);
      customSwal.error("Export Failed", "Could not generate Inventory report.");
    }
  };

  if (editingItem) {
    return (
      <EditInventoryModal
        editingItem={editingItem}
        setEditingItem={setEditingItem}
        activeSuppliers={activeSuppliers}
        uniqueCategories={uniqueCategories}
        onSave={(updatedData) => {
          setInventoryItems(prev => prev.map(item => item.id === editingItem.id ? updatedData : item));
          if (viewingItem && viewingItem.id === editingItem.id) {
            setViewingItem(updatedData);
          }
          loadInventory();
        }}
      />
    );
  }

  if (viewingItem) {
    return (
      <InventoryItemDetails
        viewingItem={viewingItem}
        setViewingItem={setViewingItem}
        handleStartEdit={handleStartEdit}
        handleDeleteItem={handleDeleteItem}
        onUpdate={(updatedData) => {
          setInventoryItems(prev => prev.map(item => item.id === updatedData.id ? updatedData : item));
          loadInventory();
        }}
      />
    );
  }

  return (
    <>
      <div className="space-y-6 animate-in fade-in duration-300 p-6 font-sans">

      {/* Title Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Breadcrumbs
            items={[
              { label: "Inventory", to: "/admin/inventory-control" },
              { label: "Inventory Control" }
            ]}
          />
          <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight">Inventory Control Module</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenMovementModal}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 hover:border-[#061E8A] rounded-xl text-xs font-bold text-gray-700 bg-white hover:bg-slate-50 transition-all cursor-pointer"
          >
            <TrendingUp size={14} className="text-[#061E8A]" />
            <span>Stock Movement</span>
          </button>
          <Link
            to="/admin/inventory-control-add"
            className="flex items-center gap-2 px-4 py-2.5  border border-slate-300 hover:border-slate-400 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
          >
            <Plus size={14} />
            <span>Add New Inventory</span>
          </Link>
          <Link
            to="/admin/inventory-control-add-medicine"
            className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <Pill size={14} />
            <span>Add New Medicine</span>
          </Link>
        </div>
      </div>

      {/* Grid: 4 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        <InventoryStatCard
          label="Total Inventory Items"
          value={inventoryItems.length}
          trend={`${inventoryItems.length} items cataloged`}
          isBlueBorder
        />
        <InventoryStatCard
          label="Low Stock & Critical Items"
          value={lowStockCount}
          trend={`${lowStockCount} items below threshold`}
          fontColor={lowStockCount > 0 ? "text-orange-500" : undefined}
          trendColor={lowStockCount > 0 ? "text-orange-500" : undefined}
          isOrangeBorder={lowStockCount > 0}
        />
        <InventoryStatCard
          label="Stock Movements"
          value={stockMovementsCount}
          trend={`${stockMovementsCount} recorded movement${stockMovementsCount !== 1 ? "s" : ""}`}
          isBlueBorder
          onClick={() => navigate("/admin/inventory-control/reports-analytics")}
        />
        <InventoryStatCard
          label="Pending Requests"
          value={pendingRequestsCount}
          trend={`${pendingRequestsCount} request${pendingRequestsCount !== 1 ? "s" : ""} pending approval`}
          fontColor={pendingRequestsCount > 0 ? "text-orange-500" : undefined}
          trendColor={pendingRequestsCount > 0 ? "text-orange-500" : undefined}
          isOrangeBorder={pendingRequestsCount > 0}
          isBlueBorder={pendingRequestsCount === 0}
          onClick={() => navigate("/admin/inventory-control/pending-requests")}
        />
      </div>

      {/* Tabs and Controls */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mt-6">

        {/* Toolbar Header */}
        <div className="flex flex-col md:flex-row items-center justify-between px-6 py-4 gap-4 border-b border-slate-100">

          {/* Tabs with bottom border line */}
          <div className="flex items-center gap-6 overflow-x-auto w-full md:w-auto">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`text-xs font-bold pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${activeTab === tab
                  ? "border-[#061E8A] text-[#061E8A]"
                  : "border-transparent text-gray-400 hover:text-slate-800"
                  }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Search & Export Report */}
          <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
            <div className="relative w-full md:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#F3F6FA] border border-transparent rounded-xl py-1.5 pl-9 pr-4 text-xs focus:bg-white focus:border-gray-200 focus:ring-2 focus:ring-[#061E8A]/5 transition-all outline-none text-gray-700"
              />
            </div>
            <button
              type="button"
              onClick={handleExportPDF}
              disabled={activeDataset.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:border-[#061E8A] bg-white hover:bg-slate-50 text-slate-700 hover:text-[#061E8A] rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-40 whitespace-nowrap h-[32px]"
              title="Download Inventory PDF Report"
            >
              <Download size={13} className="text-[#061E8A]" />
              <span>Report</span>
            </button>
          </div>
        </div>

        {/* Inventory Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3 px-6">Item Name</th>
                <th className="py-3 px-6">Category</th>
                <th className="py-3 px-6">Current Stock</th>
                <th className="py-3 px-6">Unit Cost</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-400 font-medium bg-white">
                    Loading inventory ledger...
                  </td>
                </tr>
              ) : activeTab === "Pharmacy" ? (
                paginatedDataset.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-gray-400 font-medium bg-white">
                      No pharmacy medicines found matching the search query.
                    </td>
                  </tr>
                ) : (
                  paginatedDataset.map((medicine) => {
                    const activeStock = Number(medicine.activeStock ?? medicine.stock ?? 0);
                    const isLow = activeStock < 100;
                    const costVal = medicine.price ? parseFloat(medicine.price) : 0;
                    const status = activeStock === 0 ? "CRITICAL" : (isLow ? "LOW STOCK" : "Active");
                    const unitLabel = medicine.dosageForm || "Units";

                    const itemData = {
                      ...medicine,
                      id: `med-${medicine.id}`,
                      originalMedId: medicine.id,
                      rawId: medicine.id,
                      source: "medicine",
                      name: medicine.name,
                      category: medicine.group || "Pharmacy",
                      stock: activeStock,
                      unit: unitLabel,
                      cost: costVal,
                      status: status,
                      isLow: isLow,
                      sku: medicine.sku || `MED-${medicine.id}`,
                      batchNo: medicine.vendorBatchId || (medicine.sku ? `${medicine.sku}-B1` : "N/A"),
                      rawItem: medicine
                    };

                    return (
                      <tr key={medicine.id} className="hover:bg-slate-50/50 transition-colors bg-white">
                        <td className="py-4 px-6">
                          <p onClick={() => setViewingItem(itemData)} className="font-bold text-[#061E8A] leading-tight hover:underline cursor-pointer">{medicine.name}</p>
                          <p className="text-[10px] text-gray-400 mt-1 font-semibold">{medicine.sku || `MED-${medicine.id}`}</p>
                        </td>
                        <td className="py-4 px-6 font-semibold text-gray-450">{medicine.group || "Pharmacist Medicine"}</td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <span className={`font-bold min-w-[55px] ${isLow ? "text-[#D84B4B]" : "text-gray-700"}`}>
                              {activeStock.toString().padStart(2, "0")} {unitLabel}
                            </span>
                            <div className="w-16 bg-slate-100 rounded-full h-1 overflow-hidden hidden sm:block">
                              <div className={`${isLow ? (activeStock === 0 ? "bg-[#E57373]" : "bg-orange-500") : "bg-[#0D7A5F]"} h-full rounded-full`} style={{ width: `${Math.min(100, (activeStock / 200) * 100)}%` }}></div>
                            </div>
                            <span className={`w-1.5 h-1.5 rounded-full ${isLow ? "bg-[#D84B4B]" : "bg-transparent"}`}></span>
                          </div>
                        </td>
                        <td className="py-4 px-6 font-bold text-gray-600">Rs {costVal.toFixed(2)}</td>
                        <td className="py-4 px-6">
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wide ${status === "Active"
                            ? "bg-[#0D7A5F] text-white"
                            : status === "LOW STOCK"
                              ? "bg-orange-50 text-orange-500 border border-orange-100"
                              : "bg-[#FFEBEE] text-[#D84B4B] border border-red-100"
                            }`}>
                            {status}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center justify-center">
                            <button
                              onClick={() => setViewingItem(itemData)}
                              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-all cursor-pointer"
                              title="View Details"
                            >
                              <Eye size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )
              ) : paginatedDataset.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-400 font-medium bg-white">
                    No items found matching the selected filters.
                  </td>
                </tr>
              ) : (
                paginatedDataset.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors bg-white">
                    <td className="py-4 px-6">
                      <p onClick={() => setViewingItem(item)} className="font-bold text-[#061E8A] leading-tight hover:underline cursor-pointer">{item.name}</p>
                      <p className="text-[10px] text-gray-400 mt-1 font-semibold">{item.sku}</p>
                    </td>
                    <td className="py-4 px-6 font-semibold text-gray-450">{item.category}</td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <span className={`font-bold min-w-[55px] ${item.isLow ? "text-[#D84B4B]" : "text-gray-700"}`}>
                          {item.stock.toString().padStart(2, "0")} {item.unit}
                        </span>

                        {/* Custom visual progress bar matching Figma screenshot */}
                        <div className="w-16 bg-slate-100 rounded-full h-1 overflow-hidden hidden sm:block">
                          <div className={`${item.color} h-full rounded-full ${item.progress}`}></div>
                        </div>

                        {/* Small colored bullet to indicator */}
                        <span className={`w-1.5 h-1.5 rounded-full ${item.isLow ? "bg-[#D84B4B]" : "bg-transparent"}`}></span>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-bold text-gray-600">Rs {item.cost.toFixed(2)}</td>
                    <td className="py-4 px-6">
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wide ${item.status === "Active"
                        ? "bg-[#0D7A5F] text-white"
                        : item.status === "LOW STOCK"
                          ? "bg-orange-50 text-orange-500 border border-orange-100"
                          : "bg-[#FFEBEE] text-[#D84B4B] border border-red-100"
                        }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center justify-center gap-3">
                        <button
                          onClick={() => setViewingItem(item)}
                          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-all cursor-pointer"
                          title="View Details"
                        >
                          <Eye size={13} />
                        </button>
                        <button
                          onClick={() => handleOpenMovementModal(item)}
                          className="p-1.5 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                          title="Stock Movement"
                        >
                          <TrendingUp size={14} />
                        </button>
                        <button
                          onClick={() => handleStartEdit(item)}
                          className="p-1.5 text-gray-400 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-all cursor-pointer"
                          title="Edit item"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          onClick={() => handleDeleteItem(item.id, item.name)}
                          className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                          title="Delete item"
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
        {activeDataset.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-gray-100 bg-white gap-4 text-xs font-bold text-gray-500">
            <p className="text-[11px] text-gray-400 font-bold uppercase">
              Showing {Math.min((currentPage - 1) * rowsPerPage + 1, activeDataset.length)}-{Math.min(currentPage * rowsPerPage, activeDataset.length)} of {activeDataset.length} items across all categories
            </p>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-1.5">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  className="p-1.5 rounded-lg border border-gray-200 text-gray-600 disabled:text-gray-300 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronLeft size={13} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-bold transition-all cursor-pointer ${currentPage === page ? "bg-[#061E8A] text-white shadow-sm shadow-[#061E8A]/20" : "border border-gray-200 text-gray-600 hover:bg-slate-50"}`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                  className="p-1.5 rounded-lg border border-gray-200 text-gray-600 disabled:text-gray-300 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronRight size={13} />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span>Rows:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                  className="bg-white border border-gray-200 rounded-lg px-2 py-1 outline-none text-gray-700 font-bold cursor-pointer"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
          </div>
        )}

      </div>

      </div>

      {/* Stock Movement Modal */}
      {isMovementModalOpen && createPortal(
        <div className="fixed inset-0 bg-black/40  flex items-center justify-center z-[100] p-4 transition-all duration-300 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in duration-200 font-sans">
            {/* Modal Header */}
            <div className="bg-[#061E8A] px-6 py-4 flex justify-between items-center text-white">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-white/10 rounded-lg">
                  <TrendingUp size={18} />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm tracking-wide uppercase leading-tight">Stock Movement / Transfer</h3>
                  <p className="text-[11px] text-blue-100 font-medium">Select category and item to transfer inventory</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMovementModalOpen(false)}
                className="text-white/80 hover:text-white transition-colors text-xl font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Modal Content */}
            <form onSubmit={handleTransferSubmit} className="p-6 space-y-5">

              {/* Category Selector Tabs */}
              <div>
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">
                  1. Select Category
                </label>
                <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto custom-scrollbar">
                  {["All Items", "Medicines", "Consumables", "Equipment"].map((tab) => {
                    const count = tab === "All Items"
                      ? combinedMovementItems.length
                      : combinedMovementItems.filter(i => i.category === tab).length;
                    const isActive = movementTab === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => {
                          setMovementTab(tab);
                          const itemsForTab = tab === "All Items"
                            ? combinedMovementItems
                            : combinedMovementItems.filter(i => i.category === tab);
                          const isEquipOrConsumable = tab === "Equipment" || tab === "Consumables";
                          const validDepts = isEquipOrConsumable ? departments.filter(d => d !== "Pharmacy" && d !== "Pharmacist") : departments;

                          if (itemsForTab.length > 0) {
                            setMovementForm(p => ({
                              ...p,
                              itemId: itemsForTab[0].id,
                              toDepartment: isEquipOrConsumable && (p.toDepartment === "Pharmacy" || p.toDepartment === "Pharmacist" || !p.toDepartment) ? (validDepts[0] || "") : p.toDepartment,
                              quantity: Math.min(Number(p.quantity), itemsForTab[0].stock) || 1
                            }));
                          } else {
                            setMovementForm(p => ({
                              ...p,
                              itemId: "",
                              toDepartment: isEquipOrConsumable && (p.toDepartment === "Pharmacy" || p.toDepartment === "Pharmacist" || !p.toDepartment) ? (validDepts[0] || "") : p.toDepartment
                            }));
                          }
                        }}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${isActive
                            ? "bg-[#061E8A] text-white shadow-sm"
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                          }`}
                      >
                        <span>{tab}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isActive ? "bg-white/20 text-white" : "bg-slate-200 text-slate-600"
                          }`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Item Dropdown */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider block">
                    2. Choose Item in {movementTab}
                  </label>
                  <span className="text-[11px] font-bold text-slate-400">
                    {filteredMovementItems.length} items found
                  </span>
                </div>
                {filteredMovementItems.length === 0 ? (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs font-semibold text-slate-400">
                    No items available under "{movementTab}" category.
                  </div>
                ) : (
                  <select
                    value={movementForm.itemId}
                    onChange={(e) => {
                      const selectedId = e.target.value;
                      const selected = combinedMovementItems.find(item => item.id === selectedId);
                      const isEquipOrConsumable = selected?.category === "Equipment" || selected?.category === "Consumables";
                      const validDepts = isEquipOrConsumable ? departments.filter(d => d !== "Pharmacy" && d !== "Pharmacist") : departments;

                      setMovementForm(p => ({
                        ...p,
                        itemId: selectedId,
                        toDepartment: isEquipOrConsumable && (p.toDepartment === "Pharmacy" || p.toDepartment === "Pharmacist") ? (validDepts[0] || "") : p.toDepartment,
                        quantity: selected ? Math.min(Number(p.quantity), selected.stock) || 1 : 1
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs outline-none focus:border-[#061E8A] focus:bg-white transition-all font-bold text-slate-800 h-[42px] cursor-pointer"
                    required
                  >
                    <option value="" disabled>-- Select an item to transfer --</option>
                    {filteredMovementItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} [{item.sku}] — {item.stock} {item.unit} available
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Selected Item Detail Card */}
              {(() => {
                const selectedItem = combinedMovementItems.find(i => i.id === movementForm.itemId);
                if (!selectedItem) return null;
                return (
                  <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-3.5 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-extrabold text-blue-600 uppercase tracking-wider px-2 py-0.5 bg-blue-100/80 rounded-md">
                        {selectedItem.category}
                      </span>
                      <h4 className="font-extrabold text-xs text-slate-800 mt-1">{selectedItem.name}</h4>
                      <p className="text-[10px] font-semibold text-slate-400 mt-0.5">ID/SKU: {selectedItem.sku}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Available Stock</p>
                      <p className="text-sm font-black text-[#061E8A]">{selectedItem.stock} {selectedItem.unit}</p>
                    </div>
                  </div>
                );
              })()}

              {/* Target Department & Quantity */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">
                    3. Target Department
                  </label>
                  <select
                    value={movementForm.toDepartment}
                    onChange={(e) => setMovementForm(p => ({ ...p, toDepartment: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs outline-none focus:border-[#061E8A] focus:bg-white transition-all font-bold text-slate-800 h-[42px] cursor-pointer"
                    required
                  >
                    <option value="" disabled>-- Select Dept --</option>
                    {availableTransferDepartments.map((dept) => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">
                    4. Quantity to Transfer
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={movementForm.quantity}
                    onChange={(e) => setMovementForm(p => ({ ...p, quantity: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs outline-none focus:border-[#061E8A] focus:bg-white transition-all font-bold text-slate-800 h-[42px]"
                    required
                  />
                </div>
              </div>


              {/* Form Action Buttons */}
              <div className="flex gap-3 pt-3 border-t border-slate-100 justify-end font-sans">
                <button
                  type="button"
                  onClick={() => setIsMovementModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-200 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] text-white text-xs font-bold rounded-xl shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center gap-2"
                >
                  <TrendingUp size={14} />
                  <span>Confirm Transfer</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      <AdminConfirmModal
        open={!!deleteTarget}
        title={`Dispose Ledger Item: ${deleteTarget?.name}`}
        message={`Are you sure you want to delete "${deleteTarget?.name}" from the inventory ledger? This action will remove the record.`}
        confirmText="Confirm Disposal"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Disposal --"
        reasons={[
          { value: "Expired", label: "Expired Stock" },
          { value: "Damaged", label: "Damaged / Broken Packaging" },
          { value: "Recalled", label: "Manufacturer Recall" },
          { value: "Written Off", label: "Written Off / Waste" },
          { value: "Incorrect Entry", label: "Incorrect Entry" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={confirmDeleteAction}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}

// ─── Shared Sub-components ────────────────────────────────────────────────────

function InventoryStatCard({ label, value, trend, isBlueBorder, isRedBorder, isOrangeBorder, fontColor, trendColor, onClick }) {
  const isFontClass = fontColor && fontColor.startsWith("text-");
  const isTrendClass = trendColor && trendColor.startsWith("text-");
  const borderLeftClass = isBlueBorder
    ? "border-l-[#061E8A]"
    : isRedBorder
      ? "border-l-red-600"
      : isOrangeBorder
        ? "border-l-orange-500"
        : "border-l-transparent";

  return (
    <div
      onClick={onClick}
      className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-l-4 text-left transition-all hover:shadow-md flex flex-col justify-between min-h-[135px] ${borderLeftClass} ${onClick ? "cursor-pointer" : ""}`}
    >
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">{label}</p>
      <div className="flex items-baseline justify-between gap-2 w-full mt-auto">
        <span
          className={`text-3xl font-black leading-none ${isFontClass ? fontColor : ""}`}
          style={fontColor && !isFontClass ? { color: fontColor } : (!fontColor ? { color: "#061E8A" } : undefined)}
        >
          {value}
        </span>
      </div>
      <p
        className={`text-[10px] mt-2 font-bold leading-none ${isTrendClass ? trendColor : ""}`}
        style={trendColor && !isTrendClass ? { color: trendColor } : (!trendColor ? { color: "#64748B" } : undefined)}
      >
        {trend}
      </p>
    </div>
  );
}
