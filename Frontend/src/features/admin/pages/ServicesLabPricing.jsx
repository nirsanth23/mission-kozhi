import React, { useEffect, useState } from "react";
import { FlaskConical, Bed, ScanLine, Stethoscope, ArrowRight, Pencil, Trash2, Plus, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

/* ── small helpers ── */
const STATUS_ACTIVE   = "#2EB67D";
const STATUS_INACTIVE = "#E89929";
const API_HOST = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8081").replace(/\/$/, "");
const API_BASE_URL = `${API_HOST}/api/admin/service-lab-pricing`;

function toSectionKey(title) {
  return String(title || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

function getSectionIcon(title) {
  const t = String(title || "").toLowerCase();
  if (t.includes("ward")) return <Bed size={18} className="text-[#53B4E4]" />;
  if (t.includes("scan") || t.includes("x-ray") || t.includes("mri")) {
    return <ScanLine size={18} className="text-[#53B4E4]" />;
  }
  if (t.includes("procedure")) return <Stethoscope size={18} className="text-[#53B4E4]" />;
  return <FlaskConical size={18} className="text-[#53B4E4]" />;
}

function formatCharge(charge) {
  const n = Number(charge);
  if (Number.isNaN(n)) return "0.00";
  return n.toFixed(2);
}

function mapApiSectionToUi(section) {
  return {
    sectionKey: section.sectionKey || toSectionKey(section.title),
    title: section.title,
    icon: getSectionIcon(section.title),
    items: (section.items || []).map((item) => ({
      id: item.id,
      name: item.name,
      charge: formatCharge(item.charge),
      status: item.status || "Active",
      displayOrder: item.displayOrder,
    })),
  };
}

function buildSectionPayload(sectionTitle, items) {
  return {
    sectionTitle,
    items: items.map((item) => ({
      name: item.name,
      charge: Number(item.charge),
      status: item.status,
    })),
  };
}

function StatusBadge({ status }) {
  const isActive = status === "Active";
  return (
    <span
      className="inline-block rounded-lg px-4 py-1 text-[13px] font-medium text-white min-w-[90px] text-center"
      style={{ backgroundColor: isActive ? STATUS_ACTIVE : STATUS_INACTIVE }}
    >
      {status}
    </span>
  );
}

/* ── summary card shown on the overview grid ── */
function PricingCard({ title, items, onArrowClick, onEditHeading, onDeleteSection }) {
  return (
    <div className="bg-white rounded-[28px] shadow-sm overflow-hidden border border-slate-100 h-full flex flex-col">
      <div className="px-6 pt-5 pb-4 flex-1">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="text-[16px] font-semibold text-[#1E1E1E]">{title}</h3>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onEditHeading}
              className="cursor-pointer text-[#E89929] hover:opacity-80"
              title="Edit section title"
              aria-label="Edit section title"
            >
              <Pencil size={16} />
            </button>
            <button
              type="button"
              onClick={onDeleteSection}
              className="cursor-pointer text-[#C40E0E] hover:opacity-80"
              title="Delete section"
              aria-label="Delete section"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 w-[85%] mx-auto text-[14px] font-medium text-[#1E1E1E] mb-3">
          <p>Type</p>
          <p className="text-right">Base Charge(LKR)</p>
        </div>

        <div className="space-y-3 w-[85%] mx-auto">
          {items.slice(0, 4).map((item, index) => (
            <div key={`${title}-${index}`} className="grid grid-cols-2 text-[14px] text-[#3A3A3A]">
              <p>{item.name}</p>
              <p className="text-right">{item.charge}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#53B4E4] h-[40px] flex items-center justify-end px-5">
        <button
          type="button"
          onClick={onArrowClick}
          className="w-7 h-7 rounded-full border-2 border-white flex items-center justify-center text-white hover:bg-white/20 cursor-pointer transition-colors"
        >
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}

/* ── detailed list modal ── */
function DetailModal({ sectionIndex, pricingData, onClose, onSave }) {
  const section = pricingData[sectionIndex];

  /* local copy so edits are staged */
  const [items, setItems] = useState(() =>
    section.items.map((it) => ({ ...it }))
  );

  /* edit state */
  const [editModal, setEditModal]   = useState(null); // { itemIndex }
  const [editName, setEditName]     = useState("");
  const [editCharge, setEditCharge] = useState("");
  const [editStatus, setEditStatus] = useState("Active");

  const [addItemModal, setAddItemModal] = useState(false);
  const [addName, setAddName] = useState("");
  const [addCharge, setAddCharge] = useState("");
  const [addStatus, setAddStatus] = useState("Active");

  /* delete confirm */
  const [deleteIndex, setDeleteIndex] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const openEdit = (idx) => {
    setEditName(items[idx].name);
    setEditCharge(items[idx].charge);
    setEditStatus(items[idx].status);
    setEditModal({ itemIndex: idx });
  };

  const handleSaveEdit = () => {
    const trimmedName   = editName.trim();
    const numericCharge = Number(editCharge);
    if (!trimmedName || Number.isNaN(numericCharge) || numericCharge <= 0) return;

    setItems((prev) =>
      prev.map((item, i) =>
        i === editModal.itemIndex
          ? { name: trimmedName, charge: numericCharge.toFixed(2), status: editStatus }
          : item
      )
    );
    setEditModal(null);
  };

  const handleDelete = () => {
    setItems((prev) => prev.filter((_, i) => i !== deleteIndex));
    setDeleteIndex(null);
  };

  const handleAddItem = () => {
    const trimmedName = addName.trim();
    const numericCharge = Number(addCharge);
    if (!trimmedName || Number.isNaN(numericCharge) || numericCharge <= 0) return;

    setItems((prev) => [
      ...prev,
      { name: trimmedName, charge: numericCharge.toFixed(2), status: addStatus },
    ]);

    setAddItemModal(false);
    setAddName("");
    setAddCharge("");
    setAddStatus("Active");
  };

  const handleApply = async () => {
    setIsSaving(true);
    const isSaved = await onSave(sectionIndex, items);
    setIsSaving(false);
    if (isSaved) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
      <div className="bg-white rounded-[28px] shadow-2xl border border-slate-100 w-[90%] max-w-[680px] max-h-[88vh] flex flex-col overflow-hidden">

        {/* header */}
        <div className="flex items-center justify-between px-7 pt-6 pb-4 shrink-0">
          <h2 className="text-[17px] font-bold text-[#1E1E1E]">{section.title}</h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Add charge"
              onClick={() => {
                setAddName("");
                setAddCharge("");
                setAddStatus("Active");
                setAddItemModal(true);
              }}
              className="inline-flex items-center justify-center mr-1 h-8 w-8 text-[#53B4E4] cursor-pointer hover:opacity-80 "
            >
              <Plus size={20} />
            </button>
          </div>
        </div>

        {/* table */}
        <div className="overflow-y-auto flex-1 px-7 pb-2">
          {/* column headings */}
          <div className="grid grid-cols-[2fr_1.4fr_1.3fr_auto] bg-[#F4F6F8] rounded-xl px-4 py-3 mb-3 text-[13px] font-semibold text-[#1E1E1E] gap-4">
            <span>Test Name</span>
            <span>Price(LKR)</span>
            <span className="text-center">Status</span>
            <span className="text-center pr-2">Action</span>
          </div>

          {items.length === 0 && (
            <p className="text-center text-sm text-slate-400 py-8 italic">No items yet.</p>
          )}

          {items.map((item, idx) => (
            <div
              key={`detail-${idx}`}
              className="grid grid-cols-[2fr_1.4fr_1.3fr_auto] items-center px-4 py-3 gap-4 border-b border-slate-50 last:border-0"
            >
              <span className="text-[14px] text-[#2B3442]">{item.name}</span>
              <span className="text-[14px] text-[#2B3442]">{item.charge}</span>
              <div className="flex justify-center">
                <StatusBadge status={item.status} />
              </div>
              <div className="flex items-center gap-3 justify-center pr-2">
                <button
                  type="button"
                  onClick={() => openEdit(idx)}
                  className="cursor-pointer hover:opacity-75 transition-opacity"
                  aria-label="Edit"
                >
                  <Pencil size={16} color="#E89929" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteIndex(idx)}
                  className="cursor-pointer hover:opacity-75 transition-opacity"
                  aria-label="Delete"
                >
                  <Trash2 size={16} color="#C40E0E" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* footer */}
        <div className="flex justify-end gap-3 px-7 py-4 border-t border-slate-100 shrink-0 mr-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={isSaving}
            className="px-5 py-2 rounded-md text-white text-sm font-semibold cursor-pointer hover:opacity-90"
            style={{ backgroundColor: "#53B4E4" }}
          >
            {isSaving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* ── Edit item modal ── */}
      {editModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[420px] border border-slate-200">
            <h3 className="text-[16px] font-semibold text-gray-900 mb-4">Edit Charge Item</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Test / Service Name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Price (LKR)</label>
              <input
                type="text"
                inputMode="decimal"
                value={editCharge}
                onChange={(e) => setEditCharge(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setEditModal(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-semibold"
                style={{ backgroundColor: "#53B4E4" }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Add item modal ── */}
      {addItemModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[420px] border border-slate-200">
            <h3 className="text-[16px] font-semibold text-gray-900 mb-4">Add Charge Item</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Test / Service Name</label>
              <input
                type="text"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Price (LKR)</label>
              <input
                type="text"
                inputMode="decimal"
                value={addCharge}
                onChange={(e) => setAddCharge(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={addStatus}
                onChange={(e) => setAddStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setAddItemModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddItem}
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-semibold"
                style={{ backgroundColor: "#53B4E4" }}
              >
                Add charge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete confirm modal ── */}
      {deleteIndex !== null && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[400px] border border-slate-200">
            <h3 className="text-[16px] font-semibold text-gray-900 mb-2">Confirm Delete</h3>
            <p className="text-sm text-gray-600 mb-6">
              Remove &ldquo;{items[deleteIndex]?.name}&rdquo; from {section.title}?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setDeleteIndex(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-semibold"
                style={{ backgroundColor: "#C40E0E" }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════ */
export default function ServiceLabPricing() {
  const [pricingData, setPricingData] = useState([]);
  const [isLoadingPricing, setIsLoadingPricing] = useState(true);
  const [detailIndex, setDetailIndex]   = useState(null); // which card's detail is open
  const [addChargeModal, setAddChargeModal] = useState(false);
  const [newChargeType, setNewChargeType]   = useState("");
  const [editSectionIndex, setEditSectionIndex] = useState(null);
  const [editSectionTitle, setEditSectionTitle] = useState("");
  const [deleteSectionIndex, setDeleteSectionIndex] = useState(null);

  useEffect(() => {
    const loadPricing = async () => {
      try {
        const fetchSections = async () => {
          const response = await fetch(API_BASE_URL);
          if (!response.ok) {
            throw new Error("Failed to load pricing sections");
          }
          const data = await response.json();
          return Array.isArray(data) ? data : [];
        };

        let sections = await fetchSections();

        if (sections.length === 0) {
          const seedResponse = await fetch(`${API_BASE_URL}/seed-defaults`, { method: "POST" });
          if (!seedResponse.ok) {
            throw new Error("Failed to seed default pricing data");
          }
          sections = await fetchSections();
        }

        setPricingData(sections.map(mapApiSectionToUi));
      } catch {
        alert("Cannot connect to backend. Please check server.");
        setPricingData([]);
      } finally {
        setIsLoadingPricing(false);
      }
    };

    loadPricing();
  }, []);

  /* save edited items back into pricingData */
  const handleDetailSave = async (sectionIndex, updatedItems) => {
    const section = pricingData[sectionIndex];
    if (!section) return false;

    try {
      const res = await fetch(`${API_BASE_URL}/${section.sectionKey}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildSectionPayload(section.title, updatedItems)),
      });

      if (!res.ok) {
        alert("Failed to save pricing changes.");
        return false;
      }

      const savedSection = await res.json();
      const mappedSection = mapApiSectionToUi(savedSection);

      setPricingData((prev) =>
        prev.map((s, i) => (i === sectionIndex ? { ...s, ...mappedSection } : s))
      );
      return true;
    } catch {
      alert("Cannot connect to backend. Please check server.");
      return false;
    }
  };

  const handleSaveCharge = async () => {
    const trimmedType = newChargeType.trim();
    if (!trimmedType) return;

    const normalizedTitle = trimmedType;
    const sectionKey = toSectionKey(normalizedTitle);

    try {
      const res = await fetch(`${API_BASE_URL}/section`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sectionKey,
          sectionTitle: normalizedTitle,
        }),
      });

      if (!res.ok) {
        alert("Failed to save section.");
        return;
      }
    } catch {
      alert("Cannot connect to backend. Please check server.");
      return;
    }

    setPricingData((prev) => {
      const exists = prev.some(
        (s) => s.title.toLowerCase() === normalizedTitle.toLowerCase()
      );
      if (exists) return prev;
      return [
        ...prev,
        {
          sectionKey,
          title: normalizedTitle,
          icon: getSectionIcon(normalizedTitle),
          items: [],
        },
      ];
    });

    setAddChargeModal(false);
    setNewChargeType("");
  };

  const openEditSectionModal = (index) => {
    const section = pricingData[index];
    if (!section) return;
    setEditSectionIndex(index);
    setEditSectionTitle(section.title);
  };

  const handleEditSectionTitle = async () => {
    if (editSectionIndex === null) return;
    const section = pricingData[editSectionIndex];
    if (!section) return;

    const trimmedTitle = editSectionTitle.trim();
    if (!trimmedTitle || trimmedTitle === section.title) {
      setEditSectionIndex(null);
      setEditSectionTitle("");
      return;
    }

    const isDuplicate = pricingData.some(
      (s, i) => i !== editSectionIndex && s.title.toLowerCase() === trimmedTitle.toLowerCase()
    );
    if (isDuplicate) {
      alert("Section title already exists.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/section`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sectionKey: section.sectionKey,
          sectionTitle: trimmedTitle,
        }),
      });

      if (!res.ok) {
        alert("Failed to update section title.");
        return;
      }

      setPricingData((prev) =>
        prev.map((s, i) =>
          i === editSectionIndex
            ? {
                ...s,
                title: trimmedTitle,
                icon: getSectionIcon(trimmedTitle),
              }
            : s
        )
      );
      setEditSectionIndex(null);
      setEditSectionTitle("");
    } catch {
      alert("Cannot connect to backend. Please check server.");
    }
  };

  const openDeleteSectionModal = (index) => {
    const section = pricingData[index];
    if (!section) return;
    setDeleteSectionIndex(index);
  };

  const handleDeleteSection = async () => {
    if (deleteSectionIndex === null) return;
    const section = pricingData[deleteSectionIndex];
    if (!section) return;

    try {
      const res = await fetch(`${API_BASE_URL}/section/${encodeURIComponent(section.sectionKey)}`, {
        method: "DELETE",
      });

      if (!res.ok && res.status !== 404) {
        alert("Failed to delete section.");
        return;
      }

      setPricingData((prev) => prev.filter((_, i) => i !== deleteSectionIndex));

      setDetailIndex((prev) => {
        if (prev === null) return prev;
        if (prev === deleteSectionIndex) return null;
        if (prev > deleteSectionIndex) return prev - 1;
        return prev;
      });

      setDeleteSectionIndex(null);
    } catch {
      alert("Cannot connect to backend. Please check server.");
    }
  };

  return (
    <div className="w-[calc(100%+3rem)] min-h-full bg-[#F9F9F9] -mx-6 -my-6 px-6 py-6">
      {/* Header */}
      <div className="px-6 pt-3">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[17px] font-semibold text-[#9097a1]">
            <Link to="/admin/settings" className="transition hover:text-[#57b6e6]">Settings</Link>
            <ChevronRight size={16} />
            <h1 className="font-bold text-[#111318]">Service &amp; Lab Pricing</h1>
          </div>

          <button
            type="button"
            onClick={() => { setNewChargeType(""); setAddChargeModal(true); }}
            className="inline-flex mr-3 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: "#53B4E4" }}
          >
            <Plus size={16} />
            Add section
          </button>
        </div>
      </div>

      {/* Cards grid */}
      <div className="pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-20 gap-y-10 mr-15 ml-15">
          {isLoadingPricing
            ? Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={`pricing-skeleton-${idx}`}
                  className="h-[220px] animate-pulse rounded-[28px] border border-slate-100 bg-white"
                />
              ))
            : pricingData.map((card, index) => (
                <PricingCard
                  key={`${card.title}-${index}`}
                  title={card.title}
                  items={card.items}
                  onArrowClick={() => setDetailIndex(index)}
                  onEditHeading={() => openEditSectionModal(index)}
                  onDeleteSection={() => openDeleteSectionModal(index)}
                />
              ))}
        </div>
      </div>

      {/* Edit section modal */}
      {editSectionIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[420px] border border-slate-200">
            <h3 className="text-[16px] font-semibold text-gray-900 mb-4">Edit Section</h3>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-1">Section Title</label>
              <input
                type="text"
                value={editSectionTitle}
                onChange={(e) => setEditSectionTitle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditSectionIndex(null);
                  setEditSectionTitle("");
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleEditSectionTitle}
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-semibold"
                style={{ backgroundColor: "#53B4E4" }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete section modal */}
      {deleteSectionIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[420px] border border-slate-200">
            <h3 className="text-[16px] font-semibold text-gray-900 mb-2">Delete Section</h3>
            <p className="text-sm text-gray-600 mb-6">
              Remove &ldquo;{pricingData[deleteSectionIndex]?.title}&rdquo; section?
            </p>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setDeleteSectionIndex(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSection}
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-semibold"
                style={{ backgroundColor: "#C40E0E" }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail modal */}
      {detailIndex !== null && (
        <DetailModal
          sectionIndex={detailIndex}
          pricingData={pricingData}
          onClose={() => setDetailIndex(null)}
          onSave={handleDetailSave}
        />
      )}

      {/* Add charge type modal */}
      {addChargeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[430px] border border-slate-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Add New Charge</h3>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Charge Type</label>
              <input
                type="text"
                value={newChargeType}
                onChange={(e) => setNewChargeType(e.target.value)}
                className="w-[340px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => { setAddChargeModal(false); setNewChargeType(""); }}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCharge}
                className="px-4 py-2 text-white rounded-md cursor-pointer"
                style={{ backgroundColor: "#53B4E4" }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}