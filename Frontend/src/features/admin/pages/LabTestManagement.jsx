import React, { useEffect, useState } from "react";
import { FlaskConical, Pencil, Trash2, Plus, ChevronRight, AlertCircle, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import customSwal from '../../../utils/customSwal.js';

const STATUS_ACTIVE = "#2EB67D";
const STATUS_INACTIVE = "#E89929";

const API_HOST = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const API_BASE_URL = `${API_HOST}/api/admin/lab-tests`;

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (e) {
    return {};
  }
};

const SAMPLE_TYPES = ["BLOOD", "URINE", "STOOL", "SWAB", "TISSUE", "SERUM", "CELLS", "CULTURE"];
const RESULT_TYPES = ["NUMERIC", "MULTIPLE_NUMERIC", "TEXT", "FILE", "POSITIVE_NEGATIVE", "TEXT_REPORT", "STRUCTURED_TEXT", "SENSITIVITY_TABLE"];
const LAB_CATEGORIES = ["BIOCHEMISTRY", "HEMATOLOGY", "MICROBIOLOGY", "IMMUNOLOGY", "PATHOLOGY"];

function formatCategoryName(cat) {
  if (!cat) return "";
  return cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase();
}

function generateTestCode(name, existingTests) {
  if (!name || name.trim().length < 2) return "";
  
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
  
  let maxSuffix = 20;
  if (Array.isArray(existingTests)) {
    existingTests.forEach((t) => {
      if (t.code && t.code.toUpperCase().startsWith(prefix)) {
        const numPart = t.code.replace(/[^0-9]/g, '');
        if (numPart) {
          const num = parseInt(numPart, 10);
          if (!isNaN(num) && num > maxSuffix) {
            maxSuffix = num;
          }
        }
      }
    });
  }
  
  const nextNum = maxSuffix + 1;
  const suffix = String(nextNum).padStart(3, '0');
  
  return `${prefix}${suffix}`;
}

function StatusBadge({ active }) {
  return (
    <span
      className="inline-block rounded-lg px-4 py-1 text-[13px] font-medium text-white min-w-[90px] text-center"
      style={{ backgroundColor: active ? STATUS_ACTIVE : STATUS_INACTIVE }}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

/* ── Param pills: shows up to 3 param names then a +N more badge ── */
const MAX_VISIBLE_PILLS = 3;
const DEFAULT_ANTIBIOTICS = [
  "Ampicillin", "Amoxicillin", "Ciprofloxacin", "Gentamicin", "Ceftriaxone",
  "Cotrimoxazole", "Meropenem", "Azithromycin", "Clindamycin", "Metronidazole"
];

function ParamPills({ parameterSchema, resultType }) {
  let params = [];
  if (parameterSchema) {
    try { params = JSON.parse(parameterSchema); } catch { params = []; }
    if (!Array.isArray(params)) params = [];
  }

  if (params.length === 0) {
    if (resultType === "SENSITIVITY_TABLE") {
      params = DEFAULT_ANTIBIOTICS.map(name => ({ name }));
    } else if (resultType === "STRUCTURED_TEXT") {
      return (
        <span className="inline-block rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-700 leading-tight">
          Structured Template
        </span>
      );
    } else if (resultType === "POSITIVE_NEGATIVE") {
      return (
        <span className="inline-block rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 leading-tight">
          Positive / Negative
        </span>
      );
    } else if (resultType === "FILE") {
      return (
        <span className="inline-block rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 leading-tight">
          File Upload Report
        </span>
      );
    } else if (resultType === "TEXT_REPORT" || resultType === "TEXT") {
      return (
        <span className="inline-block rounded-md bg-slate-50 border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 leading-tight">
          Narrative Text
        </span>
      );
    } else {
      return <span className="text-[12px] text-gray-400 italic">—</span>;
    }
  }

  const visible = params.slice(0, MAX_VISIBLE_PILLS);
  const overflow = params.length - MAX_VISIBLE_PILLS;

  return (
    <div className="flex flex-wrap gap-1">
      {visible.map((p, i) => (
        <span
          key={i}
          title={p.name}
          className="inline-block max-w-[120px] truncate rounded-md bg-blue-50 border border-blue-100 px-2 py-0.5 text-[11px] font-semibold text-[#061E8A] leading-tight"
        >
          {p.name || `param ${i + 1}`}
        </span>
      ))}
      {overflow > 0 && (
        <span className="inline-block rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-500 leading-tight">
          +{overflow} more
        </span>
      )}
    </div>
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
        <div className="grid grid-cols-[2.2fr_1fr_1fr_1fr_30px] gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">
          <span>Name</span>
          <span>Unit</span>
          <span>Low Limit</span>
          <span>High Limit</span>
          <span></span>
        </div>

        {params.map((row, idx) => (
          <div key={`param-row-${idx}`} className="grid grid-cols-[2.2fr_1fr_1fr_1fr_30px] gap-2 items-center">
            <input
              type="text"
              placeholder="e.g. Glucose"
              value={row.name}
              onChange={(e) => updateRow(idx, "name", e.target.value)}
              className="px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-400 font-semibold"
            />
            <input
              type="text"
              placeholder="mg/dL"
              value={row.unit}
              onChange={(e) => updateRow(idx, "unit", e.target.value)}
              className="px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-400"
            />
            <input
              type="number"
              step="any"
              placeholder="Low"
              value={row.refLow}
              onChange={(e) => updateRow(idx, "refLow", e.target.value)}
              className="px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-400 text-center font-semibold"
            />
            <input
              type="number"
              step="any"
              placeholder="High"
              value={row.refHigh}
              onChange={(e) => updateRow(idx, "refHigh", e.target.value)}
              className="px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-400 text-center font-semibold"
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
          <p className="text-center text-[11px] text-slate-400 py-3 italic bg-white rounded border border-dashed border-gray-200">
            No parameters defined. Add at least one parameter row for numeric results.
          </p>
        )}
      </div>
    </div>
  );
}

export default function LabTestManagement() {
  const [allTests, setAllTests] = useState([]);
  const [activeTab, setActiveTab] = useState("BIOCHEMISTRY");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  /* Modals */
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalItem, setEditModalItem] = useState(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = useState(null);

  /* Form States */
  const [testName, setTestName] = useState("");
  const [testCode, setTestCode] = useState("");
  const [sampleType, setSampleType] = useState("BLOOD");
  const [resultType, setResultType] = useState("NUMERIC");
  const [isActive, setIsActive] = useState(true);
  const [parameters, setParameters] = useState([]);
  const [isManualCode, setIsManualCode] = useState(false);

  const fetchTests = async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const response = await fetch(API_BASE_URL, { headers: getAuthHeader() });
      if (!response.ok) throw new Error("Failed to load lab tests");
      const data = await response.json();
      setAllTests(Array.isArray(data) ? data : []);
    } catch (e) {
      setErrorMsg(e.message || "Something went wrong while fetching data.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTests();
  }, []);

  const handleOpenAdd = () => {
    setTestName("");
    setTestCode("");
    setSampleType("BLOOD");
    setResultType("NUMERIC");
    setIsActive(true);
    setParameters([]);
    setIsManualCode(false);
    setAddModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditModalItem(item);
    setTestName(item.name);
    setTestCode(item.code);
    setSampleType(item.sampleType || "BLOOD");
    setResultType(item.resultType || "NUMERIC");
    setIsActive(item.active);
    let parsedParams = [];
    if (item.parameterSchema) {
      try {
        parsedParams = JSON.parse(item.parameterSchema);
      } catch (e) {
        parsedParams = [];
      }
    }
    setParameters(parsedParams);
    setIsManualCode(true);
  };

  const handleNameChange = (e) => {
    const val = e.target.value;
    setTestName(val);
    if (!isManualCode || val.trim().length === 0) {
      setTestCode(generateTestCode(val, allTests));
      setIsManualCode(false);
    }
  };

  const handleCodeChange = (e) => {
    setTestCode(e.target.value.toUpperCase());
    setIsManualCode(true);
  };

  const handleSaveAdd = async (e) => {
    e.preventDefault();
    if (!testName.trim() || !testCode.trim()) return;

    const payload = {
      code: testCode.trim().toUpperCase(),
      name: testName.trim(),
      labCategory: activeTab,
      sampleType,
      resultType,
      active: isActive,
      parameterSchema: parameters.length > 0 ? JSON.stringify(parameters) : ""
    };

    try {
      const response = await fetch(API_BASE_URL, {
        method: "POST",
        headers: { ...getAuthHeader(), "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        customSwal.error(errorData.message || "Failed to create lab test.");
        return;
      }

      customSwal.success("Lab test created successfully.");
      setAddModalOpen(false);
      fetchTests();
    } catch {
      customSwal.error("Error occurred. Please verify backend connectivity.");
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!testName.trim() || !testCode.trim()) return;

    const payload = {
      code: testCode.trim().toUpperCase(),
      name: testName.trim(),
      labCategory: activeTab,
      sampleType,
      resultType,
      active: isActive,
      parameterSchema: parameters.length > 0 ? JSON.stringify(parameters) : ""
    };

    try {
      const response = await fetch(`${API_BASE_URL}/${editModalItem.id}`, {
        method: "PUT",
        headers: { ...getAuthHeader(), "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        customSwal.error(errorData.message || "Failed to update lab test.");
        return;
      }

      customSwal.success("Lab test updated successfully.");
      setEditModalItem(null);
      fetchTests();
    } catch {
      customSwal.error("Error occurred. Please verify backend connectivity.");
    }
  };

  const handleDeleteItem = async () => {
    if (!deleteConfirmItem) return;

    try {
      const response = await fetch(`${API_BASE_URL}/${deleteConfirmItem.id}`, {
        method: "DELETE",
        headers: getAuthHeader(),
      });

      if (!response.ok) throw new Error("Failed to delete test");
      customSwal.success("Lab test deleted successfully.");
      setDeleteConfirmItem(null);
      fetchTests();
    } catch (e) {
      customSwal.error(e.message || "Failed to delete test.");
    }
  };

  const currentCategoryTests = allTests.filter(t => t.labCategory === activeTab);

  return (
    <div className="w-[calc(100%+3rem)] min-h-full bg-[#F9F9F9] -mx-6 -my-6 px-6 py-6 font-sans">
      {/* Breadcrumbs */}
      <div className="mb-6 px-6 pt-2">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#64748B] mb-2">
          <Link to="/admin/settings" className="hover:text-[#061E8A] transition-colors">SETTINGS</Link>
          <ChevronRight size={14} className="text-[#CBD5E1]" />
          <span className="text-[#061E8A]">LAB TEST CONFIGURATION</span>
        </div>
        
        <div className="flex items-end justify-between mb-8">
          <div>
            <h1 className="text-[26px] font-bold text-[#061E8A] tracking-tight mb-1.5">
              Lab Test Management
            </h1>
            <p className="text-[14px] text-[#64748B] font-medium">
              Create and manage medical parameters, sample types, and result entries for clinical tests.
            </p>
          </div>

          <div className="flex items-center gap-8">
            <div className="flex bg-white p-1 rounded-xl shadow-sm border border-gray-100">
              {LAB_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveTab(cat)}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                    activeTab === cat
                      ? "bg-[#061E8A] text-white shadow-sm"
                      : "text-gray-500 hover:text-[#061E8A] hover:bg-slate-50"
                  }`}
                >
                  {formatCategoryName(cat)}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-lg hover:shadow-xl transition-all active:scale-95 cursor-pointer h-[42px] bg-[#061E8A] hover:bg-[#04155f] shrink-0 whitespace-nowrap"
            >
              <Plus size={18} />
              Add Lab Test
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="px-6 pb-8">
        {errorMsg && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-2xl flex items-center gap-2 border border-red-100 text-sm">
            <AlertCircle size={18} />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="bg-white rounded-[32px] shadow-sm border border-slate-100 overflow-hidden">
          <div className="grid grid-cols-[1fr_0.7fr_0.9fr_1.1fr_2fr_0.8fr_80px] bg-[#F4F6F8] border-b border-gray-100 px-6 py-4 text-[12px] font-bold text-gray-500 uppercase tracking-wider gap-4">
            <span>Test Name</span>
            <span>Code</span>
            <span>Sample Type</span>
            <span>Result/Input Type</span>
            <span>Parameters</span>
            <span className="text-center">Status</span>
            <span className="text-right pr-2">Action</span>
          </div>

          {isLoading ? (
            <div className="py-20 text-center text-slate-400">
              <Sparkles className="animate-spin text-[#061E8A] mx-auto mb-3" size={24} />
              <p className="text-sm font-semibold">Loading test definitions...</p>
            </div>
          ) : currentCategoryTests.length === 0 ? (
            <div className="py-20 text-center text-slate-400">
              <FlaskConical className="mx-auto mb-3 opacity-35" size={32} />
              <p className="text-sm font-medium italic">No tests created under {formatCategoryName(activeTab)} yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {currentCategoryTests.map((test) => (
                  <div key={test.id} className="grid grid-cols-[1fr_0.7fr_0.9fr_1.1fr_2fr_0.8fr_80px] items-start px-6 py-4 gap-4 hover:bg-slate-50/50 transition-colors">
                    <span className="text-[14px] text-gray-900 font-semibold truncate pt-0.5" title={test.name}>{test.name}</span>
                    <span className="text-[13px] font-mono font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded w-fit mt-0.5">{test.code}</span>
                    <span className="text-[13px] font-medium text-gray-600 pt-0.5">{test.sampleType || "BLOOD"}</span>
                    <span className="text-[13px] font-medium text-gray-600 pt-0.5">{test.resultType || "NUMERIC"}</span>
                    <ParamPills parameterSchema={test.parameterSchema} resultType={test.resultType} />
                    <div className="flex justify-center pt-0.5">
                      <StatusBadge active={test.active} />
                    </div>
                    <div className="flex items-center gap-3 justify-end pr-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(test)}
                        className="cursor-pointer hover:opacity-75 transition-opacity"
                        aria-label="Edit"
                      >
                        <Pencil size={16} color="#E89929" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmItem(test)}
                        className="cursor-pointer hover:opacity-75 transition-opacity"
                        aria-label="Delete"
                      >
                        <Trash2 size={16} color="#C40E0E" />
                      </button>
                    </div>
                  </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Add test modal ── */}
      {addModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 ">
          <form onSubmit={handleSaveAdd} className="bg-white rounded-2xl shadow-2xl p-6 w-[94%] max-w-[500px] max-h-[92vh] overflow-y-auto border border-slate-200">
            <h3 className="text-[17px] font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Plus size={18} className="text-[#061E8A]" /> Add Laboratory Test
            </h3>

            <div className="mb-4">
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Test Name</label>
              <input
                type="text"
                required
                value={testName}
                onChange={handleNameChange}
                placeholder="e.g. Fasting Blood Sugar"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-medium"
              />
            </div>

            <div className="mb-4">
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Test Code</label>
              <input
                type="text"
                required
                value={testCode}
                onChange={handleCodeChange}
                placeholder="Auto-generated e.g. FBS021"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-mono font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Sample Type</label>
                <select
                  value={sampleType}
                  onChange={(e) => setSampleType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
                >
                  {SAMPLE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Input Result Type</label>
                <select
                  value={resultType}
                  onChange={(e) => setResultType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
                >
                  {RESULT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div className="mb-4">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-xs font-bold text-gray-600 uppercase tracking-wider">Active for Doctor Selection</span>
              </label>
            </div>

            {/* Parameter Builder */}
            <ParameterBuilder params={parameters} setParams={setParameters} testName={testName} />

            <div className="flex gap-3 justify-end pt-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-bold bg-[#061E8A] hover:bg-[#04155f]"
              >
                Save Test
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Edit test modal ── */}
      {editModalItem && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 ">
          <form onSubmit={handleSaveEdit} className="bg-white rounded-2xl shadow-2xl p-6 w-[94%] max-w-[500px] max-h-[92vh] overflow-y-auto border border-slate-200">
            <h3 className="text-[17px] font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Pencil size={18} className="text-[#E89929]" /> Edit Laboratory Test
            </h3>

            <div className="mb-4">
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Test Name</label>
              <input
                type="text"
                required
                value={testName}
                onChange={handleNameChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-medium"
              />
            </div>

            <div className="mb-4">
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Test Code</label>
              <input
                type="text"
                required
                value={testCode}
                onChange={handleCodeChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm font-mono font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Sample Type</label>
                <select
                  value={sampleType}
                  onChange={(e) => setSampleType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
                >
                  {SAMPLE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Input Result Type</label>
                <select
                  value={resultType}
                  onChange={(e) => setResultType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
                >
                  {RESULT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div className="mb-4">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-xs font-bold text-gray-600 uppercase tracking-wider">Active for Doctor Selection</span>
              </label>
            </div>

            {/* Parameter Builder */}
            <ParameterBuilder params={parameters} setParams={setParameters} testName={testName} />

            <div className="flex gap-3 justify-end pt-2">
              <button
                type="button"
                onClick={() => setEditModalItem(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-bold bg-[#061E8A] hover:bg-[#04155f]"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Delete confirm modal ── */}
      {deleteConfirmItem && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 ">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[400px] border border-slate-200">
            <h3 className="text-[16px] font-bold text-gray-900 mb-2">Confirm Delete</h3>
            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to delete test &ldquo;{deleteConfirmItem.name}&rdquo;? This will also remove its pricing record.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setDeleteConfirmItem(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteItem}
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-bold bg-[#C40E0E] hover:bg-red-800"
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
