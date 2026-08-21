import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Loader2, CheckCircle2, AlertCircle, Info, FileText, Activity,
  ShieldAlert, ShieldCheck, ChevronDown, Check, User, Phone, Eye,
  RotateCcw, ArrowUpDown, ClipboardList, Clock, Zap, ArrowRight,
  ChevronLeft, X, Edit, MessageSquare
} from 'lucide-react';
import customSwal from '../../../utils/customSwal';
import {
  getPendingValidation,
  validateAndRelease,
  returnForCorrection,
  getTestDetails,
  getResultForValidation,
  downloadFile
} from '../services/labService';

function ValidateRelease() {
  const { itemId } = useParams();
  const navigate = useNavigate();

  // List view state
  const [pendingItems, setPendingItems] = useState([]);
  const [listLoading, setListLoading] = useState(!itemId);
  const [searchQuery, setSearchQuery] = useState('');

  // Detail view state
  const [detailLoading, setDetailLoading] = useState(!!itemId);
  const [targetItem, setTargetItem] = useState(null);
  const [resultDraft, setResultDraft] = useState(null);
  const [validatorNotes, setValidatorNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [signatureUrl, setSignatureUrl] = useState(null);
  const [reportFileUrl, setReportFileUrl] = useState(null);

  // Verification Checklist state
  const [checklist, setChecklist] = useState({
    patientAndTestVerified: false,
    resultsReviewedAndValidated: false,
    criticalValuesAddressed: false,
    unitsAndRefRangeChecked: false,
    technicalNotesAdded: false
  });

  // Fetch pending queue
  const fetchQueue = async (showLoading = true) => {
    try {
      if (showLoading) setListLoading(true);
      const data = await getPendingValidation();
      setPendingItems(data);
    } catch (error) {
      console.error('Error fetching pending validations:', error);
    } finally {
      if (showLoading) setListLoading(false);
    }
  };

  useEffect(() => {
    if (!itemId) {
      fetchQueue();
      
      // Setup background polling every 10 seconds
      const interval = setInterval(() => {
        fetchQueue(false);
      }, 10000);
      
      return () => clearInterval(interval);
    }
  }, [itemId]);

  // Fetch detail view data
  useEffect(() => {
    if (itemId) {
      const fetchDetailData = async () => {
        try {
          setDetailLoading(true);
          // Fetch test details + the saved draft/submitted results
          const [details, result] = await Promise.all([
            getTestDetails(itemId),
            getResultForValidation(itemId).catch(() => null)
          ]);
          setTargetItem(details);
          setResultDraft(result);
        } catch (error) {
          console.error('Error fetching details:', error);
          customSwal.fire({
            icon: 'error',
            title: 'Error',
            text: 'Could not load the test details for validation.',
            confirmButtonColor: '#061E8A'
          });
          navigate('/lab/validate-release');
        } finally {
          setDetailLoading(false);
        }
      };
      fetchDetailData();
    }
  }, [itemId]);

  // Load signature securely using authorization headers
  useEffect(() => {
    let active = true;
    let localUrl = null;

    if (resultDraft && resultDraft.submittedBySignature) {
      const loadSignature = async () => {
        try {
          // Build the correct API path:
          // Stored as e.g. "uploads/signatures/sig_HMS-LAB-012_....png"
          // Backend /reports/file/** expects path starting with "signatures/" OR a lab-reports/lab filename.
          const rawSig = resultDraft.submittedBySignature;
          let sigApiPath;
          if (rawSig.includes('signatures/')) {
            // Extract from "signatures/" onward so backend can resolve it correctly
            sigApiPath = rawSig.substring(rawSig.indexOf('signatures/'));
          } else {
            sigApiPath = rawSig.includes('/') ? rawSig.split('/').pop() : rawSig;
          }
          const blob = await downloadFile(`/api/lab/reports/file/${sigApiPath}`);
          if (active) {
            localUrl = URL.createObjectURL(blob);
            setSignatureUrl(localUrl);
          }
        } catch (err) {
          console.error("Failed to load signature image blob", err);
        }
      };
      loadSignature();
    } else {
      setSignatureUrl(null);
    }

    return () => {
      active = false;
      if (localUrl) {
        URL.revokeObjectURL(localUrl);
      }
    };
  }, [resultDraft]);

  // Load report file securely using authorization headers
  useEffect(() => {
    let active = true;
    let localUrl = null;

    if (resultDraft && resultDraft.fileUrl) {
      const loadReport = async () => {
        try {
          // Handle all stored formats:
          //   old:    "/uploads/lab/filename"
          //   broken: "lab/filename"  (briefly stored today)
          //   new:    "filename"
          const rawUrl = resultDraft.fileUrl;
          const fileName = rawUrl
            .replace(/^\/uploads\/lab\//, '')
            .replace(/^\/uploads\//, '')
            .replace(/^lab\//, '');
          const blob = await downloadFile(`/api/lab/reports/file/${fileName}`);
          if (active) {
            localUrl = URL.createObjectURL(blob);
            setReportFileUrl(localUrl);
          }
        } catch (err) {
          console.error("Failed to load report file blob", err);
        }
      };
      loadReport();
    } else {
      setReportFileUrl(null);
    }

    return () => {
      active = false;
      if (localUrl) {
        URL.revokeObjectURL(localUrl);
      }
    };
  }, [resultDraft]);

  const handleCheckboxChange = (key) => {
    setChecklist(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const allChecked = Object.values(checklist).every(v => v);

  const handleValidateAndRelease = async () => {
    if (!allChecked) {
      customSwal.fire({
        icon: 'warning',
        title: 'Checklist Incomplete',
        text: 'Please verify and check all items in the release checklist first.',
        confirmButtonColor: '#061E8A'
      });
      return;
    }

    const { isConfirmed } = await customSwal.fire({
      title: 'Confirm Release',
      text: 'This will generate the final report and email it to the patient. This cannot be undone. Continue?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Continue'
    });

    if (!isConfirmed) {
      return;
    }

    try {
      setActionLoading(true);
      await validateAndRelease(itemId, validatorNotes);
      // Immediately signal sidebar to refresh its pending-validation count
      window.dispatchEvent(new Event('labPendingValidationUpdated'));
      customSwal.fire({
        icon: 'success',
        title: 'Report Released!',
        text: 'Laboratory report validated, generated, and sent to patient email.',
        confirmButtonColor: '#061E8A'
      });
      navigate('/lab/validate-release');
    } catch (error) {
      customSwal.fire({
        icon: 'error',
        title: 'Validation Failed',
        text: error.response?.data?.message || 'Could not validate and release the report.',
        confirmButtonColor: '#061E8A'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturnForCorrection = async () => {
    const { value: notes } = await customSwal.fire({
      title: 'Return for Correction',
      input: 'textarea',
      inputLabel: 'Reason for return/correction notes',
      inputPlaceholder: 'Enter feedback for the technician here...',
      inputAttributes: {
        'aria-label': 'Type your correction notes here'
      },
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Return Result',
      inputValidator: (value) => {
        if (!value) {
          return 'You must specify a reason for return!';
        }
      }
    });

    if (notes) {
      try {
        setActionLoading(true);
        // We will append the return reason as validator notes to returnForCorrection
        await returnForCorrection(itemId, notes);
        customSwal.fire({
          icon: 'info',
          title: 'Returned',
          text: 'The test result has been returned to the submitter as a draft.',
          confirmButtonColor: '#061E8A'
        });
        navigate('/lab/validate-release');
      } catch (error) {
        customSwal.fire({
          icon: 'error',
          title: 'Operation Failed',
          text: error.response?.data?.message || 'Could not return the result.',
          confirmButtonColor: '#061E8A'
        });
      } finally {
        setActionLoading(false);
      }
    }
  };

  // Helper to parse flags
  const getFlagBadge = (flag) => {
    if (!flag) return <span className="text-gray-400 font-medium text-xs">-</span>;
    if (flag === 'HIGH') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-50 text-red-600 border border-red-100 uppercase tracking-wider">
          High ↑
        </span>
      );
    }
    if (flag === 'LOW') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-50 text-orange-600 border border-orange-100 uppercase tracking-wider">
          Low ↓
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-50 text-green-600 border border-green-100 uppercase tracking-wider">
        Normal
      </span>
    );
  };

  // Render detail view layout
  const renderDetailView = () => {
    if (detailLoading) {
      return (
        <div className="flex flex-col items-center justify-center py-32">
          <Loader2 className="w-12 h-12 text-[#061E8A] animate-spin mb-4" />
          <p className="text-gray-500 font-medium">Loading test results for verification...</p>
        </div>
      );
    }

    if (!targetItem) return null;

    const signOffTime = (resultDraft?.submittedAt || resultDraft?.savedAt)
      ? new Date(resultDraft.submittedAt || resultDraft.savedAt).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
      : 'N/A';

    const signatureImgSrc = resultDraft?.submittedBySignature
      ? `/api/lab/reports/file/${resultDraft.submittedBySignature}`
      : null;

    // Helper: Parse panel results JSON
    let parsedPanelResults = [];
    if (resultDraft && resultDraft.panelResults) {
      try {
        parsedPanelResults = typeof resultDraft.panelResults === 'string'
          ? JSON.parse(resultDraft.panelResults) : resultDraft.panelResults;
      } catch (e) {
        console.error("Failed to parse panel results", e);
      }
    }

    // Helper: Parse sensitivity results
    let parsedSensitivity = [];
    if (resultDraft && resultDraft.sensitivity) {
      try {
        parsedSensitivity = typeof resultDraft.sensitivity === 'string'
          ? JSON.parse(resultDraft.sensitivity) : resultDraft.sensitivity;
      } catch (e) {
        console.error("Failed to parse sensitivity", e);
      }
    }

    // Helper: Parse structured findings
    let parsedFindings = {};
    if (resultDraft && resultDraft.structuredFindings) {
      try {
        parsedFindings = typeof resultDraft.structuredFindings === 'string'
          ? JSON.parse(resultDraft.structuredFindings) : resultDraft.structuredFindings;
      } catch (e) {
        console.error("Failed to parse structured findings", e);
      }
    }

    return (
      <div className="px-8 py-6 font-['Poppins',sans-serif]">
        {/* Breadcrumbs */}
        <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mb-4">
          <Link to="/lab/dashboard" className="hover:text-[#061E8A] transition-colors">Dashboard</Link>
          <span>›</span>
          <Link to="/lab/validate-release" className="hover:text-[#061E8A] transition-colors">Validate & Release</Link>
          <span>›</span>
          <span className="text-gray-600 font-semibold">Verify Result</span>
        </div>

        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => navigate('/lab/validate-release')}
            className="p-2 bg-white rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-600 hover:text-[#061E8A] transition-all"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight flex items-center gap-2">
              <ShieldCheck className="text-[#061E8A]" size={26} />
              Verify & Release Report
            </h1>
            <p className="text-sm text-gray-400 font-medium mt-0.5">
              Review results, authorize and release the final lab report
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Main Area (Left 2 columns) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Patient Info Strip */}
            <div className={`rounded-2xl border p-5 flex flex-wrap md:flex-nowrap justify-between gap-4 transition-all duration-1000 ${targetItem.priority === 'high' ? 'border-red-300 bg-red-50/40 shadow-[0_0_15px_rgba(220,38,38,0.1)]' : 'bg-white border-gray-100 shadow-sm'}`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#061E8A]/10 rounded-full flex items-center justify-center text-[#061E8A] font-bold">
                  {targetItem.patientName?.charAt(0)}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-800">{targetItem.patientName}</h3>
                  <p className="text-[11px] text-gray-400 font-semibold">{targetItem.patientAge} Years / {targetItem.patientGender}</p>
                </div>
              </div>
              <div className="h-px md:h-10 w-full md:w-px bg-gray-100/60" />
              <div>
                <p className={`text-[10px] font-bold uppercase tracking-widest ${targetItem.priority === 'high' ? 'text-red-500' : 'text-gray-400'}`}>Ordered Test</p>
                <div className="flex flex-col gap-0.5">
                  <p className={`text-sm font-bold ${targetItem.priority === 'high' ? 'text-red-700' : 'text-[#061E8A]'}`}>{targetItem.testName}</p>
                  {targetItem.priority === 'high' && (
                    <span className="bg-red-100 text-red-600 border border-red-200 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-widest flex items-center gap-1 w-fit">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full" /> Emergency
                    </span>
                  )}
                </div>
              </div>
              <div className="h-px md:h-10 w-full md:w-px bg-gray-100" />
              <div>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Ordered By</p>
                <p className="text-sm font-bold text-gray-800">Dr. {targetItem.doctorName}</p>
              </div>
              <div className="h-px md:h-10 w-full md:w-px bg-gray-100" />
              <div>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Collection Time</p>
                <p className="text-sm font-bold text-gray-800">
                  {targetItem.collectedAt ? new Date(targetItem.collectedAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                </p>
              </div>
              <div className="h-px md:h-10 w-full md:w-px bg-gray-100" />
              <div>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Sample Type</p>
                <p className="text-sm font-bold text-gray-800 uppercase">{targetItem.sampleType || 'N/A'}</p>
              </div>
            </div>

            {/* Results Review Card */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="bg-[#061E8A] px-5 py-4 flex items-center justify-between text-white">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <FileText size={16} /> Result Review
                </h3>
                <span className="text-xs bg-white/20 px-3 py-1 rounded-full font-bold uppercase tracking-wider">
                  {targetItem.resultType}
                </span>
              </div>

              <div className="p-6 space-y-6">
                {/* 1. SINGLE NUMERIC */}
                {targetItem.resultType === 'NUMERIC' && resultDraft && (
                  <div className="grid grid-cols-[2fr_1.5fr_1fr_1.5fr_1.2fr] items-center gap-4 bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                    <div className="text-sm font-bold text-gray-700">{targetItem.testName}</div>
                    <div className="text-base font-black text-[#061E8A]">{resultDraft.valueNumber}</div>
                    <div className="text-sm text-gray-500">{resultDraft.unit || targetItem.unit}</div>
                    <div className="text-xs text-gray-400">
                      {resultDraft.referenceRangeLow} – {resultDraft.referenceRangeHigh}
                    </div>
                    <div>
                      {resultDraft.valueNumber && getFlagBadge(
                        parseFloat(resultDraft.valueNumber) > parseFloat(resultDraft.referenceRangeHigh) ? 'HIGH' :
                          parseFloat(resultDraft.valueNumber) < parseFloat(resultDraft.referenceRangeLow) ? 'LOW' : 'NORMAL'
                      )}
                    </div>
                  </div>
                )}

                {/* 2. MULTIPLE NUMERIC / PANEL */}
                {targetItem.resultType === 'MULTIPLE_NUMERIC' && parsedPanelResults.length > 0 && (
                  <div className="border border-gray-100 rounded-xl overflow-hidden">
                    <div className="grid grid-cols-[2fr_1.5fr_1fr_1.5fr_1.2fr] items-center bg-[#061E8A]/5 px-4 py-2.5 text-[11px] font-bold text-gray-600 gap-4">
                      <div>Parameter</div>
                      <div>Value</div>
                      <div>Unit</div>
                      <div>Ref Range</div>
                      <div>Status</div>
                    </div>
                    <div className="divide-y divide-gray-100">
                      {parsedPanelResults.map((p, idx) => (
                        <div key={idx} className="grid grid-cols-[2fr_1.5fr_1fr_1.5fr_1.2fr] items-center px-4 py-3 text-xs gap-4 hover:bg-gray-50/50 transition-colors">
                          <div className="font-bold text-gray-700">{p.parameter}</div>
                          <div className="font-black text-[#061E8A]">{p.value}</div>
                          <div className="text-gray-500 font-medium">{p.unit}</div>
                          <div className="text-gray-400">{p.refLow} – {p.refHigh}</div>
                          <div>{getFlagBadge(p.flag)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. POSITIVE / NEGATIVE */}
                {targetItem.resultType === 'POSITIVE_NEGATIVE' && resultDraft && (
                  <div className="bg-gray-50 p-4 rounded-xl space-y-4">
                    {parsedPanelResults.length > 0 ? (
                      <div className="divide-y divide-gray-100">
                        {parsedPanelResults.map((p, idx) => (
                          <div key={idx} className="flex justify-between py-2 items-center">
                            <span className="text-xs font-bold text-gray-600">{p.parameter}</span>
                            <span className={`px-3 py-1 rounded-full text-xs font-black ${p.result === 'POSITIVE' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                              {p.result}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-gray-600">Result Status</span>
                          <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider ${resultDraft.resultValue === 'POSITIVE' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                            {resultDraft.resultValue || 'NEGATIVE'}
                          </span>
                        </div>
                        {resultDraft.ctValue && (
                          <div className="flex justify-between items-center mt-2 border-t border-gray-200/50 pt-2">
                            <span className="text-xs text-gray-400 font-medium">Cycle Threshold (Ct)</span>
                            <span className="text-xs font-bold text-gray-700">{resultDraft.ctValue}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 4. SENSITIVITY TABLE */}
                {targetItem.resultType === 'SENSITIVITY_TABLE' && resultDraft && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl">
                      <div>
                        <span className="text-[10px] text-gray-400 font-bold uppercase block">Organism Isolated</span>
                        <span className="text-sm font-bold text-[#061E8A]">{resultDraft.organism || 'None'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 font-bold uppercase block">Colony Count</span>
                        <span className="text-sm font-bold text-gray-800">{resultDraft.colonyCount ? `${resultDraft.colonyCount} CFU/mL` : 'N/A'}</span>
                      </div>
                    </div>

                    {parsedSensitivity.length > 0 && (
                      <div className="border border-gray-100 rounded-xl overflow-hidden">
                        <div className="grid grid-cols-2 bg-gray-50 px-4 py-2.5 text-[11px] font-bold text-gray-600">
                          <div>Antibiotic</div>
                          <div>Susceptibility</div>
                        </div>
                        <div className="divide-y divide-gray-100">
                          {parsedSensitivity.map((s, idx) => (
                            <div key={idx} className="grid grid-cols-2 px-4 py-2.5 text-xs">
                              <span className="font-bold text-gray-700">{s.antibiotic}</span>
                              <span className={`font-black ${s.result === 'SENSITIVE' ? 'text-green-600' : s.result === 'RESISTANT' ? 'text-red-600' : 'text-yellow-600'}`}>
                                {s.result}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 5. STRUCTURED TEXT */}
                {targetItem.resultType === 'STRUCTURED_TEXT' && Object.keys(parsedFindings).length > 0 && (
                  <div className="bg-gray-50 p-4 rounded-xl space-y-3">
                    {Object.entries(parsedFindings).map(([key, val], idx) => (
                      <div key={idx} className="flex justify-between items-center py-1">
                        <span className="text-xs font-semibold text-gray-600 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                        <span className="text-xs font-bold text-gray-800">{val || 'Not Checked'}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* 6. GENERAL TEXT OR FILE ATTACHMENTS */}
                {resultDraft && (resultDraft.valueText || resultDraft.fileUrl) && (
                  <div className="space-y-3 bg-gray-50 p-4 rounded-xl">
                    {resultDraft.valueText && (
                      <div>
                        <span className="text-[10px] text-gray-400 font-bold uppercase block">Result Findings</span>
                        <p className="text-xs font-medium text-gray-700 mt-1 whitespace-pre-line">{resultDraft.valueText}</p>
                      </div>
                    )}
                    {resultDraft.fileUrl && (
                      <div className="pt-2 border-t border-gray-200/50">
                        <span className="text-[10px] text-gray-400 font-bold uppercase block mb-1">Attached PDF/Image Report</span>
                        {reportFileUrl ? (
                          resultDraft.fileUrl.toLowerCase().endsWith('.pdf') ? (
                            <iframe 
                              src={reportFileUrl} 
                              className="w-full h-96 mt-2 rounded-lg border border-gray-200"
                              title="Report PDF"
                            />
                          ) : (
                            <img 
                              src={reportFileUrl} 
                              alt="Report attachment" 
                              className="w-full max-w-2xl max-h-[600px] object-contain rounded-lg border border-gray-200"
                            />
                          )
                        ) : (
                          <div className="w-full h-32 flex items-center justify-center bg-gray-50 rounded-lg border border-gray-200 border-dashed animate-pulse text-gray-400 text-xs font-medium">
                            Loading secure attachment...
                          </div>
                        )}
                        {reportFileUrl && (
                          <a
                            href={reportFileUrl}
                            download={resultDraft.fileUrl.replace('/uploads/lab/', '')}
                            className="inline-flex items-center gap-2 mt-3 text-xs font-bold text-[#061E8A] hover:underline"
                          >
                            <Eye size={14} /> Download Attached Report File
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Comments */}
                {resultDraft && resultDraft.overallComments && (
                  <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-50">
                    <span className="text-[10px] text-[#061E8A] font-black uppercase tracking-wider block">Technician Comments</span>
                    <p className="text-xs text-gray-700 mt-1 italic">"{resultDraft.overallComments}"</p>
                  </div>
                )}

                {/* Validator Notes textarea */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                    <MessageSquare size={14} className="text-[#061E8A]" />
                    Reviewer Notes / Authorization Notes (Optional)
                  </label>
                  <textarea
                    placeholder="Enter any additional technical validation remarks to append to the report..."
                    value={validatorNotes}
                    onChange={e => setValidatorNotes(e.target.value)}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#061E8A] transition-all resize-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Sidebar Checklist & Sign-off (Right 1 column) */}
          <div className="space-y-6">
            {/* Release Checklist Card */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-gray-50 pb-3">
                <ClipboardList size={16} className="text-[#061E8A]" />
                <h3 className="text-sm font-bold text-gray-800">Release Checklist</h3>
              </div>

              <div className="space-y-3 pt-2">
                {[
                  ['patientAndTestVerified', 'Patient & Test Verified'],
                  ['resultsReviewedAndValidated', 'Results Reviewed & Validated'],
                  ['criticalValuesAddressed', 'Critical Values Addressed'],
                  ['unitsAndRefRangeChecked', 'Units & Reference Range Checked'],
                  ['technicalNotesAdded', 'Technical Notes Added (if any)']
                ].map(([key, label]) => (
                  <label key={key} className="flex items-start gap-3 cursor-pointer select-none">
                    <div className="relative flex items-center mt-0.5">
                      <input
                        type="checkbox"
                        checked={checklist[key]}
                        onChange={() => handleCheckboxChange(key)}
                        className="sr-only"
                      />
                      <div className={`w-4 h-4 rounded border transition-colors flex items-center justify-center ${checklist[key] ? 'bg-[#061E8A] border-[#061E8A]' : 'border-gray-300'}`}>
                        {checklist[key] && <Check size={10} className="text-white font-bold" />}
                      </div>
                    </div>
                    <span className="text-xs text-gray-600 font-medium leading-tight">{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Technician digital sign-off visual */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-50 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-green-500" />
                  <h3 className="text-sm font-bold text-gray-800">Digital Sign-Off</h3>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-green-50 text-green-600 border border-green-150 uppercase flex items-center gap-1">
                  ✓ Digitally Signed
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 items-center">
                <div className="space-y-3">
                  <div>
                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block">Technician</span>
                    <span className="text-xs font-bold text-gray-700 block">
                      {resultDraft?.submittedByName || resultDraft?.submittedBy || 'N/A'}
                    </span>
                    <span className="text-[10px] text-gray-400 font-medium block">Lab Technician</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block">Sign-Off Time</span>
                    <span className="text-xs font-bold text-gray-750 block">
                      {signOffTime}
                    </span>
                  </div>
                </div>

                <div className="border border-dashed border-gray-200 rounded-xl bg-gray-50/50 p-4 h-24 flex flex-col items-center justify-center relative overflow-hidden">
                  {signatureUrl ? (
                    <img
                      src={signatureUrl}
                      alt="Technician Signature"
                      className="max-h-20 max-w-full object-contain"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'block';
                      }}
                    />
                  ) : null}
                  <span
                    className="font-['Courier_New'] italic font-bold text-[#061E8A]/70 text-base text-center break-words px-2"
                    style={{ display: signatureUrl ? 'none' : 'block' }}
                  >
                    {resultDraft?.submittedByName || resultDraft?.submittedBy || 'Authorized'}
                  </span>
                </div>
              </div>
            </div>

            {/* Release Timeline & Audit Trail */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                <Clock size={16} className="text-[#061E8A]" />
                <h3 className="text-sm font-bold text-gray-800">Release Timeline & Audit</h3>
              </div>

              <div className="relative border-l-2 border-gray-100 ml-3 pl-6 space-y-5 py-2">
                {/* Step 1: Sample Collected */}
                <div className="relative">
                  <span className={`absolute -left-[31px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 bg-white ${targetItem?.collectedAt ? 'border-green-500' : 'border-gray-200'}`}>
                    {targetItem?.collectedAt && <div className="h-1.5 w-1.5 rounded-full bg-green-500" />}
                  </span>
                  <div>
                    <h4 className="text-[11px] font-bold text-gray-700">Sample Collected</h4>
                    <p className="text-[10px] text-gray-400 font-medium">Sample received by laboratory</p>
                    {targetItem?.collectedAt && (
                      <span className="text-[9px] font-bold text-gray-500 mt-1 block">
                        {new Date(targetItem.collectedAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true
                        })}
                      </span>
                    )}
                  </div>
                </div>

                {/* Step 2: Result Entered */}
                <div className="relative">
                  <span className={`absolute -left-[31px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 bg-white ${resultDraft ? 'border-green-500' : 'border-gray-200'}`}>
                    {resultDraft && <div className="h-1.5 w-1.5 rounded-full bg-green-500" />}
                  </span>
                  <div>
                    <h4 className={`text-[11px] font-bold ${resultDraft ? 'text-gray-700' : 'text-gray-400'}`}>Result Entered</h4>
                    <p className={`text-[10px] font-medium ${resultDraft ? 'text-gray-400' : 'text-gray-300'}`}>
                      by {resultDraft?.submittedByName || resultDraft?.submittedBy || 'Technician'}
                    </p>
                    {resultDraft && (resultDraft.submittedAt || resultDraft.savedAt) && (
                      <span className="text-[9px] font-bold text-gray-500 mt-1 block">
                        {new Date(resultDraft.submittedAt || resultDraft.savedAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true
                        })}
                      </span>
                    )}
                  </div>
                </div>

                {/* Step 3: Result Validated — active/pending */}
                <div className="relative">
                  <span className="absolute -left-[31px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-gray-200 bg-white">
                  </span>
                  <div>
                    <h4 className="text-[11px] font-bold text-gray-400">Result Validated</h4>
                    <p className="text-[10px] text-gray-300 font-medium">Pending validation review</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Validation Actions Panel */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
              <button
                onClick={handleValidateAndRelease}
                disabled={actionLoading || !allChecked}
                className="w-full bg-[#061E8A] text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#041357] transition-all shadow-md shadow-blue-900/10 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
              >
                {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
                Validate & Release Report
              </button>

              <button
                onClick={handleReturnForCorrection}
                disabled={actionLoading}
                className="w-full border border-red-200 text-red-650 bg-red-55/30 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-red-50 transition-all active:scale-95"
              >
                <RotateCcw size={14} />
                Return to Technician
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render list view of pending approvals
  const renderListView = () => {
    if (listLoading) {
      return (
        <div className="flex flex-col items-center justify-center py-32">
          <Loader2 className="w-12 h-12 text-[#061E8A] animate-spin mb-4" />
          <p className="text-gray-500 font-medium">Fetching validation queue...</p>
        </div>
      );
    }

    const filteredList = pendingItems.filter(item => {
      const query = searchQuery.toLowerCase();
      return (
        item.patientName?.toLowerCase().includes(query) ||
        item.testName?.toLowerCase().includes(query) ||
        item.barcode?.includes(searchQuery)
      );
    });

    return (
      <div className="px-8 py-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mb-3">
          <Link to="/lab/dashboard" className="hover:text-[#061E8A] transition-colors">Dashboard</Link>
          <span>›</span>
          <span className="text-gray-600 font-semibold">Validate & Release</span>
        </div>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight flex items-center gap-2">
              <ShieldCheck className="text-[#061E8A]" size={26} />
              Verify & Release Report
            </h1>
            <p className="text-sm text-gray-400 font-medium mt-0.5">
              Review results, authorize and release the final lab report
            </p>
          </div>
        </div>

        {/* Search bar */}
        <div className="flex flex-nowrap items-center gap-3 mb-6 bg-white p-3 rounded-2xl border border-gray-100 shadow-sm">
          <div className="relative flex-1 min-w-[200px]">
            <input
              type="text"
              placeholder="Search by Patient name, Test name, Barcode..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-4 pr-10 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-semibold focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all text-gray-700"
            />
          </div>
          <button
            onClick={fetchQueue}
            className="p-2 bg-gray-50 hover:bg-gray-100 text-gray-500 rounded-xl transition-all"
            title="Refresh list"
          >
            <RotateCcw size={15} />
          </button>
        </div>

        {/* Pending approvals list */}
        {filteredList.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center max-w-lg mx-auto mt-8">
            <div className="w-16 h-16 bg-blue-50 text-[#061E8A] rounded-2xl flex items-center justify-center mx-auto mb-4">
              <ShieldCheck size={32} />
            </div>
            <h3 className="text-base font-bold text-gray-800">Clear Validation Queue</h3>
            <p className="text-xs text-gray-400 mt-2 leading-relaxed">
              There are no pending lab results awaiting validation by other technicians at this time.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredList.map((item) => (
              <div
                key={item.itemId}
                className={`rounded-2xl shadow-sm border p-5 flex flex-col justify-between transition-all duration-300 group ${item.priority === 'high' ? 'border-red-300 bg-red-50/30 shadow-[0_0_15px_rgba(220,38,38,0.1)]' : 'bg-white border-gray-100 hover:shadow-md hover:border-[#061E8A]/20'}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider bg-gray-50 px-2.5 py-1 rounded">
                      {item.barcode || 'N/A'}
                    </span>
                    <span className="text-[10px] text-gray-400 flex items-center gap-1">
                      <Clock size={11} /> {item.submittedAt ? new Date(item.submittedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Today'}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-xs font-black text-gray-400 block mb-0.5 uppercase tracking-wider">Patient</h4>
                    <span className="text-sm font-bold text-gray-800 block truncate leading-snug">
                      {item.patientName}
                    </span>
                    <span className="text-[10px] text-gray-400 font-semibold">
                      {item.patientAge} Y / {item.patientGender}
                    </span>
                  </div>

                  <div className="h-px bg-gray-50" />

                  <div>
                    <h4 className={`text-xs font-black block mb-0.5 uppercase tracking-wider ${item.priority === 'high' ? 'text-red-500' : 'text-gray-400'}`}>Test Details</h4>
                    <div className="flex flex-col items-start gap-1 w-full overflow-hidden">
                      <span className={`text-sm font-bold block truncate leading-snug w-full ${item.priority === 'high' ? 'text-red-700' : 'text-[#061E8A]'}`}>
                        {item.testName}
                      </span>
                      {item.priority === 'high' && (
                        <span className="bg-red-100 text-red-600 border border-red-200 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-widest flex items-center gap-1 w-fit">
                          <span className="w-1.5 h-1.5 bg-red-500 rounded-full" /> Emergency
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mt-1">
                      Type: {item.resultType}
                    </span>
                  </div>

                  <div className="h-px bg-gray-50" />

                  <div className="bg-[#EFF4FF] p-2.5 rounded-xl flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-[#061E8A]/10 flex items-center justify-center text-[10px] font-bold text-[#061E8A]">
                      {item.submittedBy?.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-400 font-bold uppercase block leading-none">Submitted By</span>
                      <span className="text-xs font-bold text-gray-700">{item.submittedBy}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <Link
                    to={`/lab/validate-release/${item.itemId}`}
                    className="w-full bg-[#061E8A] text-white py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#041357] transition-all group-hover:shadow-lg group-hover:shadow-blue-900/10 active:scale-95"
                  >
                    <ShieldCheck size={14} />
                    Verify & Release
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-auto">
      {itemId ? renderDetailView() : renderListView()}
    </div>
  );
}

export default ValidateRelease;
