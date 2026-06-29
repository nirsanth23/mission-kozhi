import React, { useEffect, useState } from "react";
import { FlaskConical, Bed, ScanLine, Stethoscope, ArrowRight, Pencil, Trash2, Plus, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

/* ── small helpers ── */
const STATUS_ACTIVE   = "#2EB67D";
const STATUS_INACTIVE = "#E89929";
const API_HOST = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const API_BASE_URL_NURSE = `${API_HOST}/api/admin/service-nurse-pricing`;
const API_BASE_URL_LAB = `${API_HOST}/api/admin/service-lab-pricing`;
const API_BASE_URL_OTHER = `${API_HOST}/api/admin/service-other-pricing`;

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (e) {
    return {};
  }
};

function toSectionKey(title) {
  return String(title || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

function getSectionIcon(title) {
  const t = String(title || "").toLowerCase();
  if (t.includes("ward")) return <Bed size={18} className="text-[#061E8A]" />;
  if (t.includes("scan") || t.includes("x-ray") || t.includes("mri")) {
    return <ScanLine size={18} className="text-[#061E8A]" />;
  }
  if (t.includes("procedure")) return <Stethoscope size={18} className="text-[#061E8A]" />;
  if (t.includes("ambulance") || t.includes("service") || t.includes("other")) {
    return <ArrowRight size={18} className="text-[#061E8A]" />;
  }
  return <FlaskConical size={18} className="text-[#061E8A]" />;
}

function formatCharge(charge) {
  const n = Number(charge);
  if (Number.isNaN(n)) return "0.00";
  return n.toFixed(2);
}

function generateTestCode(name, pricingData) {
  if (!name || name.trim().length < 2) return "";
  
  // Extract 3-letter prefix
  const words = name.toUpperCase().replace(/[^A-Z ]/g, '').split(' ').filter(Boolean);
  let prefix = "";
  if (words.length >= 3) {
    prefix = words[0][0] + words[1][0] + words[2][0];
  } else if (words.length === 2) {
    prefix = words[0][0] + words[0][Math.min(1, words[0].length - 1)] + words[1][0];
  } else if (words.length === 1) {
    prefix = words[0].substring(0, 3);
  }
  
  if (prefix.length < 3) {
    prefix = (prefix + "XXX").substring(0, 3);
  }
  
  // Parse all existing test codes to find the maximum 3-digit suffix
  let maxSuffix = 20; // default start sequence
  if (Array.isArray(pricingData)) {
    pricingData.forEach((section) => {
      if (Array.isArray(section.items)) {
        section.items.forEach((item) => {
          if (item.testCode) {
            const numPart = item.testCode.replace(/[^0-9]/g, '');
            if (numPart) {
              const num = parseInt(numPart, 10);
              if (!isNaN(num) && num > maxSuffix) {
                maxSuffix = num;
              }
            }
          }
        });
      }
    });
  }
  
  const nextNum = maxSuffix + 1;
  const suffix = String(nextNum).padStart(3, '0');
  
  return `${prefix}${suffix}`;
}

function mapApiSectionToUi(section) {
  return {
    sectionKey: section.sectionKey || toSectionKey(section.title),
    title: section.title,
    category: section.category,
    icon: getSectionIcon(section.title),
    items: (section.items || []).map((item) => {
      let parsedParams = [];
      if (item.parameterSchema) {
        try {
          parsedParams = JSON.parse(item.parameterSchema);
        } catch (e) {
          parsedParams = [];
        }
      }
      return {
        id: item.id,
        name: item.name,
        testCode: item.testCode,
        charge: formatCharge(item.charge),
        status: item.status || "Active",
        displayOrder: item.displayOrder,
        sampleType: item.sampleType || "BLOOD",
        resultType: item.resultType || "NUMERIC",
        parameterSchema: item.parameterSchema || "",
        parameters: parsedParams,
      };
    }),
  };
}

function buildSectionPayload(sectionTitle, items) {
  return {
    sectionTitle,
    items: items.map((item) => ({
      name: item.name,
      testCode: item.testCode,
      charge: Number(item.charge),
      status: item.status,
      sampleType: item.sampleType,
      resultType: item.resultType,
      parameterSchema: item.parameters ? JSON.stringify(item.parameters) : "",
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

/* ── parameter builder sub-component ── */
function ParameterBuilder({ params, setParams, testName }) {
  const addRow = () => {
    setParams((prev) => [...prev, { name: "", unit: "unit", refLow: 0, refHigh: 100 }]);
  };

  const removeRow = (idx) => {
    setParams((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateRow = (idx, field, val) => {
    setParams((prev) =>
      prev.map((row, i) => {
        if (i === idx) {
          let parsedVal = val;
          if (field === 'refLow' || field === 'refHigh') {
            parsedVal = val === '' ? '' : parseFloat(val);
          }
          return { ...row, [field]: parsedVal };
        }
        return row;
      })
    );
  };

  // Auto-populate first row if empty and a testName exists
  useEffect(() => {
    if (params.length === 0 && testName && testName.trim()) {
      setParams([{ name: testName.trim(), unit: "unit", refLow: 0, refHigh: 100 }]);
    }
  }, [testName]);

  return (
    <div className="border border-slate-100 rounded-xl p-4 bg-slate-50/50 mb-4 max-h-[220px] overflow-y-auto">
      <div className="flex items-center justify-between mb-3">
        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Test Parameters ({params.length})</label>
        <button
          type="button"
          onClick={addRow}
          className="text-xs font-bold text-[#061E8A] bg-white border border-[#061E8A]/20 hover:bg-blue-50/30 rounded-md px-2 py-1 flex items-center gap-1 cursor-pointer transition-colors"
        >
          <Plus size={12} /> Add Field
        </button>
      </div>

      <div className="space-y-2">
        <div className="grid grid-cols-[2fr_1fr_1fr_1fr_30px] gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">
          <span>Name</span>
          <span>Unit</span>
          <span>Low</span>
          <span>High</span>
          <span></span>
        </div>

        {params.map((row, idx) => (
          <div key={`param-row-${idx}`} className="grid grid-cols-[2fr_1fr_1fr_1fr_30px] gap-2 items-center">
            <input
              type="text"
              placeholder="e.g. WBC"
              value={row.name}
              onChange={(e) => updateRow(idx, "name", e.target.value)}
              className="px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-400 font-semibold"
            />
            <input
              type="text"
              placeholder="unit"
              value={row.unit}
              onChange={(e) => updateRow(idx, "unit", e.target.value)}
              className="px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-400"
            />
            <input
              type="number"
              step="any"
              placeholder="Low"
              value={row.refLow}
              onChange={(e) => updateRow(idx, "refLow", e.target.value)}
              className="px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-400 text-center font-semibold"
            />
            <input
              type="number"
              step="any"
              placeholder="High"
              value={row.refHigh}
              onChange={(e) => updateRow(idx, "refHigh", e.target.value)}
              className="px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-400 text-center font-semibold"
            />
            <button
              type="button"
              onClick={() => removeRow(idx)}
              className="text-red-500 hover:text-red-700 p-1 flex justify-center cursor-pointer"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}

        {params.length === 0 && (
          <p className="text-center text-[11px] text-slate-400 py-2 italic bg-white rounded border border-dashed border-gray-200">
            No parameters defined yet. Add at least one row.
          </p>
        )}
      </div>
    </div>
  );
}

/* ── summary card shown on the overview ── */
function PricingCard({ title, items, activeTab, onArrowClick, onEditHeading, onDeleteSection }) {
  const previewItems = items.slice(0, 3);
  const remainingCount = items.length > 3 ? items.length - 3 : 0;

  return (
    <div className="group bg-white rounded-[32px] shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-slate-100 h-full flex flex-col relative">
      <div className="px-7 pt-6 pb-4 flex-1">
        <div className="mb-5 flex items-center justify-between gap-2">
          <div className="flex flex-col">
            <h3 className="text-[17px] font-bold text-[#1E1E1E] group-hover:text-[#061E8A] transition-colors">{title}</h3>
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">{items.length} items</span>
          </div>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onEditHeading}
              className="p-1.5 rounded-full hover:bg-orange-50 text-[#E89929] transition-colors"
              title="Edit title"
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              onClick={onDeleteSection}
              className="p-1.5 rounded-full hover:bg-red-50 text-[#C40E0E] transition-colors"
              title="Delete section"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        <div className="space-y-3.5">
          <div className="grid grid-cols-[1fr_auto] text-[11px] font-bold text-slate-400 uppercase tracking-widest px-1">
            <span>{activeTab === "lab" ? "Test" : "Type"}</span>
            <span className="text-right">Charge (LKR)</span>
          </div>
          
          {previewItems.length > 0 ? (
            previewItems.map((it, i) => (
              <div key={i} className="flex items-center justify-between group/item py-1">
                <div className="flex items-center gap-2 overflow-hidden">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#061E8A]/40 group-hover/item:bg-[#061E8A] transition-colors" />
                  <span className="text-[14px] text-[#2B3442] truncate font-medium">{it.name}</span>
                </div>
                <span className="text-[14px] font-bold text-[#111318] tabular-nums">{it.charge}</span>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-400 italic py-2 px-1">No services added yet.</p>
          )}

          {remainingCount > 0 && (
            <p className="text-[12px] font-medium text-[#061E8A] px-1 pt-1">
              + {remainingCount} more services...
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onArrowClick}
        className="w-full py-4 bg-[#061E8A]/5 group-hover:bg-[#061E8A] transition-all duration-300 flex items-center justify-center gap-2 text-[#061E8A] group-hover:text-white font-bold text-sm"
      >
        Manage Pricing
        <ArrowRight size={18} className="transform group-hover:translate-x-1 transition-transform" />
      </button>
    </div>
  );
}

/* ── detailed list modal ── */
function DetailModal({ sectionIndex, pricingData, activeTab, onClose, onSave }) {
  const section = pricingData[sectionIndex];

  /* local copy so edits are staged */
  const [items, setItems] = useState(() =>
    section.items.map((it) => ({ ...it }))
  );

  /* edit state */
  const [editModal, setEditModal]   = useState(null); // { itemIndex }
  const [editName, setEditName]     = useState("");
  const [editTestCode, setEditTestCode] = useState("");
  const [editCharge, setEditCharge] = useState("");
  const [editStatus, setEditStatus] = useState("Active");
  const [editSampleType, setEditSampleType] = useState("BLOOD");
  const [editResultType, setEditResultType] = useState("NUMERIC");
  const [editParams, setEditParams] = useState([]);
  const [isManualEditTestCode, setIsManualEditTestCode] = useState(false);

  const [addItemModal, setAddItemModal] = useState(false);
  const [addName, setAddName] = useState("");
  const [addTestCode, setAddTestCode] = useState("");
  const [addCharge, setAddCharge] = useState("");
  const [addStatus, setAddStatus] = useState("Active");
  const [addSampleType, setAddSampleType] = useState("BLOOD");
  const [addResultType, setAddResultType] = useState("NUMERIC");
  const [addParams, setAddParams] = useState([]);
  const [isManualTestCode, setIsManualTestCode] = useState(false);

  /* delete confirm */
  const [deleteIndex, setDeleteIndex] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const openEdit = (idx) => {
    setEditName(items[idx].name);
    setEditTestCode(items[idx].testCode || "");
    setEditCharge(items[idx].charge);
    setEditStatus(items[idx].status);
    setEditSampleType(items[idx].sampleType || "BLOOD");
    setEditResultType(items[idx].resultType || "NUMERIC");
    setEditParams(items[idx].parameters || []);
    setIsManualEditTestCode(true); // Default to true so it doesn't auto-regenerate unless name is cleared
    setEditModal({ itemIndex: idx });
  };

  const handleEditNameChange = (e) => {
    const val = e.target.value;
    setEditName(val);
    if (!isManualEditTestCode || val.trim().length === 0) {
      setEditTestCode(generateTestCode(val, pricingData));
      setIsManualEditTestCode(false);
    }
  };

  const handleEditTestCodeChange = (e) => {
    setEditTestCode(e.target.value.toUpperCase());
    setIsManualEditTestCode(true);
  };

  const handleSaveEdit = () => {
    const trimmedName   = editName.trim();
    const numericCharge = Number(editCharge);
    if (!trimmedName || Number.isNaN(numericCharge) || numericCharge <= 0) return;

    setItems((prev) =>
      prev.map((item, i) =>
        i === editModal.itemIndex
          ? { 
              ...item, 
              name: trimmedName, 
              testCode: editTestCode.trim(), 
              charge: numericCharge.toFixed(2), 
              status: editStatus,
              sampleType: editSampleType,
              resultType: editResultType,
              parameters: (editResultType === "NUMERIC" || editResultType === "MULTIPLE_NUMERIC") ? editParams : [],
            }
          : item
      )
    );
    setEditModal(null);
  };

  const handleDelete = () => {
    setItems((prev) => prev.filter((_, i) => i !== deleteIndex));
    setDeleteIndex(null);
  };

  const handleAddNameChange = (e) => {
    const val = e.target.value;
    setAddName(val);
    if (!isManualTestCode || val.trim().length === 0) {
      setAddTestCode(generateTestCode(val, pricingData));
      setIsManualTestCode(false);
    }
  };

  const handleAddTestCodeChange = (e) => {
    setAddTestCode(e.target.value.toUpperCase());
    setIsManualTestCode(true);
  };

  const handleAddItem = () => {
    const trimmedName = addName.trim();
    const numericCharge = Number(addCharge);
    if (!trimmedName || Number.isNaN(numericCharge) || numericCharge <= 0) return;

    setItems((prev) => [
      ...prev,
      { 
        name: trimmedName, 
        testCode: addTestCode.trim(), 
        charge: numericCharge.toFixed(2), 
        status: addStatus,
        sampleType: addSampleType,
        resultType: addResultType,
        parameters: (addResultType === "NUMERIC" || addResultType === "MULTIPLE_NUMERIC") ? addParams : [],
      },
    ]);

    setAddItemModal(false);
    setAddName("");
    setAddTestCode("");
    setAddCharge("");
    setAddStatus("Active");
    setAddSampleType("BLOOD");
    setAddResultType("NUMERIC");
    setAddParams([]);
    setIsManualTestCode(false);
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
      <div className="bg-white rounded-[28px] shadow-2xl border border-slate-100 w-[94%] max-w-[840px] max-h-[88vh] flex flex-col overflow-hidden">

        {/* header */}
        <div className="flex items-center justify-between px-7 pt-6 pb-4 shrink-0">
          <h2 className="text-[17px] font-bold text-[#1E1E1E]">{section.title}</h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Add charge"
              onClick={() => {
                setAddName("");
                setAddTestCode("");
                setAddCharge("");
                setAddStatus("Active");
                setAddSampleType("BLOOD");
                setAddResultType("NUMERIC");
                setAddParams([]);
                setIsManualTestCode(false);
                setAddItemModal(true);
              }}
              className="inline-flex items-center justify-center mr-1 h-8 w-8 text-[#061E8A] cursor-pointer hover:opacity-80 "
            >
              <Plus size={20} />
            </button>
          </div>
        </div>

        {/* table */}
        <div className="overflow-y-auto flex-1 px-7 pb-2">
          {/* column headings */}
          <div className={`grid ${activeTab === "lab" ? "grid-cols-[1.5fr_0.8fr_0.9fr_1.2fr_0.8fr_0.9fr_auto]" : "grid-cols-[1.5fr_1fr_1.3fr_auto]"} bg-[#F4F6F8] rounded-xl px-4 py-3 mb-3 text-[13px] font-semibold text-[#1E1E1E] gap-4`}>
            <span>Test Name</span>
            {activeTab === "lab" && (
              <>
                <span>Code</span>
                <span className="text-center">Sample</span>
                <span className="text-center">Format</span>
              </>
            )}
            <span>Price (LKR)</span>
            <span className="text-center">Status</span>
            <span className="text-center pr-2">Action</span>
          </div>

          {items.length === 0 && (
            <p className="text-center text-sm text-slate-400 py-8 italic">No items yet.</p>
          )}

          {items.map((item, idx) => (
            <div
              key={`detail-${idx}`}
              className={`grid ${activeTab === "lab" ? "grid-cols-[1.5fr_0.8fr_0.9fr_1.2fr_0.8fr_0.9fr_auto]" : "grid-cols-[1.5fr_1fr_1.3fr_auto]"} items-center px-4 py-3 gap-4 border-b border-slate-50 last:border-0`}
            >
              <span className="text-[14px] text-[#2B3442] truncate font-semibold" title={item.name}>{item.name}</span>
              {activeTab === "lab" && (
                <>
                  <span className="text-[13px] text-gray-600 font-mono font-bold">{item.testCode || "-"}</span>
                  <span className="text-[11px] text-gray-500 bg-gray-50 border border-gray-150 rounded-md px-1.5 py-0.5 text-center font-extrabold uppercase truncate" title={item.sampleType}>{item.sampleType || "-"}</span>
                  <span className="text-[11px] text-blue-700 bg-blue-50 border border-blue-100 rounded-md px-1.5 py-0.5 text-center font-extrabold uppercase truncate" title={item.resultType}>{item.resultType || "-"}</span>
                </>
              )}
              <span className="text-[14px] text-[#2B3442] tabular-nums">{item.charge}</span>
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
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={isSaving}
            className="px-5 py-2 rounded-md text-white text-sm font-bold cursor-pointer bg-[#061E8A] hover:bg-[#04155f] transition-all"
          >
            {isSaving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* ── Edit item modal ── */}
      {editModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[85%] max-w-[460px] max-h-[92vh] overflow-y-auto border border-slate-200">
            <h3 className="text-[16px] font-bold text-gray-900 mb-4">Edit Charge Item</h3>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Test / Service Name</label>
              <input
                type="text"
                value={editName}
                onChange={handleEditNameChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-medium"
              />
            </div>

            {activeTab === "lab" && (
              <>
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Test Code</label>
                  <input
                    type="text"
                    value={editTestCode}
                    onChange={handleEditTestCodeChange}
                    placeholder="e.g. CBC001"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-mono"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Sample Type</label>
                  <select
                    value={editSampleType}
                    onChange={(e) => setEditSampleType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-semibold cursor-pointer"
                  >
                    <option value="BLOOD">BLOOD (Blood Draw)</option>
                    <option value="SERUM">SERUM (Serum Sample)</option>
                    <option value="URINE">URINE (Urine Sample)</option>
                    <option value="STOOL">STOOL (Stool Sample)</option>
                    <option value="SWAB">SWAB (Swab Test)</option>
                    <option value="TISSUE">TISSUE (Biopsy/Tissue)</option>
                    <option value="CELLS">CELLS (Cytology Smear)</option>
                    <option value="CULTURE">CULTURE (Microbiology Culture)</option>
                  </select>
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Result Format</label>
                  <select
                    value={editResultType}
                    onChange={(e) => setEditResultType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-semibold cursor-pointer"
                  >
                    <option value="NUMERIC">NUMERIC (Single Value)</option>
                    <option value="MULTIPLE_NUMERIC">MULTIPLE_NUMERIC (Profile Panel)</option>
                    <option value="TEXT">TEXT (Simple Note)</option>
                    <option value="POSITIVE_NEGATIVE">POSITIVE_NEGATIVE (Screening)</option>
                    <option value="TEXT_REPORT">TEXT_REPORT (Detailed Narrative)</option>
                    <option value="STRUCTURED_TEXT">STRUCTURED_TEXT (Template Findings)</option>
                    <option value="SENSITIVITY_TABLE">SENSITIVITY_TABLE (Antibiotic Grid)</option>
                  </select>
                </div>

                {(editResultType === "NUMERIC" || editResultType === "MULTIPLE_NUMERIC") && (
                  <ParameterBuilder params={editParams} setParams={setEditParams} testName={editName} />
                )}
              </>
            )}

            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Price (LKR)</label>
              <input
                type="text"
                inputMode="decimal"
                value={editCharge}
                onChange={(e) => setEditCharge(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-semibold"
              />
            </div>

            {activeTab !== "lab" && (
              <div className="mb-6">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            )}

            <div className="flex gap-3 justify-end pt-2">
              <button
                type="button"
                onClick={() => setEditModal(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-bold bg-[#061E8A] hover:bg-[#04155f] transition-all"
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
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[85%] max-w-[460px] max-h-[92vh] overflow-y-auto border border-slate-200">
            <h3 className="text-[16px] font-bold text-gray-900 mb-4">Add Charge Item</h3>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Test / Service Name</label>
              <input
                type="text"
                value={addName}
                onChange={handleAddNameChange}
                placeholder="e.g. HbA1c test"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-medium"
              />
            </div>

            {activeTab === "lab" && (
              <>
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Test Code</label>
                  <input
                    type="text"
                    value={addTestCode}
                    onChange={handleAddTestCodeChange}
                    placeholder="Auto-generated e.g. HBA021"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-mono"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Sample Type</label>
                  <select
                    value={addSampleType}
                    onChange={(e) => setAddSampleType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-semibold cursor-pointer"
                  >
                    <option value="BLOOD">BLOOD (Blood Draw)</option>
                    <option value="SERUM">SERUM (Serum Sample)</option>
                    <option value="URINE">URINE (Urine Sample)</option>
                    <option value="STOOL">STOOL (Stool Sample)</option>
                    <option value="SWAB">SWAB (Swab Test)</option>
                    <option value="TISSUE">TISSUE (Biopsy/Tissue)</option>
                    <option value="CELLS">CELLS (Cytology Smear)</option>
                    <option value="CULTURE">CULTURE (Microbiology Culture)</option>
                  </select>
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Result Format</label>
                  <select
                    value={addResultType}
                    onChange={(e) => setAddResultType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-semibold cursor-pointer"
                  >
                    <option value="NUMERIC">NUMERIC (Single Value)</option>
                    <option value="MULTIPLE_NUMERIC">MULTIPLE_NUMERIC (Profile Panel)</option>
                    <option value="TEXT">TEXT (Simple Note)</option>
                    <option value="POSITIVE_NEGATIVE">POSITIVE_NEGATIVE (Screening)</option>
                    <option value="TEXT_REPORT">TEXT_REPORT (Detailed Narrative)</option>
                    <option value="STRUCTURED_TEXT">STRUCTURED_TEXT (Template Findings)</option>
                    <option value="SENSITIVITY_TABLE">SENSITIVITY_TABLE (Antibiotic Grid)</option>
                  </select>
                </div>

                {(addResultType === "NUMERIC" || addResultType === "MULTIPLE_NUMERIC") && (
                  <ParameterBuilder params={addParams} setParams={setAddParams} testName={addName} />
                )}
              </>
            )}

            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Price (LKR)</label>
              <input
                type="text"
                inputMode="decimal"
                value={addCharge}
                onChange={(e) => setAddCharge(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-semibold"
              />
            </div>

            {activeTab !== "lab" && (
              <div className="mb-6">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Status</label>
                <select
                  value={addStatus}
                  onChange={(e) => setAddStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            )}

            <div className="flex gap-3 justify-end pt-2">
              <button
                type="button"
                onClick={() => setAddItemModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddItem}
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-bold bg-[#061E8A] hover:bg-[#04155f] transition-all"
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
            <h3 className="text-[16px] font-bold text-gray-900 mb-2">Confirm Delete</h3>
            <p className="text-sm text-gray-600 mb-6">
              Remove &ldquo;{items[deleteIndex]?.name}&rdquo; from {section.title}?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setDeleteIndex(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-bold"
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
  const [detailIndex, setDetailIndex] = useState(null);
  const [deleteSectionIndex, setDeleteSectionIndex] = useState(null);
  const [addChargeModal, setAddChargeModal] = useState(false);
  const [newChargeType, setNewChargeType] = useState("");
  const [activeTab, setActiveTab] = useState("nurse"); // "nurse", "lab", or "other"
  
  const [editSectionIndex, setEditSectionIndex] = useState(null);
  const [editSectionTitle, setEditSectionTitle] = useState("");

  const currentApiUrl = activeTab === "nurse" 
    ? API_BASE_URL_NURSE 
    : activeTab === "lab" 
      ? API_BASE_URL_LAB 
      : API_BASE_URL_OTHER;

  useEffect(() => {
    const loadPricing = async () => {
      setIsLoadingPricing(true);
      try {
        const fetchSections = async () => {
          const response = await fetch(currentApiUrl, { headers: getAuthHeader() });
          if (!response.ok) {
            throw new Error("Failed to load pricing sections");
          }
          const data = await response.json();
          return Array.isArray(data) ? data : [];
        };

        let sections = await fetchSections();

        if (sections.length === 0) {
          const seedResponse = await fetch(`${currentApiUrl}/seed-defaults`, { method: "POST", headers: getAuthHeader() });
          if (!seedResponse.ok) {
            console.warn("Seed defaults failed or not available for this tab.");
          }
          sections = await fetchSections();
        }

        let filteredSections = sections;
        if (activeTab === "nurse") {
          filteredSections = sections.filter(s => s.sectionKey === "nursing-services" || s.sectionKey === "nursing_services" || s.category === "NURSE");
        } else if (activeTab === "lab") {
          filteredSections = sections.filter(s => s.category === "LAB" || (s.sectionKey !== "nursing-services" && s.sectionKey !== "nursing_services" && s.category !== "OTHER"));
        } else {
          filteredSections = sections.filter(s => s.category === "OTHER");
        }

        setPricingData(filteredSections.map(mapApiSectionToUi));
      } catch {
        console.error("Cannot connect to backend. Please check server.");
        setPricingData([]);
      } finally {
        setIsLoadingPricing(false);
      }
    };

    loadPricing();
  }, [activeTab, currentApiUrl]);

  /* save edited items back into pricingData */
  const handleDetailSave = async (sectionIndex, updatedItems) => {
    const section = pricingData[sectionIndex];
    if (!section) return false;

    try {
      const res = await fetch(`${currentApiUrl}/${section.sectionKey}`, {
        method: "PUT",
        headers: { ...getAuthHeader(), "Content-Type": "application/json" },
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
      const res = await fetch(`${currentApiUrl}/section`, {
        method: "POST",
        headers: { ...getAuthHeader(), "Content-Type": "application/json" },
        body: JSON.stringify({
          sectionKey,
          sectionTitle: normalizedTitle,
        }),
      });

      if (!res.ok) {
        alert("Failed to save section.");
        return;
      }

      const data = await res.json();

      setPricingData((prev) => {
        const exists = prev.some(
          (s) => s.title.toLowerCase() === normalizedTitle.toLowerCase()
        );
        if (exists) return prev;
        return [
          ...prev,
          {
            sectionKey: data.sectionKey,
            title: data.title,
            category: data.category,
            icon: getSectionIcon(data.title),
            items: [],
          },
        ];
      });
    } catch {
      alert("Cannot connect to backend. Please check server.");
      return;
    }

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
      const res = await fetch(`${currentApiUrl}/section`, {
        method: "POST",
        headers: { ...getAuthHeader(), "Content-Type": "application/json" },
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
      const res = await fetch(`${currentApiUrl}/section/${encodeURIComponent(section.sectionKey)}`, {
        method: "DELETE",
        headers: getAuthHeader(),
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
      <div className="mb-6 px-6 pt-2">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#64748B] mb-2">
          <Link to="/admin/settings" className="hover:text-[#061E8A] transition-colors">SETTINGS</Link>
          <ChevronRight size={14} className="text-[#CBD5E1]" />
          <span className="text-[#061E8A]">SERVICE &amp; LAB PRICING</span>
        </div>
        
        <div className="flex items-end justify-between mb-8">
          <div>
            <h1 className="text-[26px] font-bold text-[#061E8A] tracking-tight mb-1.5">
              Service &amp; Lab Pricing
            </h1>
            <p className="text-[14px] text-[#64748B] font-medium">
              Manage hospital fees and pricing categories.
            </p>
          </div>

          <div className="flex items-center gap-8">
            <div className="flex bg-white p-1 rounded-xl shadow-sm border border-gray-100">
              <button
                onClick={() => setActiveTab("nurse")}
                className={`px-5 py-2 text-sm font-semibold rounded-lg transition-all ${
                  activeTab === "nurse"
                    ? "bg-[#061E8A] text-white shadow-sm"
                    : "text-gray-500 hover:text-[#061E8A] hover:bg-slate-50"
                }`}
              >
                Nursing Services
              </button>
              <button
                onClick={() => setActiveTab("lab")}
                className={`px-5 py-2 text-sm font-semibold rounded-lg transition-all ${
                  activeTab === "lab"
                    ? "bg-[#061E8A] text-white shadow-sm"
                    : "text-gray-500 hover:text-[#061E8A] hover:bg-slate-50"
                }`}
              >
                Lab Test Pricing
              </button>
              <button
                onClick={() => setActiveTab("other")}
                className={`px-5 py-2 text-sm font-semibold rounded-lg transition-all ${
                  activeTab === "other"
                    ? "bg-[#061E8A] text-white shadow-sm"
                    : "text-gray-500 hover:text-[#061E8A] hover:bg-slate-50"
                }`}
              >
                Other Services
              </button>
            </div>

            <button
              type="button"
              onClick={() => { setNewChargeType(""); setAddChargeModal(true); }}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-lg hover:shadow-xl transition-all active:scale-95 cursor-pointer h-[42px] bg-[#061E8A] hover:bg-[#04155f] transition-all"
            >
              <Plus size={18} />
              {activeTab === "nurse" ? "Add Section" : activeTab === "lab" ? "Add Laboratory" : "Add Section"}
            </button>
          </div>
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
                  activeTab={activeTab}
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
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleEditSectionTitle}
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-bold bg-[#061E8A] hover:bg-[#04155f] transition-all"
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
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSection}
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-bold"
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
          activeTab={activeTab}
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
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCharge}
                className="px-4 py-2 text-white rounded-md cursor-pointer bg-[#061E8A] hover:bg-[#04155f] transition-all"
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