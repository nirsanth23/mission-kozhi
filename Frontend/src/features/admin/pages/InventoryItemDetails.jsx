import React, { useState, useMemo, useEffect, useRef } from "react";
import customSwal from "../../../utils/customSwal.js";
import {
  Pencil,
  ShoppingCart,
  TrendingUp,
  Calendar,
  AlertCircle,
  FileText,
  Download,
  Filter,
  DollarSign,
  PencilLine,
  Trash2,
  User,
  ArrowLeft,
  Info,
  Clock,
  Edit2,
  Boxes,
  Tag,
  Truck,
  RotateCcw
} from "lucide-react";
import {
  updateInventoryItem,
  addInventoryItemStockBatch,
  deleteInventoryItemStockBatch,
  updateInventoryItemStockBatch,
  mergeInventoryItemReturnBatch,
  addAdminInventoryMedicineStockBatch,
  deleteAdminInventoryMedicineStockBatch,
  updateAdminInventoryMedicine,
  addPharmacyMedicineStockBatch,
  updatePharmacyMedicineStockBatch,
  deletePharmacyMedicineStockBatch,
  updatePharmacyMedicine,
  getStockMovements
} from "../../../services/adminService";
import { markReadByKeyword } from "../services/adminNotificationService";
import AdminConfirmModal from "../components/AdminConfirmModal";
import Breadcrumbs from "../components/Breadcrumbs";

const formatDate = (value) => {
  if (!value) return "N/A";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleDateString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatCurrency = (value) => {
  if (value === null || value === undefined || value === "") return "0.00";
  const numericValue = Number.parseFloat(value);
  if (Number.isNaN(numericValue)) return value;

  return numericValue.toFixed(2);
};

const parseMovementDate = (value) => {
  if (!value) return null;
  const parsed = new Date(typeof value === "string" ? value.replace(" ", "T") : value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getBucketKey = (date, mode) => {
  const bucketDate = new Date(date);
  bucketDate.setHours(0, 0, 0, 0);

  if (mode === "WEEKLY") {
    const day = bucketDate.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    bucketDate.setDate(bucketDate.getDate() + diffToMonday);
  }

  return bucketDate.toISOString().split("T")[0];
};

const formatBucketLabel = (date, mode) => {
  if (mode === "DAILY") {
    return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  }

  return `Week of ${date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}`;
};

const getNextBatchId = (itemCode, batches = []) => {
  const escapedItemCode = itemCode.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const batchPattern = new RegExp(`^${escapedItemCode}-B(\\d+)$`, "i");
  const maxBatchNumber = batches.reduce((max, batch) => {
    const match = (batch.batchId || "").match(batchPattern);
    if (!match) return max;

    const batchNumber = Number.parseInt(match[1], 10);
    return Number.isNaN(batchNumber) ? max : Math.max(max, batchNumber);
  }, 0);

  return `${itemCode}-B${maxBatchNumber + 1}`;
};

const isReturnBatch = (batchId) => {
  if (!batchId) return false;
  const upper = String(batchId).toUpperCase();
  return upper.startsWith("RETURN-") || upper.startsWith("RETUN-");
};

const getCleanNumericId = (val) => {
  if (typeof val === "number") return val;
  if (typeof val === "string") {
    const match = val.match(/\d+/);
    return match ? Number(match[0]) : null;
  }
  return null;
};

export default function InventoryItemDetails({
  viewingItem,
  setViewingItem,
  handleStartEdit,
  handleDeleteItem,
  onUpdate
}) {
  if (!viewingItem) return null;

  const [timeframe, setTimeframe] = useState("DAILY");
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderForm, setOrderForm] = useState({
    quantity: "",
    expiryDate: "",
    manufacturingDate: ""
  });

  const [batches, setBatches] = useState([]);
  const [showEditBatchModal, setShowEditBatchModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState(null);
  const [editBatchForm, setEditBatchForm] = useState({
    quantity: "",
    expiryDate: "",
    manufacturingDate: ""
  });
  const [deleteBatchTarget, setDeleteBatchTarget] = useState(null);
  const [stockMovements, setStockMovements] = useState([]);
  const [movementsLoading, setMovementsLoading] = useState(false);

  const loadedItemIdRef = useRef(null);

  const isPharmacyMedicine = viewingItem.source === "medicine" ||
    viewingItem.isPharmacyMedicine ||
    (viewingItem.category || "").toLowerCase() === "pharmacy" ||
    (viewingItem.id && String(viewingItem.id).startsWith("med-")) ||
    viewingItem.originalMedId != null ||
    !!viewingItem.rawItem?.dosageForm ||
    !!viewingItem.isPharmacy;

  const isAdminMed = Boolean(
    viewingItem.isAdminMed ||
    (viewingItem.id && String(viewingItem.id).startsWith("admin-med-"))
  );

  const currentStock = Number(viewingItem.activeStock ?? viewingItem.stock ?? 0);
  const isLowStock = currentStock < 100;
  const itemCode = viewingItem.sku || `SKU-${viewingItem.id}`;
  const isMedicine = ["medicines", "medicine", "pharmacy"].includes((viewingItem.category || "").toLowerCase().trim()) || isPharmacyMedicine;

  useEffect(() => {
    if (viewingItem && loadedItemIdRef.current !== viewingItem.id) {
      loadedItemIdRef.current = viewingItem.id;
      const batchesList = viewingItem.stockBatches || viewingItem.rawItem?.stockBatches;
      if (batchesList && batchesList.length > 0) {
        const mappedBatches = batchesList
          .filter(b => !b.deleted && !(isReturnBatch(b.batchId || b.vendorBatchId) && Number(b.quantity || 0) <= 0))
          .map((b, idx) => ({
            id: b.id || idx + 1,
            date: b.manufacturingDate || new Date().toISOString().split("T")[0],
            batchId: b.batchId || b.vendorBatchId || `${itemCode}-B${idx + 1}`,
            quantity: Number(b.quantity || 0),
            manufacturingDate: b.manufacturingDate || "",
            expiryDate: b.expiryDate || ""
          }));
        setBatches(mappedBatches);
      } else {
        const initialBatch = {
          id: 1,
          date: viewingItem.updatedAt ? viewingItem.updatedAt.split("T")[0] : new Date().toISOString().split("T")[0],
          batchId: viewingItem.batchId || viewingItem.vendorBatchId || `${itemCode}-B1`,
          quantity: Number(viewingItem.stock || 0),
          manufacturingDate: viewingItem.manufacturingDate || viewingItem.createdAt?.split("T")[0] || "",
          expiryDate: viewingItem.expirationDate || viewingItem.expiryDate || ""
        };
        setBatches([initialBatch]);
      }
    }
  }, [viewingItem?.id]);

  useEffect(() => {
    let active = true;

    const loadStockMovements = async () => {
      setMovementsLoading(true);
      try {
        const movements = await getStockMovements();
        if (active) setStockMovements(Array.isArray(movements) ? movements : []);
      } catch (error) {
        console.error("Failed to load stock movements for usage graph:", error);
        if (active) setStockMovements([]);
      } finally {
        if (active) setMovementsLoading(false);
      }
    };

    loadStockMovements();

    return () => {
      active = false;
    };
  }, [viewingItem.id]);

  const itemMovements = useMemo(() => {
    const normalizedName = (viewingItem.name || "").toLowerCase().trim();
    const normalizedSku = (viewingItem.sku || itemCode || "").toLowerCase().trim();
    const batchIds = new Set(
      batches
        .map((batch) => (batch.batchId || "").toLowerCase().trim())
        .filter(Boolean)
    );

    return stockMovements.filter((movement) => {
      const movementItem = (movement.item || "").toLowerCase().trim();
      const movementBatch = (movement.batchNo || "").toLowerCase().trim();
      return movementItem === normalizedName ||
        (normalizedSku && movementItem === normalizedSku) ||
        (movementBatch && batchIds.has(movementBatch));
    });
  }, [stockMovements, viewingItem.name, viewingItem.sku, itemCode, batches]);

  const usageData = useMemo(() => {
    const bucketCount = timeframe === "DAILY" ? 14 : 8;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const buckets = Array.from({ length: bucketCount }, (_, i) => {
      const bucketStart = new Date(today);
      if (timeframe === "DAILY") {
        bucketStart.setDate(today.getDate() - (bucketCount - 1 - i));
      } else {
        const day = today.getDay();
        const diffToMonday = day === 0 ? -6 : 1 - day;
        bucketStart.setDate(today.getDate() + diffToMonday - ((bucketCount - 1 - i) * 7));
      }

      return {
        key: getBucketKey(bucketStart, timeframe),
        label: formatBucketLabel(bucketStart, timeframe),
        quantity: 0,
        count: 0
      };
    });

    const bucketMap = new Map(buckets.map((bucket) => [bucket.key, bucket]));

    itemMovements.forEach((movement) => {
      const movementDate = parseMovementDate(movement.dateTime);
      if (!movementDate) return;

      const bucket = bucketMap.get(getBucketKey(movementDate, timeframe));
      if (!bucket) return;

      const qty = Number(movement.qty || 0);
      const isDispatch = movement.type === "OUT" || qty < 0;
      if (!isDispatch) return;

      bucket.quantity += Math.abs(qty);
      bucket.count += 1;
    });

    return buckets;
  }, [timeframe, itemMovements]);

  const maxUsageQty = useMemo(() => {
    if (!usageData || usageData.length === 0) return 0;
    return Math.max(...usageData.map((d) => d.quantity), 0);
  }, [usageData]);
  const hasUsageData = maxUsageQty > 0;

  const handleOrderSubmit = async (e) => {
    e.preventDefault();
    const quantityVal = Number(orderForm.quantity);
    const expiry = orderForm.expiryDate;

    if (!quantityVal || isNaN(quantityVal) || quantityVal <= 0) {
      customSwal.error("Quantity must be greater than 0.");
      return;
    }

    if (expiry && new Date(expiry) < new Date().setHours(0, 0, 0, 0)) {
      customSwal.error("Expiry date cannot be in the past.");
      return;
    }

    const today = new Date().toISOString().split("T")[0];
    try {
      const updatedStock = currentStock + quantityVal;
      const calculatedStatus = updatedStock === 0 ? "CRITICAL" : (updatedStock < 100 ? "LOW STOCK" : "Active");

      const nextBatchId = getNextBatchId(itemCode, batches);
      const mfgDateVal = orderForm.manufacturingDate || today;

      let updatedData;
      let newBatchCreatedId = null;

      if (isAdminMed) {
        const adminMedId = viewingItem.rawId || getCleanNumericId(viewingItem.id);
        const updatedMed = await addAdminInventoryMedicineStockBatch(adminMedId, {
          batchId: nextBatchId,
          quantity: quantityVal,
          manufacturingDate: mfgDateVal,
          expiryDate: orderForm.expiryDate || viewingItem.expirationDate || today
        });
        const stockBatches = updatedMed.stockBatches || [];
        const newestBatch = stockBatches[stockBatches.length - 1];
        if (newestBatch?.id) newBatchCreatedId = newestBatch.id;
        updatedData = {
          ...viewingItem,
          ...updatedMed,
          stock: updatedMed.stock,
          status: calculatedStatus,
          stockBatches: updatedMed.stockBatches
        };
      } else if (isPharmacyMedicine) {
        const phMedId = viewingItem.rawId || viewingItem.originalMedId || getCleanNumericId(viewingItem.id);
        const updatedMed = await addPharmacyMedicineStockBatch(phMedId, {
          quantity: quantityVal,
          manufacturingDate: mfgDateVal,
          expiryDate: orderForm.expiryDate || viewingItem.expirationDate || today
        });
        const activeStock = Number(updatedMed.activeStock ?? updatedMed.stock ?? updatedStock);
        const stockBatches = updatedMed.stockBatches || [];
        const newestBatch = stockBatches[stockBatches.length - 1];
        if (newestBatch?.id) newBatchCreatedId = newestBatch.id;
        updatedData = {
          ...viewingItem,
          ...updatedMed,
          stock: activeStock,
          activeStock: activeStock,
          status: activeStock === 0 ? "CRITICAL" : (activeStock < 100 ? "LOW STOCK" : "Active"),
          rawItem: updatedMed,
          stockBatches: updatedMed.stockBatches
        };
      } else {
        const cleanInvId = getCleanNumericId(viewingItem.id);
        const updatedItem = await addInventoryItemStockBatch(cleanInvId, {
          batchId: nextBatchId,
          quantity: quantityVal,
          manufacturingDate: mfgDateVal,
          expiryDate: orderForm.expiryDate || viewingItem.expirationDate || ""
        });
        const stockBatches = updatedItem.stockBatches || [];
        const newestBatch = stockBatches[stockBatches.length - 1];
        if (newestBatch?.id) newBatchCreatedId = newestBatch.id;
        updatedData = {
          ...viewingItem,
          ...updatedItem,
          stock: updatedItem.stock ?? updatedStock,
          status: calculatedStatus,
          expirationDate: updatedItem.expirationDate || orderForm.expiryDate || viewingItem.expirationDate,
          batchId: updatedItem.batchId || nextBatchId,
          stockBatches: updatedItem.stockBatches
        };
      }

      customSwal.success(`Successfully added ${quantityVal} units to "${viewingItem.name}".`);

      if (viewingItem?.name) {
        markReadByKeyword(viewingItem.name);
        markReadByKeyword("Low Stock");
      }

      setBatches(prev => [
        {
          id: newBatchCreatedId || prev.length + 1,
          date: mfgDateVal,
          batchId: nextBatchId,
          quantity: quantityVal,
          manufacturingDate: mfgDateVal,
          expiryDate: orderForm.expiryDate || viewingItem.expirationDate
        },
        ...prev
      ]);

      setViewingItem(updatedData);
      if (onUpdate) onUpdate(updatedData);
      setShowOrderModal(false);
      setOrderForm({ quantity: "", expiryDate: "", manufacturingDate: "" });
    } catch (err) {
      console.error(err);
      customSwal.error("Failed to update database record.");
    }
  };

  const handleOpenEditBatch = (batch) => {
    setEditingBatch(batch);
    setEditBatchForm({
      quantity: String(batch.quantity),
      manufacturingDate: batch.manufacturingDate || "",
      expiryDate: batch.expiryDate || viewingItem.expirationDate || ""
    });
    setShowEditBatchModal(true);
  };

  const handleEditBatchSubmit = async (e) => {
    e.preventDefault();
    if (!editBatchForm.quantity || Number(editBatchForm.quantity) <= 0) {
      customSwal.error("Quantity must be greater than 0.");
      return;
    }

    const today = new Date().toISOString().split("T")[0];
    if (editBatchForm.expiryDate && editBatchForm.expiryDate < today) {
      customSwal.error("Expiry date cannot be in the past.");
      return;
    }

    try {
      const newQty = Number(editBatchForm.quantity);
      const totalStock = batches.reduce((sum, b) =>
        b.id === editingBatch.id ? sum + newQty : sum + Number(b.quantity), 0
      );
      const calculatedStatus = totalStock === 0 ? "CRITICAL" : (totalStock < 100 ? "LOW STOCK" : "Active");

      let serverUpdatedItem = null;
      if (isAdminMed) {
        const adminMedId = viewingItem.rawId || getCleanNumericId(viewingItem.id);
        serverUpdatedItem = await updateAdminInventoryMedicine(adminMedId, {
          ...viewingItem,
          stock: totalStock,
          expirationDate: editBatchForm.expiryDate || viewingItem.expirationDate
        });
      } else if (isPharmacyMedicine) {
        const phMedId = viewingItem.rawId || viewingItem.originalMedId || getCleanNumericId(viewingItem.id);
        if (editingBatch.id) {
          serverUpdatedItem = await updatePharmacyMedicineStockBatch(phMedId, editingBatch.id, {
            quantity: newQty,
            manufacturingDate: editBatchForm.manufacturingDate,
            expiryDate: editBatchForm.expiryDate,
            vendorBatchId: editingBatch.batchId
          });
        }
      } else {
        const cleanInvId = getCleanNumericId(viewingItem.id);
        if (editingBatch.id) {
          serverUpdatedItem = await updateInventoryItemStockBatch(cleanInvId, editingBatch.id, {
            batchId: editingBatch.batchId,
            quantity: newQty,
            manufacturingDate: editBatchForm.manufacturingDate,
            expiryDate: editBatchForm.expiryDate
          });
        }
      }

      const updatedData = {
        ...viewingItem,
        ...(serverUpdatedItem || {}),
        stock: serverUpdatedItem?.activeStock ?? serverUpdatedItem?.stock ?? totalStock,
        status: calculatedStatus,
        expirationDate: serverUpdatedItem?.expirationDate || editBatchForm.expiryDate
      };

      setBatches(prev =>
        prev.map(b => b.id === editingBatch.id ? {
          ...b,
          quantity: newQty,
          manufacturingDate: editBatchForm.manufacturingDate,
          expiryDate: editBatchForm.expiryDate
        } : b)
      );

      setViewingItem(updatedData);
      if (onUpdate) onUpdate(updatedData);
      customSwal.success(`Batch ${editingBatch.batchId} updated successfully.`);
      setShowEditBatchModal(false);
    } catch (err) {
      console.error(err);
      customSwal.error("Failed to update database record.");
    }
  };

  const [mergeReturnTarget, setMergeReturnTarget] = useState(null);

  const handleDeleteBatch = (batchToDelete) => {
    setDeleteBatchTarget(batchToDelete);
  };

  const confirmDeleteBatchAction = async (reason) => {
    if (!deleteBatchTarget) return;
    const batchToDelete = deleteBatchTarget;
    setDeleteBatchTarget(null);

    try {
      let serverUpdatedItem = null;
      if (batchToDelete.id) {
        if (isAdminMed) {
          const adminMedId = viewingItem.rawId || getCleanNumericId(viewingItem.id);
          serverUpdatedItem = await deleteAdminInventoryMedicineStockBatch(adminMedId, batchToDelete.id, reason);
        } else if (isPharmacyMedicine) {
          const phMedId = viewingItem.rawId || viewingItem.originalMedId || getCleanNumericId(viewingItem.id);
          serverUpdatedItem = await deletePharmacyMedicineStockBatch(phMedId, batchToDelete.id, reason);
        } else {
          const cleanInvId = getCleanNumericId(viewingItem.id);
          serverUpdatedItem = await deleteInventoryItemStockBatch(cleanInvId, batchToDelete.id, reason);
        }
      }
      const nextBatches = batches.filter(b => b.id !== batchToDelete.id);
      setBatches(nextBatches);

      const totalStock = Number(serverUpdatedItem?.activeStock ?? serverUpdatedItem?.stock ?? nextBatches.reduce((sum, b) => sum + Number(b.quantity || 0), 0));
      const newStatus = totalStock === 0 ? "CRITICAL" : (totalStock < 100 ? "LOW STOCK" : "Active");
      const updatedData = {
        ...viewingItem,
        ...(serverUpdatedItem || {}),
        stock: totalStock,
        status: newStatus
      };

      setViewingItem(updatedData);
      if (onUpdate) onUpdate(updatedData);

      customSwal.success(`Batch ${batchToDelete.batchId} deleted. Stock balance updated to ${totalStock} units.`);
    } catch (err) {
      console.error(err);
      customSwal.error("Failed to delete batch from database.");
    }
  };

  const executeMergeReturn = async () => {
    if (!mergeReturnTarget) return;
    const returnBatch = mergeReturnTarget;
    setMergeReturnTarget(null);

    const returnQty = Number(returnBatch.quantity || 0);
    const primaryBatch = batches.find(
      b => b.id !== returnBatch.id && !isReturnBatch(b.batchId)
    );
    const targetBatchId = primaryBatch?.batchId || `${itemCode}-B1`;

    try {
      let serverUpdatedItem = null;
      if (returnBatch.id && !viewingItem.isAdminMed) {
        try {
          serverUpdatedItem = await mergeInventoryItemReturnBatch(viewingItem.id, returnBatch.id);
        } catch (e) {
          console.warn("Backend merge return endpoint fallback:", e);
        }
      }

      let nextBatches;
      if (serverUpdatedItem?.stockBatches?.length > 0) {
        nextBatches = serverUpdatedItem.stockBatches
          .filter(b => !b.deleted && !(isReturnBatch(b.batchId) && Number(b.quantity || 0) <= 0))
          .map((b, idx) => ({
            id: b.id || idx + 1,
            date: b.manufacturingDate || new Date().toISOString().split("T")[0],
            batchId: b.batchId || `${itemCode}-B${idx + 1}`,
            quantity: Number(b.quantity || 0),
            manufacturingDate: b.manufacturingDate || "",
            expiryDate: b.expiryDate || ""
          }));
      } else {
        if (primaryBatch) {
          nextBatches = batches
            .filter(b => b.id !== returnBatch.id)
            .map(b => b.id === primaryBatch.id ? { ...b, quantity: Number(b.quantity || 0) + returnQty } : b);
        } else {
          nextBatches = batches
            .filter(b => b.id !== returnBatch.id)
            .map(b => ({ ...b, batchId: targetBatchId }));
        }
      }

      setBatches(nextBatches);

      const totalStock = Number(serverUpdatedItem?.stock ?? nextBatches.reduce((sum, b) => sum + Number(b.quantity || 0), 0));
      const newStatus = totalStock === 0 ? "CRITICAL" : (totalStock < 100 ? "LOW STOCK" : "Active");
      const updatedData = {
        ...viewingItem,
        ...(serverUpdatedItem || {}),
        stockBatches: serverUpdatedItem?.stockBatches?.filter(b => !b.deleted && !(isReturnBatch(b.batchId) && Number(b.quantity || 0) <= 0)) || nextBatches,
        stock: totalStock,
        status: newStatus
      };

      setViewingItem(updatedData);
      if (onUpdate) onUpdate(updatedData);

      customSwal.success(`${returnQty} units returned and stored back to ${targetBatchId}. Total active stock: ${totalStock} units.`);
    } catch (err) {
      console.error(err);
      customSwal.error("Failed to mark as returned and merge stock.");
    }
  };

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-6 animate-in fade-in duration-300 font-sans">

      {/* BREADCRUMB HEADER NAV TRACK */}
      <div className="mb-4 flex items-center justify-between">
        <Breadcrumbs
          className="mb-0"
          items={[
            {
              label: "Inventory",
              to: "/admin/inventory-control",
              onClick: () => setViewingItem(null)
            },
            { label: viewingItem.name }
          ]}
        />

        <button
          type="button"
          onClick={() => setViewingItem(null)}
          className="flex items-center gap-2 px-3.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600 transition-all cursor-pointer shadow-xs"
        >
          <ArrowLeft size={14} />
          <span>Back to List</span>
        </button>
      </div>

      {/* TOP ACTIONS CONTROL HEADER ROW */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-8 bg-white p-8 rounded-2xl border border-slate-100 shadow-xs">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-extrabold text-[#061E8A] tracking-tight">{viewingItem.name}</h1>
            {isLowStock && (
              <span className="bg-orange-50 text-orange-600 border border-orange-200 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider shadow-xs animate-pulse">
                Low Stock
              </span>
            )}
          </div>
          <p className="text-slate-500 font-medium text-xs mt-1">
            {viewingItem.category || "General Inventory"} • {viewingItem.unit || "Units"} • Storage: {viewingItem.storageLocation || "Standard Warehouse"}
          </p>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-2">
            Catalog Code: {itemCode}
          </p>
        </div>
        {!isPharmacyMedicine && (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => handleStartEdit(viewingItem)}
              className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2.5 rounded-xl font-bold text-slate-700 text-xs shadow-xs hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Pencil size={14} /> Edit Records
            </button>
            <button
              type="button"
              onClick={() => {
                setOrderForm({ quantity: "", expiryDate: viewingItem.expirationDate || "" });
                setShowOrderModal(true);
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs shadow-md transition-all bg-[#F27405] hover:bg-[#d66604] text-white shadow-orange-500/10 cursor-pointer"
            >
              <ShoppingCart size={14} /> Restock
            </button>
          </div>
        )}
      </div>

      {/* CLINICAL QUICK STATS SUMMARY PANEL BLOCKS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          label="CURRENT STOCK"
          value={currentStock.toLocaleString()}
          unit={viewingItem.unit || "units"}
          variant={isLowStock ? "warning" : "default"}
          subtext={currentStock === 0 ? "OUT OF STOCK" : isLowStock ? "LOW STOCK: RESTOCK" : "STOCK LEVEL OK"}
          icon={isLowStock ? <AlertCircle className="text-orange-300" /> : <FileText className="text-slate-300" />}
        />
        <StatCard
          label="UNIT COST"
          value={`Rs ${formatCurrency(viewingItem.cost)}`}
          unit=""
          subtext="VALUATION COST"
          icon={<DollarSign className="text-slate-300" />}
        />
        <StatCard
          label="CLASSIFICATION"
          value={viewingItem.category || "General"}
          unit=""
          subtext="INVENTORY GROUP"
          icon={<Tag className="text-slate-300" />}
        />
        <StatCard
          label="EXPIRATION RISK"
          value={viewingItem.expirationDate ? formatDate(viewingItem.expirationDate) : "Never Expires"}
          unit=""
          variant={viewingItem.expirationDate && new Date(viewingItem.expirationDate) < new Date() ? "danger" : "success"}
          subtext={viewingItem.expirationDate && new Date(viewingItem.expirationDate) < new Date() ? "EXPIRED ITEM" : "VALID EXPIRATION"}
          icon={<Calendar className={viewingItem.expirationDate && new Date(viewingItem.expirationDate) < new Date() ? "text-red-200" : "text-green-200"} />}
        />
      </div>

      {/* MASTER SYSTEM DASHBOARD CONTENT SPLIT GRID */}
      <div className="grid grid-cols-12 gap-6">

        {/* LEFT SYSTEM WORKSPACE CANVAS (8 COLUMNS) */}
        <div className="col-span-12 lg:col-span-8 space-y-6">

          {/* Usage Intensity real-time charting analytical container */}
          {isMedicine && (
            <div className="bg-white p-8 rounded-2xl shadow-xs border border-slate-100">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm">Usage Intensity</h3>
                  <p className="text-[10px] font-bold text-slate-400">
                    {timeframe === "DAILY" ? "14-day" : "8-week"} inventory movement &amp; dispatch profile
                  </p>
                </div>
                <div className="flex bg-slate-100 p-1 rounded-lg text-[9px] font-black tracking-wider">
                  <button
                    type="button"
                    onClick={() => setTimeframe("DAILY")}
                    className={`px-3 py-1 rounded transition-all cursor-pointer ${timeframe === "DAILY" ? "bg-white shadow-xs text-slate-800 font-bold" : "text-slate-400 hover:text-slate-600"}`}
                  >
                    DAILY
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimeframe("WEEKLY")}
                    className={`px-3 py-1 rounded transition-all cursor-pointer ${timeframe === "WEEKLY" ? "bg-white shadow-xs text-slate-800 font-bold" : "text-slate-400 hover:text-slate-600"}`}
                  >
                    WEEKLY
                  </button>
                </div>
              </div>
              <div className="h-44 flex items-end justify-between gap-1 px-2 relative">
                {movementsLoading && (
                  <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-slate-400 uppercase tracking-wider bg-white/70 z-10">
                    Loading movement history...
                  </div>
                )}
                {!movementsLoading && !hasUsageData && (
                  <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-slate-400 uppercase tracking-wider">
                    No dispatch movements recorded for this period
                  </div>
                )}
                {usageData.map((d, i) => {
                  const heightPct = maxUsageQty > 0 ? (d.quantity / maxUsageQty) * 100 : 0;
                  return (
                    <div key={i} className="group relative flex-1 flex flex-col items-center h-full justify-end">
                      <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center pointer-events-none z-10">
                        <div className="bg-slate-800 text-white text-[10px] rounded-lg py-1.5 px-2.5 shadow-lg whitespace-nowrap text-center font-bold">
                          <p className="text-[9px] text-slate-300">{d.label}</p>
                          <p className="mt-0.5 text-white">Qty: {d.quantity} units</p>
                          <p className="text-slate-300">Dispatches: {d.count}</p>
                        </div>
                        <div className="w-1.5 h-1.5 bg-slate-800 rotate-45 -mt-1" />
                      </div>
                      <div
                        className="bg-[#D1DBFF] w-full rounded-t-sm hover:bg-[#061E8A] transition-all duration-200"
                        style={{ height: hasUsageData ? `${Math.max(heightPct, 4)}%` : "0%" }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stock Batches breakdown ledger data table sheet section */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-100 overflow-hidden">
            <div className="px-8 py-5 border-b border-slate-50 flex justify-between items-center bg-slate-50/20">
              <h3 className="font-black text-slate-400 text-[10px] uppercase tracking-wider">Inventory Log</h3>
              <div className="flex gap-4 text-[10px] font-black tracking-wide text-slate-400 uppercase">
                <button type="button" className="flex items-center gap-1.5 hover:text-slate-600 cursor-pointer"><Filter size={12} /> Filter</button>
                <button type="button" className="flex items-center gap-1.5 hover:text-slate-600 cursor-pointer"><Download size={12} /> Export CSV</button>
              </div>
            </div>
            <table className="w-full text-[11px] text-left">
              <thead className="bg-slate-50/50 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 text-[10px]">
                <tr>
                  <th className="px-8 py-3.5">Batch No</th>
                  <th className="px-4 py-3.5">Manufactured</th>
                  <th className="px-4 py-3.5">Expiration Date</th>
                  <th className="px-8 py-3.5 text-right">Batch Balance</th>
                  {!isPharmacyMedicine && <th className="px-6 py-3.5 text-center">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
                {batches.length > 0 ? (
                  batches.map((batch, bi) => {
                    const isExpired = batch.expiryDate && new Date(batch.expiryDate) < new Date();
                    const isReturned = isReturnBatch(batch.batchId);
                    return (
                      <tr key={batch.id || bi} className={`hover:bg-slate-50/50 transition-colors ${isExpired ? 'bg-red-50/30' : isReturned ? 'bg-blue-50/20' : ''}`}>
                        <td className="px-8 py-4">
                          <div className="text-[#061E8A] font-black font-mono text-xs flex items-center gap-1.5">
                            {batch.batchId}
                            {isReturned && (
                              <span className="px-1.5 py-0.5 rounded bg-blue-100 text-[#061E8A] text-[9px] font-bold uppercase tracking-wider">
                                Return
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 font-bold mt-0.5">Stock #{bi + 1}</div>
                        </td>
                        <td className="px-4 py-4 text-slate-500 font-medium">{formatDate(batch.manufacturingDate)}</td>
                        <td className={`px-4 py-4 ${isExpired ? 'text-red-600 font-extrabold' : 'text-slate-500 font-medium'}`}>
                          {formatDate(batch.expiryDate)} {isExpired && <span className="ml-1.5 px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[9px] font-black uppercase tracking-wider">Expired</span>}
                        </td>
                        <td className="px-8 py-4 text-right text-slate-900 font-black">{Number(batch.quantity || 0).toLocaleString()} Units</td>
                        {!isPharmacyMedicine && (
                          <td className="px-6 py-4 text-center">
                            {isReturned ? (
                              Number(batch.quantity || 0) > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => setMergeReturnTarget(batch)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#061E8A] hover:bg-[#04155f] text-white text-[11px] font-bold transition-all shadow-xs hover:scale-105 active:scale-95 cursor-pointer"
                                  title="Mark as return and store back to main stock batch"
                                >
                                  <RotateCcw size={12} /> Mark as Return
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 text-slate-500 text-[10px] font-bold">
                                  Merged
                                </span>
                              )
                            ) : (
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditBatch(batch)}
                                  className="p-1.5 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors cursor-pointer"
                                  title="Edit batch row"
                                >
                                  <PencilLine size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBatch(batch)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                  title="Delete stock batch"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={isPharmacyMedicine ? 4 : 5} className="px-8 py-6 text-center text-slate-400 font-semibold italic">
                      No active stock batches recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT SIDEBAR MODULE DATA DESK TRACK (4 COLUMNS) */}
        <div className="col-span-12 lg:col-span-4 space-y-6">

          {/* Primary Supplier vendor monitoring footprint parameters */}
          <div className="bg-white p-8 rounded-2xl shadow-xs border border-slate-100">
            <h3 className="font-black text-slate-400 text-[10px] uppercase mb-6 tracking-wider">Primary Supplier</h3>
            <div className="flex items-center gap-4 mb-5">
              <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-100/50"><TrendingUp size={22} className="text-[#061E8A]" /></div>
              <div>
                <p className="font-extrabold text-slate-800 text-sm">{viewingItem.supplier || viewingItem.manufacturer || "PharmaCorp Logistics"}</p>
                <span className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 uppercase">Verified Partner</span>
              </div>
            </div>
            <div className="space-y-2.5 text-[11px] font-bold text-slate-500 mb-5 border-b border-slate-50 pb-4">
              <div className="flex justify-between"><span>Valuation Unit Cost</span><span className="font-extrabold text-slate-800">Rs {formatCurrency(viewingItem.cost)}</span></div>
              <div className="flex justify-between"><span>Location Aisle</span><span className="font-extrabold text-slate-800">{viewingItem.storageLocation || "Rack A-12"}</span></div>
            </div>
          </div>

          {/* Storage Requirements Container */}
          {isMedicine && (
            <div className="bg-white p-8 rounded-2xl shadow-xs border border-slate-100 space-y-4">
              <h3 className="font-black text-slate-400 text-[10px] uppercase tracking-wider mb-2">Storage Requirements</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-500">Refrigerated (2°C - 8°C)</span>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-black tracking-wide ${viewingItem.refrigerated ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'bg-slate-50 text-slate-400'}`}>
                    {viewingItem.refrigerated ? "Yes" : "No"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-500">Controlled Substance</span>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-black tracking-wide ${viewingItem.controlled ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'bg-slate-50 text-slate-400'}`}>
                    {viewingItem.controlled ? "Yes" : "No"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-500">Flammable Material</span>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-black tracking-wide ${viewingItem.flammable ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'bg-slate-50 text-slate-400'}`}>
                    {viewingItem.flammable ? "Yes" : "No"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Usage notes summary metadata logs wrapper */}
          {isMedicine && (
            <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-100">
              <h3 className="font-black text-slate-400 text-[10px] uppercase mb-4 tracking-wider flex items-center gap-1.5">
                <Info size={14} /> Usage Instructions
              </h3>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 text-xs font-medium text-slate-600 leading-relaxed">
                <div className="flex items-center gap-2 font-bold text-slate-700 mb-2 uppercase tracking-wide text-[9px] text-slate-400">
                  <User size={12} /> How to Use / Special Instructions
                </div>
                <p className="text-xs font-semibold leading-relaxed text-slate-600">
                  {viewingItem.howToUse || "No special instructions provided for this medicine."}
                </p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={() => setViewingItem(null)}
              className="w-full bg-white hover:bg-slate-50 text-slate-500 py-3 rounded-xl font-bold flex items-center justify-center gap-2 border border-slate-200 transition-all active:scale-[0.98] shadow-xs cursor-pointer text-xs"
            >
              <ArrowLeft size={16} /> Back to Inventory List
            </button>
          </div>
        </div>

      </div>

      {/* ORDER SUPPLY MODAL */}
      {showOrderModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 border border-slate-100">
            <div className="flex items-start justify-between gap-4 mb-4 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#061E8A]">Restock</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">Increment stock inventory balance for {viewingItem.name}.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowOrderModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold cursor-pointer"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleOrderSubmit} className="space-y-4">
              <div>
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1.5 block">Supply Quantity *</label>
                <input
                  type="number"
                  min="1"
                  placeholder="e.g. 100"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                  value={orderForm.quantity}
                  onChange={(e) => setOrderForm(p => ({ ...p, quantity: e.target.value }))}
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1.5 block">Manufactured Date</label>
                <input
                  type="date"
                  max={new Date().toISOString().split("T")[0]}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                  value={orderForm.manufacturingDate}
                  onChange={(e) => setOrderForm(p => ({ ...p, manufacturingDate: e.target.value }))}
                />
              </div>

              <div>
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1.5 block">Batch Expiration Date</label>
                <input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                  value={orderForm.expiryDate}
                  onChange={(e) => setOrderForm(p => ({ ...p, expiryDate: e.target.value }))}
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowOrderModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#061E8A] text-white text-xs font-bold hover:bg-[#04155f] transition-colors cursor-pointer shadow-sm"
                >
                  Confirm Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT BATCH MODAL */}
      {showEditBatchModal && editingBatch && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 border border-slate-100">
            <div className="flex items-start justify-between gap-4 mb-4 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#061E8A]">Edit Stock Batch</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">Update parameters for batch {editingBatch.batchId}.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditBatchModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold cursor-pointer"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleEditBatchSubmit} className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1.5 block">Batch Code</label>
                <input className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-bold text-[#061E8A] font-mono" value={editingBatch.batchId} readOnly />
              </div>

              <div>
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1.5 block">Batch Balance *</label>
                <input
                  type="number"
                  min="0"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                  value={editBatchForm.quantity}
                  onChange={(e) => setEditBatchForm(p => ({ ...p, quantity: e.target.value }))}
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1.5 block">Manufactured</label>
                <input
                  type="date"
                  max={new Date().toISOString().split("T")[0]}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                  value={editBatchForm.manufacturingDate}
                  onChange={(e) => setEditBatchForm(p => ({ ...p, manufacturingDate: e.target.value }))}
                />
              </div>

              <div>
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1.5 block">Expiration Date</label>
                <input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                  value={editBatchForm.expiryDate}
                  onChange={(e) => setEditBatchForm(p => ({ ...p, expiryDate: e.target.value }))}
                />
              </div>

              <div className="col-span-2 flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditBatchModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#061E8A] text-white text-xs font-bold hover:bg-[#04155f] transition-colors cursor-pointer shadow-sm"
                >
                  Save Batch Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminConfirmModal
        open={!!mergeReturnTarget}
        title="Mark as Return"
        message={
          mergeReturnTarget ? (
            <span>
              Store and move <strong className="text-slate-800 font-bold">{Number(mergeReturnTarget.quantity || 0)} units</strong> from return batch <code className="text-[#061E8A] font-black">{mergeReturnTarget.batchId}</code> back into primary stock batch? The stock batch balance will increase accordingly.
            </span>
          ) : ""
        }
        confirmText="Mark as Returned"
        cancelText="Cancel"
        confirmColor="bg-[#061E8A] hover:bg-[#04155f] focus:ring-blue-500/20"
        iconType="info"
        onConfirm={executeMergeReturn}
        onCancel={() => setMergeReturnTarget(null)}
      />

      <AdminConfirmModal
        open={!!deleteBatchTarget}
        title="Delete Stock Batch"
        message={`Are you sure you want to delete batch "${deleteBatchTarget?.batchId}" (${deleteBatchTarget?.quantity} units)? The medicine will remain in the inventory catalog.`}
        confirmText="Confirm Delete Batch"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Disposal --"
        reasons={[
          { value: "Expired Stock", label: "Expired Stock" },
          { value: "Damaged Stock", label: "Damaged / Contaminated Stock" },
          { value: "Recalled Stock", label: "Recalled Stock" },
          { value: "Incorrect Entry", label: "Incorrect Entry" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={confirmDeleteBatchAction}
        onCancel={() => setDeleteBatchTarget(null)}
      />
    </div>
  );
}

function StatCard({ label, value, unit, subtext, variant, icon }) {
  let cardClass = "bg-white border-slate-100";
  let labelClass = "text-slate-400";
  let valueClass = "text-[#061E8A]";
  let unitClass = "text-slate-400";
  let subtextClass = "text-blue-600 font-bold";

  if (variant === "danger") {
    cardClass = "bg-red-50/50 border-red-100";
    labelClass = "text-red-400";
    valueClass = "text-red-500";
    unitClass = "text-red-400";
    subtextClass = "bg-red-500 text-white inline-block px-2 py-0.5 rounded font-extrabold";
  } else if (variant === "success") {
    cardClass = "bg-green-50/50 border-green-100";
    labelClass = "text-green-600";
    valueClass = "text-green-700";
    unitClass = "text-green-500";
    subtextClass = "bg-green-600 text-white inline-block px-2 py-0.5 rounded font-extrabold";
  } else if (variant === "warning") {
    cardClass = "bg-orange-50/50 border-orange-100";
    labelClass = "text-orange-600";
    valueClass = "text-orange-700";
    unitClass = "text-orange-500";
    subtextClass = "bg-orange-500 text-white inline-block px-2 py-0.5 rounded font-extrabold";
  }

  return (
    <div className={`p-6 rounded-2xl shadow-xs border transition-all text-left ${cardClass}`}>
      <div className="flex justify-between items-start mb-4">
        <p className={`text-[10px] font-black tracking-wider ${labelClass}`}>{label}</p>
        {icon}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className={`text-2xl lg:text-3xl font-black ${valueClass}`}>{value}</span>
        <span className={`text-xs font-bold ${unitClass}`}>{unit}</span>
      </div>
      <p className={`text-[10px] mt-2 ${subtextClass}`}>{subtext}</p>
    </div>
  );
}
