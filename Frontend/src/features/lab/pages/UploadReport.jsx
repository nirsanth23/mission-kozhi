import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Loader2, CheckCircle2, AlertCircle, Info, Beaker, FileText, Activity,
  MessageSquare, ChevronDown, Upload, User, Phone, Eye, Save, RefreshCw,
  RotateCcw, ArrowUpDown, ClipboardList, Clock, Zap, ArrowRight, History
} from 'lucide-react';
import customSwal from "../../../utils/customSwal";
import { getMyActiveTests, submitLabResult, getResultTemplate, getTestHistory, downloadFile, saveLabDraft, getLabDraft } from '../services/labService';

// ─── Helpers ────────────────────────────────────────────────────────────────

const getFlag = (val, low, high) => {
  if (val === '' || val === null || val === undefined) return null;
  if (low === null || low === undefined || high === null || high === undefined) return 'NORMAL';
  const v = parseFloat(val);
  if (isNaN(v)) return null;
  if (v < parseFloat(low)) return 'LOW';
  if (v > parseFloat(high)) return 'HIGH';
  return 'NORMAL';
};

// Fixes malformed unicode escapes that may appear from legacy DB data
// e.g. "x10u00b3/uL" → "x10³/µL",  "x10u2076/uL" → "x10⁶/µL"
const formatUnit = (unit) => {
  if (!unit) return '';
  return unit
    .replace(/u00b3/g, '³')
    .replace(/u2076/g, '⁶')
    .replace(/u00b5/g, 'µ')
    .replace(/\/uL\b/g, '/µL');
};

const getFlagChip = (flag) => {
  if (!flag) return null;
  if (flag === 'HIGH') return (
    <span className="flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 px-2.5 py-1 rounded-full border border-red-100">
      <span className="text-[10px]">●</span> High <span className="text-[9px]">↑</span>
    </span>
  );
  if (flag === 'LOW') return (
    <span className="flex items-center gap-1 text-xs font-bold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full border border-orange-100">
      <span className="text-[10px]">●</span> Low <span className="text-[9px]">↓</span>
    </span>
  );
  return (
    <span className="flex items-center gap-1 text-xs font-bold text-green-600 bg-green-50 px-2.5 py-1 rounded-full border border-green-100">
      <span className="text-[10px]">●</span> Normal
    </span>
  );
};

const getInputBorderClass = (flag) => {
  if (flag === 'HIGH') return 'border-red-400 bg-red-50 focus:ring-red-100 focus:border-red-400';
  if (flag === 'LOW') return 'border-orange-400 bg-orange-50 focus:ring-orange-100 focus:border-orange-400';
  return 'border-gray-200 bg-white focus:ring-blue-50 focus:border-[#061E8A]';
};

const getCategoryColor = (testName) => {
  if (!testName) return 'bg-blue-100 text-blue-700';
  const n = testName.toLowerCase();
  if (n.includes('blood') || n.includes('cbc') || n.includes('hemoglobin') || n.includes('haematol')) return 'bg-purple-100 text-purple-700';
  if (n.includes('urine') || n.includes('urea') || n.includes('creatinine') || n.includes('renal')) return 'bg-yellow-100 text-yellow-700';
  if (n.includes('culture') || n.includes('sensitivity') || n.includes('microbiol')) return 'bg-orange-100 text-orange-700';
  if (n.includes('glucose') || n.includes('lipid') || n.includes('liver') || n.includes('biochem')) return 'bg-green-100 text-green-700';
  if (n.includes('thyroid') || n.includes('hormone') || n.includes('immuno')) return 'bg-pink-100 text-pink-700';
  if (n.includes('xray') || n.includes('scan') || n.includes('mri') || n.includes('radiol')) return 'bg-cyan-100 text-cyan-700';
  return 'bg-blue-100 text-blue-700';
};

const getCategoryLabel = (testName) => {
  if (!testName) return 'LABORATORY';
  const n = testName.toLowerCase();
  if (n.includes('cbc') || n.includes('blood count') || n.includes('hemoglobin')) return 'HEMATOLOGY';
  if (n.includes('urine')) return 'URINALYSIS';
  if (n.includes('culture') || n.includes('sensitivity')) return 'MICROBIOLOGY';
  if (n.includes('glucose') || n.includes('lipid') || n.includes('liver')) return 'BIOCHEMISTRY';
  if (n.includes('thyroid') || n.includes('hormone')) return 'IMMUNOLOGY';
  return 'LABORATORY';
};

const formatCollectedTime = (item) => {
  if (!item) return 'N/A';
  // Try to get from item — these fields may not exist yet
  return item.collectedAt ? new Date(item.collectedAt).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }) : 'Today';
};

// ─── Main Component ─────────────────────────────────────────────────────────

function UploadReport() {
  const { itemId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [targetItem, setTargetItem] = useState(null);
  const [template, setTemplate] = useState(null);
  const [errors, setErrors] = useState({});

  // Dynamic form state
  const [numericValue, setNumericValue] = useState('');
  const [panelResults, setPanelResults] = useState([]);
  const [resultValue, setResultValue] = useState('');
  const [ctValue, setCtValue] = useState('');
  const [comments, setComments] = useState('');
  const [organism, setOrganism] = useState('');
  const [colonyCount, setColonyCount] = useState('');
  const [noGrowth, setNoGrowth] = useState(false);
  const [sensitivity, setSensitivity] = useState({});
  const [interpretation, setInterpretation] = useState('');
  const [valueText, setValueText] = useState('');
  const [structuredFindings, setStructuredFindings] = useState({});
  const [diagnosisSummary, setDiagnosisSummary] = useState('');
  const [file, setFile] = useState(null);

  // UI state
  const [overallComments, setOverallComments] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [rowComments, setRowComments] = useState({});    // {paramIndex: string}
  const [openCommentRow, setOpenCommentRow] = useState(null);
  const [unitMode, setUnitMode] = useState('Conventional');
  const [dragOver, setDragOver] = useState(false);
  const [testHistory, setTestHistory] = useState([]);
  const [draftSavedAt, setDraftSavedAt] = useState(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [validationNotes, setValidationNotes] = useState('');
  const fileInputRef = useRef(null);

  const handleViewPdf = (pdfUrl) => {
    try {
      const fullUrl = `/api/lab/reports/file/${pdfUrl.replace('/lab-reports/', '')}`;
      window.open(fullUrl, '_blank');
    } catch (error) {
      console.error('Failed to open PDF:', error);
      customSwal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to open PDF. Please try again.',
        confirmButtonColor: '#061E8A'
      });
    }
  };

  useEffect(() => {
    if (itemId) {
      const initPage = async () => {
        setFetchLoading(true);
        try {
          const [tests, templateData] = await Promise.all([
            getMyActiveTests(),
            getResultTemplate(itemId)
          ]);

          const item = tests.find(i => String(i.itemId) === String(itemId));
          if (item) {
            setTargetItem(item);
            setTemplate(templateData);

            // Fetch previous history in parallel once we know patientId + testCode
            getTestHistory(item.patientId, templateData.testCode)
              .then(h => setTestHistory(h || []))
              .catch(() => setTestHistory([]));

            // Initialize standard forms based on template
            let initialPanelResults = [];
            if (templateData.resultType === 'MULTIPLE_NUMERIC' && templateData.parameters) {
              initialPanelResults = templateData.parameters.map(p => ({
                parameter: p.name,
                value: '',
                unit: p.unit,
                refLow: p.refLow,
                refHigh: p.refHigh,
                flag: null,
                comment: ''
              }));
            }

            let initialStructuredFindings = {};
            if (templateData.resultType === 'STRUCTURED_TEXT') {
              templateData.positiveNegativeOptions?.forEach(opt => { initialStructuredFindings[opt] = ''; });
            } else if (templateData.resultType === 'POSITIVE_NEGATIVE' && templateData.positiveNegativeOptions?.length > 1) {
              initialStructuredFindings = Object.fromEntries(templateData.positiveNegativeOptions.map(opt => [opt, '']));
            }

            let initialSensitivity = {};
            if (templateData.resultType === 'SENSITIVITY_TABLE' && templateData.antibiotics) {
              templateData.antibiotics.forEach(a => { initialSensitivity[a] = ''; });
            }

            // Fetch draft and merge it into initial states
            try {
              const draft = await getLabDraft(itemId);
              if (draft) {
                // Restore numeric values
                if (draft.valueNumber !== undefined && draft.valueNumber !== null) {
                  setNumericValue(String(draft.valueNumber));
                }
                if (draft.valueText) setValueText(draft.valueText);
                if (draft.overallComments) setOverallComments(draft.overallComments);
                if (draft.savedAt) setDraftSavedAt(draft.savedAt);

                // Restore panel results
                if (draft.panelResults && templateData.resultType === 'MULTIPLE_NUMERIC') {
                  try {
                    const parsedPanel = typeof draft.panelResults === 'string'
                      ? JSON.parse(draft.panelResults) : draft.panelResults;
                    if (Array.isArray(parsedPanel) && parsedPanel.length > 0) {
                      initialPanelResults = initialPanelResults.map(p => {
                        const matched = parsedPanel.find(dp => dp.parameter === p.parameter);
                        if (matched) {
                          return {
                            ...p,
                            value: matched.value || '',
                            flag: getFlag(matched.value, p.refLow, p.refHigh),
                            comment: matched.comment || ''
                          };
                        }
                        return p;
                      });
                    }
                  } catch (e) { /* ignore parse errors */ }
                }

                // Restore sensitivity
                if (draft.sensitivity && templateData.resultType === 'SENSITIVITY_TABLE') {
                  try {
                    const parsedSens = typeof draft.sensitivity === 'string'
                      ? JSON.parse(draft.sensitivity) : draft.sensitivity;
                    if (Array.isArray(parsedSens)) {
                      parsedSens.forEach(s => {
                        if (s.antibiotic in initialSensitivity) {
                          initialSensitivity[s.antibiotic] = s.result;
                        }
                      });
                    }
                  } catch (e) { /* ignore parse errors */ }
                }

                // Restore structured findings
                if (draft.structuredFindings && (templateData.resultType === 'STRUCTURED_TEXT' || templateData.resultType === 'POSITIVE_NEGATIVE')) {
                  try {
                    const parsed = typeof draft.structuredFindings === 'string'
                      ? JSON.parse(draft.structuredFindings) : draft.structuredFindings;
                    if (typeof parsed === 'object') {
                      initialStructuredFindings = { ...initialStructuredFindings, ...parsed };
                    }
                  } catch (e) { /* ignore parse errors */ }
                }

                if (draft.organism) setOrganism(draft.organism);
                if (draft.colonyCount) setColonyCount(String(draft.colonyCount));
                if (draft.interpretation) setInterpretation(draft.interpretation);
                if (draft.resultValue) setResultValue(draft.resultValue);
                if (draft.diagnosisSummary) setDiagnosisSummary(draft.diagnosisSummary);
                if (draft.validationNotes) setValidationNotes(draft.validationNotes);
                setDraftRestored(true);
              }
            } catch (e) {
              console.warn("No draft found or error restoring draft:", e);
            }

            // Batch update state in React
            setPanelResults(initialPanelResults);
            setStructuredFindings(initialStructuredFindings);
            setSensitivity(initialSensitivity);
          }
        } catch (e) {
          console.error('Error fetching data:', e);
        } finally {
          setFetchLoading(false);
        }
      };
      initPage();
    }
  }, [itemId]);

  const handlePanelChange = (index, value) => {
    const updated = [...panelResults];
    const p = updated[index];
    p.value = value;
    p.flag = getFlag(value, p.refLow, p.refHigh);
    setPanelResults(updated);
  };

  const handleSensitivityChange = (antibiotic, result) => {
    setSensitivity(prev => ({ ...prev, [antibiotic]: result }));
  };

  const handleStructuredChange = (field, value) => {
    setStructuredFindings(prev => ({ ...prev, [field]: value }));
  };

  const handleClearAll = () => {
    if (template?.resultType === 'MULTIPLE_NUMERIC') {
      setPanelResults(prev => prev.map(p => ({ ...p, value: '', flag: null })));
    }
    setNumericValue('');
    setResultValue('');
    setOverallComments('');
    setAttachments([]);
    setRowComments({});
  };

  const handleAttachmentDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    const validFiles = files.filter(f =>
      ['application/pdf', 'image/jpeg', 'image/png'].includes(f.type) && f.size <= 10 * 1024 * 1024
    );
    setAttachments(prev => [...prev, ...validFiles].slice(0, 5));
  };

  const handleAttachmentInput = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(f =>
      ['application/pdf', 'image/jpeg', 'image/png'].includes(f.type) && f.size <= 10 * 1024 * 1024
    );
    setAttachments(prev => [...prev, ...validFiles].slice(0, 5));
    if (files.length > 0) setFile(files[0]);
  };

  // Derive abnormal params from current entries
  const criticalValues = panelResults.filter(p => p.flag === 'HIGH' || p.flag === 'LOW');
  const singleFlag = template?.resultType === 'NUMERIC' ? getFlag(numericValue, template?.parameters?.[0]?.refLow, template?.parameters?.[0]?.refHigh) : null;

  const validate = () => {
    const newErrors = {};
    if (template.resultType === 'NUMERIC' && !numericValue) newErrors.numericValue = 'Value is required';
    if (template.resultType === 'MULTIPLE_NUMERIC' && panelResults.some(p => !p.value)) newErrors.panel = 'All values are required';
    if (template.resultType === 'POSITIVE_NEGATIVE') {
      const opts = template.positiveNegativeOptions?.length ? template.positiveNegativeOptions : null;
      if (!opts) {
        // Single result dropdown (HIV, COVID, Hepatitis, etc.)
        if (!resultValue) newErrors.resultValue = 'Result is required';
      } else if (opts.length === 1) {
        // Only one option — uses resultValue
        if (!resultValue) newErrors.resultValue = 'Result is required';
      } else {
        // Multiple options — uses structuredFindings
        const missing = opts.some(opt => !structuredFindings[opt]);
        if (missing) newErrors.resultValue = 'All results are required';
      }
    }
    
    if (template.resultType === 'FILE') {
      if (!diagnosisSummary) newErrors.diagnosisSummary = 'Diagnosis summary is required';
      if (attachments.length === 0 && !file) newErrors.file = 'File attachment is required';
    }
    
    if (template.resultType === 'SENSITIVITY_TABLE' && !noGrowth) {
      if (!organism) newErrors.organism = 'Organism name is required';
      if (template.antibiotics?.some(ab => !sensitivity[ab])) newErrors.sensitivity = 'All antibiotic sensitivities must be filled';
    }
    
    if (template.resultType === 'STRUCTURED_TEXT') {
      if (template.testCode === 'STC012' && template.positiveNegativeOptions?.some(opt => !structuredFindings[opt])) newErrors.structuredFindings = 'All findings must be marked';
      if (template.testCode === 'PAP020') {
        if (!structuredFindings.bethesdaClass) newErrors.bethesdaClass = 'Bethesda Classification is required';
        if (!structuredFindings.adequacy) newErrors.adequacy = 'Specimen Adequacy is required';
      }
    }

    if (!['NUMERIC', 'MULTIPLE_NUMERIC', 'POSITIVE_NEGATIVE', 'FILE', 'SENSITIVITY_TABLE', 'STRUCTURED_TEXT'].includes(template.resultType)) {
      if (!valueText) newErrors.valueText = 'Result text is required';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!targetItem || !validate()) return;
    setLoading(true);
    try {
      const payload = {};
      switch (template.resultType) {
        case 'NUMERIC':
          payload.valueNumber = parseFloat(numericValue);
          const defaultParam = template.parameters?.[0] || { unit: 'unit', refLow: 0, refHigh: 100 };
          payload.unit = defaultParam.unit;
          payload.referenceRangeLow = defaultParam.refLow;
          payload.referenceRangeHigh = defaultParam.refHigh;
          break;
        case 'MULTIPLE_NUMERIC':
          payload.panelResultsJson = JSON.stringify(panelResults.map(p => ({
            ...p,
            comment: rowComments[p.parameter] || ''
          })));
          break;
        case 'POSITIVE_NEGATIVE':
          if (template.positiveNegativeOptions?.length > 1) {
            payload.panelResultsJson = JSON.stringify(Object.entries(structuredFindings).map(([k, v]) => ({ parameter: k, result: v })));
          } else {
            payload.resultValue = resultValue;
            payload.ctValue = ctValue ? parseFloat(ctValue) : null;
            payload.comments = comments;
          }
          break;
        case 'SENSITIVITY_TABLE':
          payload.organism = noGrowth ? 'No Growth' : organism;
          payload.colonyCount = colonyCount ? parseInt(colonyCount) : null;
          payload.sensitivityJson = JSON.stringify(Object.entries(sensitivity).map(([k, v]) => ({ antibiotic: k, result: v })));
          payload.interpretation = interpretation;
          break;
        case 'STRUCTURED_TEXT':
          payload.structuredFindingsJson = JSON.stringify(structuredFindings);
          if (template.testCode === 'STC012') {
            const summ = Object.entries(structuredFindings)
              .filter(([k, v]) => v === 'POSITIVE')
              .map(([k]) => k.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()))
              .join(', ');
            payload.valueText = summ ? `Stool Findings: ${summ}` : 'Stool: No significant findings';
          }
          break;
        case 'FILE':
          payload.diagnosisSummary = diagnosisSummary;
          break;
        default:
          payload.valueText = valueText;
      }

      if (overallComments) payload.overallComments = overallComments;

      const fileToUpload = attachments[0] || file;
      const response = await submitLabResult(targetItem.itemId, payload, fileToUpload || null);

      customSwal.fire({
        icon: 'success',
        title: 'Submitted for Validation',
        text: 'Results submitted. A peer will validate and release the report.',
        timer: 2500,
        timerProgressBar: true,
        showConfirmButton: false,
        });
      navigate(`/lab/requests/${targetItem.itemId}`, {
        state: { justSubmitted: true },
        replace: true
      });
    } catch (error) {
      customSwal.fire({
        icon: 'error',
        title: 'Submission Failed',
        text: 'Error: ' + (error.response?.data?.message || 'Internal server error'),
        confirmButtonColor: '#061E8A'
      });
    } finally {
      setLoading(false);
    }
  };

  // ─── Sub-renderers ─────────────────────────────────────────────────────────

  const renderNumericForm = () => {
    const p = template.parameters?.[0] || { name: template?.testName || 'Result', unit: 'unit', refLow: 0, refHigh: 100 };
    const flag = getFlag(numericValue, p.refLow, p.refHigh);
    return (
      <div className="space-y-0">
        {/* Table header */}
        <div className="grid grid-cols-[2fr_1.5fr_1fr_1.5fr_1.2fr_40px] items-center bg-[#061E8A] px-5 py-3 rounded-t-xl text-xs font-semibold text-white gap-4">
          <div>Parameter</div>
          <div>Result</div>
          <div>Unit</div>
          <div>Reference Range</div>
          <div>Abnormal</div>
          <div></div>
        </div>
        <div className="grid grid-cols-[2fr_1.5fr_1fr_1.5fr_1.2fr_40px] items-center px-5 py-4 border border-t-0 border-gray-100 rounded-b-xl gap-4 bg-white">
          <div className="text-sm font-semibold text-[#061E8A]">{p.name}</div>
          <div>
            <input
              type="number"
              placeholder="Enter value"
              value={numericValue}
              onChange={e => setNumericValue(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 transition-all ${errors.numericValue ? 'border-red-300' : getInputBorderClass(flag)}`}
            />
          </div>
          <div className="text-sm text-gray-500 font-medium">{formatUnit(p.unit)}</div>
          <div className="text-sm text-gray-500">{p.refLow} – {p.refHigh}</div>
          <div>{numericValue ? getFlagChip(flag) : <span className="text-gray-300 text-xs">—</span>}</div>
          <div>
            <button
              onClick={() => setOpenCommentRow(openCommentRow === 0 ? null : 0)}
              className={`p-1.5 rounded-lg transition-colors ${openCommentRow === 0 ? 'bg-[#061E8A] text-white' : 'text-gray-300 hover:text-[#061E8A] hover:bg-blue-50'}`}
              title="Add comment"
            >
              <MessageSquare size={15} />
            </button>
          </div>
        </div>
        {openCommentRow === 0 && (
          <div className="mt-2 animate-in slide-in-from-top-1 duration-200">
            <textarea
              placeholder="Add comment for this parameter..."
              value={rowComments[p.name] || ''}
              onChange={e => setRowComments(prev => ({ ...prev, [p.name]: e.target.value }))}
              rows={2}
              className="w-full px-4 py-2.5 border border-[#061E8A]/30 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-50 resize-none bg-blue-50/30"
            />
          </div>
        )}
      </div>
    );
  };

  const renderMultipleNumericForm = () => (
    <div className="overflow-hidden rounded-xl border border-gray-100">
      {/* Table header */}
      <div className="grid grid-cols-[2fr_1.5fr_1fr_1.5fr_1.2fr_40px] items-center bg-[#061E8A] px-5 py-3 text-xs font-semibold text-white gap-4">
        <div>Parameter</div>
        <div>Result</div>
        <div>Unit</div>
        <div>Reference Range</div>
        <div>Abnormal</div>
        <div className="text-center">Cmt</div>
      </div>
      <div className="divide-y divide-gray-50">
        {panelResults.map((p, idx) => (
          <React.Fragment key={idx}>
            <div className={`grid grid-cols-[2fr_1.5fr_1fr_1.5fr_1.2fr_40px] items-center px-5 py-3.5 gap-4 transition-colors ${p.flag === 'HIGH' ? 'bg-red-50/40' : p.flag === 'LOW' ? 'bg-orange-50/40' : 'bg-white hover:bg-gray-50/50'}`}>
              <div className="text-sm font-semibold text-[#061E8A] leading-snug">{p.parameter}</div>
              <div>
                <input
                  type="number"
                  value={p.value}
                  onChange={e => handlePanelChange(idx, e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 transition-all ${getInputBorderClass(p.flag)}`}
                  placeholder="—"
                />
              </div>
              <div>
                <select className="text-xs text-gray-500 bg-transparent border-none outline-none cursor-pointer font-medium">
                  <option>{formatUnit(p.unit)}</option>
                </select>
              </div>
              <div className="text-sm text-gray-400">{p.refLow} – {p.refHigh}</div>
              <div>{p.value !== '' && p.flag ? getFlagChip(p.flag) : <span className="text-gray-300 text-xs">—</span>}</div>
              <div className="flex justify-center">
                <button
                  onClick={() => setOpenCommentRow(openCommentRow === idx ? null : idx)}
                  className={`p-1.5 rounded-lg transition-colors ${openCommentRow === idx ? 'bg-[#061E8A] text-white' : 'text-gray-300 hover:text-[#061E8A] hover:bg-blue-50'}`}
                  title="Add comment"
                >
                  <MessageSquare size={14} />
                </button>
              </div>
            </div>
            {openCommentRow === idx && (
              <div className="px-5 pb-3 bg-blue-50/20 animate-in slide-in-from-top-1 duration-200">
                <textarea
                  placeholder={`Comment for ${p.parameter}...`}
                  value={rowComments[p.parameter] || ''}
                  onChange={e => setRowComments(prev => ({ ...prev, [p.parameter]: e.target.value }))}
                  rows={2}
                  className="w-full px-4 py-2.5 border border-[#061E8A]/20 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-50 resize-none bg-white mt-1"
                />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
      {errors.panel && (
        <div className="px-5 py-2 bg-red-50 text-red-600 text-xs font-semibold flex items-center gap-2 border-t border-red-100">
          <AlertCircle size={13} /> {errors.panel}
        </div>
      )}
    </div>
  );

  const renderPositiveNegativeForm = () => {
    const options = template.positiveNegativeOptions?.length ? template.positiveNegativeOptions : ['Result'];
    return (
      <div className="space-y-4">
        {/* Table header */}
        <div className="grid gap-4" style={{ gridTemplateColumns: `2fr repeat(3, 1fr)` }}>
          <div className="bg-[#061E8A] text-white text-xs font-semibold px-5 py-3 rounded-tl-xl">Parameter</div>
          {['Positive', 'Negative', 'Borderline'].map(l => (
            <div key={l} className="bg-[#061E8A] text-white text-xs font-semibold px-5 py-3 last:rounded-tr-xl text-center">{l}</div>
          ))}
        </div>
        <div className="border border-gray-100 rounded-xl overflow-hidden">
          {options.map((opt, idx) => {
            const currentVal = options.length > 1 ? structuredFindings[opt] : resultValue;
            return (
              <div key={idx} className={`grid gap-4 px-5 py-4 items-center border-b border-gray-50 last:border-b-0 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}
                style={{ gridTemplateColumns: `2fr repeat(3, 1fr)` }}>
                <div className="text-sm font-semibold text-[#061E8A]">{opt}</div>
                {['POSITIVE', 'NEGATIVE', 'BORDERLINE'].map(val => {
                  const isActive = currentVal === val;
                  let activeClass = 'bg-gray-100 text-gray-400 border-gray-200';
                  if (isActive) {
                    if (val === 'POSITIVE') activeClass = 'bg-red-500 text-white border-red-500 shadow-md shadow-red-100';
                    else if (val === 'NEGATIVE') activeClass = 'bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-100';
                    else activeClass = 'bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-100';
                  }
                  return (
                    <button
                      key={val}
                      onClick={() => options.length > 1 ? handleStructuredChange(opt, val) : setResultValue(val)}
                      className={`py-2 rounded-lg text-xs font-bold border-2 transition-all duration-200 ${activeClass}`}
                    >
                      {val === 'POSITIVE' ? '✓ Pos' : val === 'NEGATIVE' ? '✓ Neg' : '~ Borderline'}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
        {options.some(o => o === 'COVID-19 PCR') && (
          <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-3">
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest">Ct Value (Cycle Threshold)</label>
            <input
              type="number"
              step="0.1"
              placeholder="e.g. 28.5"
              value={ctValue}
              onChange={e => setCtValue(e.target.value)}
              className="w-40 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20"
            />
          </div>
        )}
        <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-2">
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest">Clinical Remarks</label>
          <textarea
            placeholder="Enter specific observations..."
            value={comments}
            onChange={e => setComments(e.target.value)}
            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-50 resize-none"
            rows={3}
          />
        </div>
      </div>
    );
  };

  const renderSensitivityForm = () => (
    <div className="space-y-5">
      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
            <Beaker size={16} className="text-[#061E8A]" /> Organism Isolation
          </h3>
          <label className="flex items-center gap-2 cursor-pointer group">
            <input type="checkbox" checked={noGrowth} onChange={e => setNoGrowth(e.target.checked)} className="w-4 h-4 rounded text-[#061E8A] focus:ring-0" />
            <span className="text-xs font-bold text-gray-500 group-hover:text-[#061E8A] uppercase tracking-wider">No Growth</span>
          </label>
        </div>
        <div className={`grid grid-cols-2 gap-5 transition-opacity duration-300 ${noGrowth ? 'opacity-30 pointer-events-none' : ''}`}>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest">Identified Organism</label>
            <input placeholder="e.g. Escherichia coli" value={organism} onChange={e => setOrganism(e.target.value)} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest">Colony Count (CFU/mL)</label>
            <input type="number" placeholder="e.g. 100000" value={colonyCount} onChange={e => setColonyCount(e.target.value)} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20" />
          </div>
        </div>
      </div>

      {!noGrowth && (
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <div className="bg-[#061E8A] px-5 py-3 flex items-center justify-between">
            <span className="text-white font-semibold text-xs uppercase tracking-wider">Antibiotic Sensitivity Panel</span>
            <div className="flex gap-4">
              {[['bg-emerald-400', 'Sensitive'], ['bg-amber-400', 'Intermediate'], ['bg-red-400', 'Resistant']].map(([c, l]) => (
                <span key={l} className="flex items-center gap-1.5 text-xs font-bold text-gray-300">
                  <span className={`w-2 h-2 rounded-full ${c}`} /> {l}
                </span>
              ))}
            </div>
          </div>
          <div className="divide-y divide-gray-50">
            {template.antibiotics?.map(ab => (
              <div key={ab} className="flex items-center px-5 py-3 gap-4 hover:bg-gray-50/50">
                <span className="flex-1 text-sm font-semibold text-gray-700">{ab}</span>
                <div className="flex gap-2">
                  {['S', 'I', 'R'].map(lvl => (
                    <button key={lvl} onClick={() => handleSensitivityChange(ab, lvl)}
                      className={`w-9 h-9 rounded-lg font-bold text-sm border-2 transition-all
                        ${sensitivity[ab] === lvl
                          ? (lvl === 'S' ? 'bg-emerald-500 border-emerald-500 text-white' : lvl === 'I' ? 'bg-amber-500 border-amber-500 text-white' : 'bg-red-500 border-red-500 text-white')
                          : 'bg-white border-gray-100 text-gray-300 hover:border-gray-300'}`}>
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="p-5 border-t border-gray-100 bg-gray-50/50 space-y-2">
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest">Final Interpretation</label>
            <textarea placeholder="Clinical summary of sensitivity..." value={interpretation} onChange={e => setInterpretation(e.target.value)} className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-50 resize-none" rows={3} />
          </div>
        </div>
      )}
    </div>
  );

  const renderStructuredTextForm = () => {
    if (template.testCode === 'STC012') {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-[2fr_repeat(3,1fr)] gap-0 overflow-hidden rounded-xl border border-gray-100">
            <div className="bg-[#061E8A] text-white text-xs font-semibold px-5 py-3">Finding</div>
            {['Positive', 'Negative', 'Not Examined'].map(l => (
              <div key={l} className="bg-[#061E8A] text-white text-xs font-semibold px-5 py-3 text-center">{l}</div>
            ))}
            {template.positiveNegativeOptions?.map((opt, idx) => (
              <React.Fragment key={opt}>
                <div className={`px-5 py-3 text-sm font-semibold text-[#061E8A] border-t border-gray-50 flex items-center ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                  {opt.replace(/([A-Z])/g, ' $1').trim()}
                </div>
                {['POSITIVE', 'NEGATIVE', 'NOT_EXAMINED'].map(val => {
                  const isActive = structuredFindings[opt] === val;
                  let cls = 'bg-gray-100 text-gray-300';
                  if (isActive) cls = val === 'POSITIVE' ? 'bg-red-500 text-white' : val === 'NEGATIVE' ? 'bg-emerald-500 text-white' : 'bg-gray-500 text-white';
                  return (
                    <div key={val} className={`border-t border-gray-50 flex items-center justify-center px-3 py-3 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                      <button onClick={() => handleStructuredChange(opt, val)} className={`w-8 h-8 rounded-full text-xs font-bold transition-all border-2 border-transparent ${cls} hover:opacity-80`}>
                        {isActive ? '✓' : '○'}
                      </button>
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      );
    }

    if (template.testCode === 'PAP020') {
      return (
        <div className="space-y-5">
          <div className="bg-white border border-gray-100 rounded-xl p-5 grid grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest">Bethesda Classification</label>
              <select value={structuredFindings.bethesdaClass || ''} onChange={e => handleStructuredChange('bethesdaClass', e.target.value)} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20">
                <option value="">Select Class</option>
                {['NILM', 'ASCUS', 'LSIL', 'HSIL', 'AGC', 'MALIGNANT'].map(v => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest">Specimen Adequacy</label>
              <select value={structuredFindings.adequacy || ''} onChange={e => handleStructuredChange('adequacy', e.target.value)} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20">
                <option value="">Select Adequacy</option>
                {['SATISFACTORY', 'UNSATISFACTORY'].map(v => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
          </div>
          <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-2">
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest">Cytological Comments</label>
            <textarea placeholder="Detailed findings..." value={structuredFindings.comments || ''} onChange={e => handleStructuredChange('comments', e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-50 resize-none" rows={5} />
          </div>
        </div>
      );
    }
    return null;
  };

  const renderFileForm = () => (
    <div className="space-y-5">
      <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-2">
        <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest">Final Diagnosis Summary <span className="text-red-400">*</span></label>
        <input
          placeholder="e.g. Findings suspicious of localized adenocarcinoma..."
          value={diagnosisSummary}
          onChange={e => setDiagnosisSummary(e.target.value)}
          className={`w-full px-4 py-3 border rounded-xl text-sm font-medium focus:outline-none focus:ring-2 transition-all ${errors.diagnosisSummary ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50 focus:ring-[#061E8A]/20 focus:border-[#061E8A]'}`}
        />
      </div>
    </div>
  );

  const renderTextForm = () => (
    <div className="space-y-5">
      <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-2">
        <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest">Detailed Report / Findings <span className="text-red-400">*</span></label>
        <textarea
          placeholder="Enter comprehensive findings..."
          value={valueText}
          onChange={e => setValueText(e.target.value)}
          className={`w-full p-4 bg-gray-50 border rounded-xl text-sm focus:outline-none focus:ring-2 resize-none ${errors.valueText ? 'border-red-300 ring-red-100' : 'border-gray-200 focus:ring-blue-50 focus:border-[#061E8A]'}`}
          rows={10}
        />
      </div>
    </div>
  );

  const renderFormContent = () => {
    if (!template) return null;
    switch (template.resultType) {
      case 'NUMERIC': return renderNumericForm();
      case 'MULTIPLE_NUMERIC': return renderMultipleNumericForm();
      case 'POSITIVE_NEGATIVE': return renderPositiveNegativeForm();
      case 'SENSITIVITY_TABLE': return renderSensitivityForm();
      case 'STRUCTURED_TEXT': return renderStructuredTextForm();
      case 'FILE': return renderFileForm();
      case 'TEXT':
      case 'TEXT_REPORT': return renderTextForm();
      default: return null;
    }
  };

  // ─── No test selected state ───────────────────────────────────────────────
  if (!itemId) {
    return (
      <div className="flex-1 overflow-auto flex items-center justify-center p-12">
        <div className="bg-white p-10 rounded-3xl shadow-sm text-center max-w-md border border-gray-100">
          <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <AlertCircle size={32} className="text-amber-500" />
          </div>
          <h2 className="text-xl font-bold text-gray-800">No Test Selected</h2>
          <p className="text-gray-500 mt-2 mb-8 text-sm">Please select a test from the processing list to enter results.</p>
          <Link to="/lab/test-processing" className="bg-[#061E8A] text-white px-8 py-3 rounded-xl font-bold text-sm shadow-lg shadow-blue-900/20 inline-block">
            Go to Test Queue
          </Link>
        </div>
      </div>
    );
  }

  // ─── Main render ──────────────────────────────────────────────────────────
  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-[1400px] mx-auto px-6 py-6">

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mb-3">
          <Link to="/lab/dashboard" className="hover:text-[#061E8A] transition-colors">Dashboard</Link>
          <span>›</span>
          <span className="text-gray-600 font-semibold">Result Entry</span>
        </div>

        {/* Page Title */}
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Result Entry</h1>

        {fetchLoading ? (
          <div className="py-40 flex flex-col items-center gap-4 text-gray-400">
            <Loader2 className="animate-spin text-[#061E8A]" size={40} />
            <p className="text-sm font-semibold">Loading test configuration...</p>
          </div>
        ) : targetItem ? (
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-6 items-start">

            {/* ── Left Column ── */}
            <div className="space-y-4 min-w-0">

              {/* Info Strip Card */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 border-b border-gray-50 pb-4 mb-4">
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Order ID</p>
                    <p className="text-sm font-bold text-[#061E8A]">{targetItem.barcode || `ORD-${targetItem.itemId}`}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Patient</p>
                    <p className="text-sm font-bold text-gray-800">{targetItem.patientName}</p>
                    <p className="text-xs text-gray-400">{targetItem.patientAge ?? 'N/A'}y / {targetItem.patientGender ?? 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Sample ID</p>
                    <p className="text-sm font-bold text-gray-700">{targetItem.barcodeNumber || `SMP-${targetItem.itemId}`}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Sample Type</p>
                    <p className="text-sm font-bold text-gray-700">{targetItem.sampleType || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Collected</p>
                    <p className="text-sm font-bold text-gray-700">{formatCollectedTime(targetItem)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-500">Test</span>
                    <span className="text-sm font-bold text-gray-800">{targetItem.testName}</span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${getCategoryColor(targetItem.testName)}`}>
                    {getCategoryLabel(targetItem.testName)}
                  </span>
                  {targetItem.priority?.toLowerCase() === 'high' || targetItem.priority?.toLowerCase() === 'emergency' ? (
                    <span className="text-[10px] font-black bg-red-50 text-red-600 px-2.5 py-1 rounded-full border border-red-100 uppercase tracking-widest flex items-center gap-1.5 shadow-[0_0_10px_rgba(220,38,38,0.3)]">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></span> Emergency
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 uppercase tracking-wider border border-gray-200">
                      Priority: {targetItem.priority || 'Normal'}
                    </span>
                  )}
                  <div className="ml-auto flex items-center gap-1.5 text-xs font-semibold text-amber-600">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    Pending
                  </div>
                </div>
              </div>

              {/* Test Results Card */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
                  <div className="flex items-center gap-2">
                    <ClipboardList size={18} className="text-[#061E8A]" />
                    <h3 className="text-sm font-bold text-gray-800">Test Results</h3>
                  </div>
                  {/* Units toggle — only for numeric */}
                  {(template?.resultType === 'NUMERIC' || template?.resultType === 'MULTIPLE_NUMERIC') && (
                    <button
                      onClick={() => setUnitMode(prev => prev === 'Conventional' ? 'SI' : 'Conventional')}
                      className="flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-[#061E8A] transition-colors border border-gray-200 rounded-lg px-3 py-1.5 hover:border-[#061E8A]/30"
                    >
                      <ArrowUpDown size={12} />
                      Units: {unitMode}
                      <ChevronDown size={11} />
                    </button>
                  )}
                </div>
                <div className="p-5">
                  {renderFormContent()}
                </div>

                {/* Overall Comments + Attachments */}
                <div className="px-5 pb-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-50">
                    {/* Overall Comments */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Overall Comments</label>
                      <textarea
                        placeholder="Enter overall interpretation or additional comments..."
                        value={overallComments}
                        onChange={e => setOverallComments(e.target.value)}
                        rows={4}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A]/40 resize-none transition-all"
                      />
                    </div>

                    {/* Attachments */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Attachments</label>
                      <div
                        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={handleAttachmentDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`h-[104px] border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all ${dragOver ? 'border-[#061E8A] bg-blue-50' : 'border-gray-200 hover:border-[#061E8A]/40 hover:bg-gray-50/50'}`}
                      >
                        {attachments.length > 0 ? (
                          <div className="text-center px-3">
                            <CheckCircle2 size={20} className="text-emerald-500 mx-auto mb-1" />
                            <p className="text-xs font-bold text-gray-700">{attachments.length} file{attachments.length > 1 ? 's' : ''} attached</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">{attachments.map(f => f.name).join(', ')}</p>
                          </div>
                        ) : (
                          <div className="text-center px-3">
                            <Upload size={20} className="text-[#061E8A]/40 mx-auto mb-1.5" />
                            <p className="text-xs font-semibold text-[#061E8A]">Drag & drop files here or <span className="underline">Browse Files</span></p>
                            <p className="text-[10px] text-gray-400 mt-1">Max. 5 files, PDF / JPG / PNG, up to 10MB each</p>
                          </div>
                        )}
                        <input
                          ref={fileInputRef}
                          type="file"
                          className="hidden"
                          multiple
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={handleAttachmentInput}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Error message */}
                  {Object.keys(errors).length > 0 && (
                    <div className="mt-4 p-3 bg-red-50 rounded-xl border border-red-100 flex items-center gap-2 text-red-600 text-xs font-semibold">
                      <AlertCircle size={14} /> Please complete all required fields before submitting.
                    </div>
                  )}

                  {/* Correction notes from peer validator */}
                  {validationNotes && (
                    <div className="mt-4 p-4 bg-red-50 rounded-xl border border-red-200 flex items-start gap-3 text-red-800 text-xs font-semibold">
                      <AlertCircle size={18} className="text-red-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <span className="font-bold text-red-950 uppercase tracking-widest text-[9px] block mb-1">CORRECTION REQUIRED BY VALIDATOR</span>
                        <p className="text-red-800 leading-normal">{validationNotes}</p>
                      </div>
                    </div>
                  )}

                  {/* Draft restored banner */}
                  {draftRestored && (
                    <div className="mt-4 p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center gap-2 text-amber-700 text-xs font-semibold">
                      <CheckCircle2 size={14} className="text-amber-500" />
                      Draft restored — last saved at {draftSavedAt ? new Date(draftSavedAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'earlier'}. You can continue where you left off.
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex items-center gap-3 mt-5">
                    <button
                      onClick={handleSubmit}
                      disabled={loading}
                      className="bg-[#061E8A] text-white px-6 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-[#041357] transition-all shadow-md shadow-blue-900/20 active:scale-95 disabled:opacity-60"
                    >
                      {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                      {loading ? 'Submitting...' : 'Submit for Validation'}
                    </button>

                    <button
                      onClick={handleClearAll}
                      className="border border-gray-200 text-gray-500 px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-gray-50 transition-colors"
                    >
                      <RotateCcw size={15} /> Clear All
                    </button>
                  </div>

                  <p className="text-[10px] text-gray-400 mt-3 flex items-center gap-1.5">
                    <Info size={11} /> Once submitted, results are final and visible to doctors.
                  </p>
                </div>
              </div>

              {/* Previous Test History — NA Section */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
                  <div className="flex items-center gap-2">
                    <History size={17} className="text-[#061E8A]" />
                    <h3 className="text-sm font-bold text-gray-800">Previous Test History ({getCategoryLabel(targetItem.testName)})</h3>
                  </div>
                  <button className="text-xs font-bold text-[#061E8A] flex items-center gap-1 hover:underline transition-colors">
                    View Full History <ArrowRight size={12} />
                  </button>
                </div>

                {/* Table header */}
                <div className="grid grid-cols-[160px_160px_120px_1fr_1fr_1fr_1fr_60px] text-[10px] font-bold text-gray-400 uppercase tracking-wider px-5 py-2.5 border-b border-gray-50">
                  <div>Date & Time</div>
                  <div>Order ID</div>
                  <div>Result Status</div>
                  {template?.resultType === 'MULTIPLE_NUMERIC' && panelResults.slice(0, 4).map(p => (
                    <div key={p.parameter} className="text-center truncate" title={`${p.parameter} (${p.unit})`}>{p.parameter.split(' ')[0]} ({p.unit})</div>
                  ))}
                  {template?.resultType === 'NUMERIC' && (
                    <><div>Value</div><div>Unit</div><div>Flag</div><div /></>
                  )}
                  {(template?.resultType !== 'MULTIPLE_NUMERIC' && template?.resultType !== 'NUMERIC') && (
                    <div className="col-span-4">Summary</div>
                  )}
                  <div className="text-center">Action</div>
                </div>

                {/* Data Rows or Empty State */}
                {testHistory.length === 0 ? (
                  <div className="py-12 text-center">
                    <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                      <History size={22} className="text-gray-300" />
                    </div>
                    <p className="text-sm font-semibold text-gray-400">No previous history available</p>
                    <p className="text-xs text-gray-300 mt-1">Patient has no past results for this test.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-50">
                    {testHistory.map(row => (
                      <div key={row.itemId} className="grid grid-cols-[160px_160px_120px_1fr_1fr_1fr_1fr_60px] items-center px-5 py-3 hover:bg-gray-50/50 transition-colors">
                        <div className="text-xs font-semibold text-gray-800">{new Date(row.submittedAt).toLocaleString()}</div>
                        <div className="text-xs font-bold text-[#061E8A]">{row.orderId}</div>
                        <div><span className="px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-bold border border-emerald-100">{row.resultStatus}</span></div>

                        {/* Dynamic columns based on resultType */}
                        {template?.resultType === 'MULTIPLE_NUMERIC' ? (
                          panelResults.slice(0, 4).map((p, idx) => {
                            const matchedParam = row.parameters?.find(param => param.parameter === p.parameter);
                            const isAbnormal = matchedParam?.flag === 'HIGH' || matchedParam?.flag === 'LOW';
                            return (
                              <div key={idx} className="text-center text-xs font-semibold">
                                <span className={isAbnormal ? (matchedParam.flag === 'HIGH' ? 'text-red-600 font-bold' : 'text-[#061E8A] font-bold') : 'text-gray-700'}>
                                  {matchedParam?.value || '-'}
                                </span>
                              </div>
                            );
                          })
                        ) : template?.resultType === 'NUMERIC' ? (
                          <>
                            <div className="text-xs font-semibold text-gray-800">{row.valueNumber ?? '-'}</div>
                             <div className="text-xs text-gray-500">{formatUnit(row.unit) ?? '-'}</div>
                            <div className="text-xs">
                              {row.flag && row.flag !== 'NORMAL' ? (
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${row.flag === 'HIGH' ? 'bg-red-50 text-red-600' : 'bg-[#061E8A]/10 text-[#061E8A]'}`}>
                                  {row.flag}
                                </span>
                              ) : <span className="text-gray-400">-</span>}
                            </div>
                            <div />
                          </>
                        ) : (
                          <>
                            <div className="col-span-4 text-xs font-semibold text-gray-800 truncate pr-4">
                              {row.resultValue || '-'}
                            </div>
                          </>
                        )}

                        <div className="text-center">
                          {row.pdfUrl ? (
                            <button onClick={() => handleViewPdf(row.pdfUrl)} className="text-[#061E8A] flex items-center justify-center hover:scale-110 transition-transform mx-auto" title="View PDF">
                              <Eye size={18} />
                            </button>
                          ) : <span className="text-gray-300 text-xs">-</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>


            </div>

            {/* ── Right Sidebar ── */}
            <div className="space-y-4">

              {/* Patient Summary */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <User size={15} className="text-[#061E8A]" />
                  <h3 className="text-sm font-bold text-gray-800">Patient Summary</h3>
                </div>

                <div className="bg-[#EFF4FF] rounded-xl p-4">
                  <p className="text-sm font-bold text-[#061E8A]">{targetItem.patientName}</p>
                  <p className="text-xs text-gray-500 mt-0.5 mb-4">{targetItem.patientAge ?? 'N/A'} Years / {targetItem.patientGender ?? 'N/A'}</p>

                  <div className="space-y-3 mb-4">
                    {[
                      ['UHID', targetItem.patientId || 'N/A'],
                      ['Contact', targetItem.patientPhone || 'N/A'],
                      ['Visit Type', 'OPD'],
                      ['Physician', `Dr. ${targetItem.doctorName || 'N/A'}`],
                    ].map(([label, val]) => (
                      <div key={label} className="flex items-center justify-between">
                        <span className="text-xs text-gray-500 font-medium">{label}</span>
                        <span className="text-xs font-bold text-gray-800 text-right">{val}</span>
                      </div>
                    ))}
                  </div>

                  <div className="h-px bg-[#061E8A]/10 my-3" />

                  <button className="w-full flex items-center justify-between text-xs font-bold text-[#061E8A] hover:opacity-80 transition-opacity group">
                    View Full Profile
                    <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </div>

              {/* Critical Value Alert */}
              {(criticalValues.length > 0 || (singleFlag && singleFlag !== 'NORMAL')) && (
                <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertCircle size={15} className="text-red-500" />
                    <h3 className="text-sm font-bold text-red-600">Critical Value Alert</h3>
                  </div>
                  <p className="text-xs text-gray-400 mb-4">Review abnormal/critical values before saving.</p>
                  <div className="space-y-2">
                    {criticalValues.map((p, i) => (
                      <div key={i} className="flex items-center justify-between bg-gray-50 rounded-xl px-3 py-2.5">
                        <div>
                          <p className="text-xs font-bold text-gray-700">{p.parameter}</p>
                          <p className="text-[10px] text-gray-400 mt-0.5">{p.value} {formatUnit(p.unit)}</p>
                        </div>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider ${p.flag === 'HIGH' ? 'bg-red-500 text-white' : 'bg-orange-400 text-white'}`}>
                          {p.flag}
                        </span>
                      </div>
                    ))}
                    {singleFlag && singleFlag !== 'NORMAL' && (
                      <div className="flex items-center justify-between bg-gray-50 rounded-xl px-3 py-2.5">
                        <div>
                          <p className="text-xs font-bold text-gray-700">{template?.parameters?.[0]?.name}</p>
                          <p className="text-[10px] text-gray-400 mt-0.5">{numericValue} {formatUnit(template?.parameters?.[0]?.unit)}</p>
                        </div>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider ${singleFlag === 'HIGH' ? 'bg-red-500 text-white' : 'bg-orange-400 text-white'}`}>
                          {singleFlag}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Zap size={15} className="text-[#061E8A]" />
                  <h3 className="text-sm font-bold text-gray-800">Quick Actions</h3>
                </div>
                <div className="space-y-2.5">

                  {/* Save Draft — active button */}
                  <div
                    onClick={async () => {
                      if (savingDraft || !targetItem) return;
                      setSavingDraft(true);
                      try {
                        const payload = {};
                        if (template.resultType === 'NUMERIC') payload.valueNumber = parseFloat(numericValue) || null;
                        if (template.resultType === 'MULTIPLE_NUMERIC') payload.panelResultsJson = JSON.stringify(panelResults);
                        if (template.resultType === 'POSITIVE_NEGATIVE') {
                          if (template.positiveNegativeOptions?.length > 1) payload.panelResultsJson = JSON.stringify(Object.entries(structuredFindings).map(([k, v]) => ({ parameter: k, result: v })));
                          else { payload.resultValue = resultValue; payload.ctValue = ctValue ? parseFloat(ctValue) : null; }
                        }
                        if (template.resultType === 'SENSITIVITY_TABLE') {
                          payload.organism = noGrowth ? 'No Growth' : organism;
                          payload.sensitivityJson = JSON.stringify(Object.entries(sensitivity).map(([k, v]) => ({ antibiotic: k, result: v })));
                          payload.interpretation = interpretation;
                        }
                        if (template.resultType === 'STRUCTURED_TEXT') payload.structuredFindingsJson = JSON.stringify(structuredFindings);
                        if (template.resultType === 'FILE') payload.diagnosisSummary = diagnosisSummary;
                        if (overallComments) payload.overallComments = overallComments;
                        await saveLabDraft(targetItem.itemId, payload, attachments[0] || null);
                        const now = new Date();
                        setDraftSavedAt(now.toISOString());
                        setDraftRestored(false);
                        customSwal.fire({ icon: 'success', title: 'Draft Saved!', text: 'Your entries are saved. You can continue later.', timer: 2000, timerProgressBar: true, showConfirmButton: false, });
                      } catch (err) {
                        customSwal.fire({ icon: 'error', title: 'Save Failed', text: err.response?.data?.message || 'Could not save draft.', confirmButtonColor: '#061E8A' });
                      } finally {
                        setSavingDraft(false);
                      }
                    }}
                    className={`flex items-start gap-3 p-3 rounded-xl border border-[#061E8A]/20 bg-[#EFF4FF] cursor-pointer hover:bg-[#E0EAFF] transition-all select-none ${savingDraft ? 'opacity-60 cursor-wait' : ''}`}
                  >
                    <div className="w-8 h-8 bg-[#061E8A] rounded-lg flex items-center justify-center shrink-0">
                      {savingDraft ? <Loader2 size={15} className="text-white animate-spin" /> : <Save size={15} className="text-white" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#061E8A]">Save Draft</p>
                      <p className="text-[10px] text-[#061E8A]/60 mt-0.5">{draftSavedAt ? `Saved at ${new Date(draftSavedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : 'Save current entries as draft'}</p>
                    </div>
                    {draftSavedAt && <CheckCircle2 size={14} className="text-green-500 shrink-0 mt-0.5" />}
                  </div>

                  {/* Auto-Populate from Analyzer — NA */}
                  <div className="flex items-start gap-3 p-3 rounded-xl border border-dashed border-gray-200 bg-gray-50/50 opacity-50 cursor-not-allowed select-none">
                    <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                      <RefreshCw size={15} className="text-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-600">Auto-Populate from Analyzer</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">Import results from connected analyzer</p>
                    </div>
                    <span className="text-[9px] bg-gray-200 text-gray-400 px-1.5 py-0.5 rounded font-bold uppercase shrink-0 mt-0.5">NA</span>
                  </div>

                  {/* Preview Report — NA */}
                  <div className="flex items-start gap-3 p-3 rounded-xl border border-dashed border-gray-200 bg-gray-50/50 opacity-50 cursor-not-allowed select-none">
                    <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                      <Eye size={15} className="text-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-600">Preview Report</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">Preview result before validation</p>
                    </div>
                    <span className="text-[9px] bg-gray-200 text-gray-400 px-1.5 py-0.5 rounded font-bold uppercase shrink-0 mt-0.5">NA</span>
                  </div>

                </div>
              </div>

            </div>
            {/* ── End Right Sidebar ── */}

          </div>
        ) : (
          <div className="py-20 text-center">
            <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={32} className="text-red-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-800">Test Not Found</h3>
            <p className="text-sm text-gray-400 mt-2">This test was not found or is not assigned to your unit.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default UploadReport;
