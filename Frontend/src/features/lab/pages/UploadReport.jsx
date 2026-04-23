import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Loader2, Upload, CheckCircle2, AlertCircle, Info, Beaker, FileText, Activity } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { getMyActiveTests, submitLabResult, getResultTemplate } from '../services/labService';

function UploadReport() {
  const { itemId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [targetItem, setTargetItem] = useState(null);
  const [template, setTemplate] = useState(null);
  const [errors, setErrors] = useState({});

  // ── Form State (Dynamic) ──────────────────────────────────────────────────
  const [numericValue, setNumericValue] = useState('');
  const [panelResults, setPanelResults] = useState([]); // Array for MULTIPLE_NUMERIC
  const [resultValue, setResultValue] = useState(''); // For POSITIVE_NEGATIVE
  const [ctValue, setCtValue] = useState('');
  const [comments, setComments] = useState('');
  const [organism, setOrganism] = useState('');
  const [colonyCount, setColonyCount] = useState('');
  const [noGrowth, setNoGrowth] = useState(false);
  const [sensitivity, setSensitivity] = useState({}); // { antibiotic: 'S'/'I'/'R' }
  const [interpretation, setInterpretation] = useState('');
  const [valueText, setValueText] = useState('');
  const [structuredFindings, setStructuredFindings] = useState({});
  const [diagnosisSummary, setDiagnosisSummary] = useState('');
  const [file, setFile] = useState(null);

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
            
            // Initialize MULTIPLE_NUMERIC state
            if (templateData.resultType === 'MULTIPLE_NUMERIC' && templateData.parameters) {
              setPanelResults(templateData.parameters.map(p => ({
                parameter: p.name,
                value: '',
                unit: p.unit,
                refLow: p.refLow,
                refHigh: p.refHigh,
                flag: 'NORMAL'
              })));
            }

            // Initialize STRUCTURED_TEXT state
            if (templateData.resultType === 'STRUCTURED_TEXT') {
              const initialFindings = {};
              templateData.positiveNegativeOptions?.forEach(opt => {
                initialFindings[opt] = '';
              });
              setStructuredFindings(initialFindings);
            }

            // Initialize SENSITIVITY state
            if (templateData.resultType === 'SENSITIVITY_TABLE' && templateData.antibiotics) {
              const initialSens = {};
              templateData.antibiotics.forEach(a => initialSens[a] = '');
              setSensitivity(initialSens);
            }

            // Initialize POSITIVE_NEGATIVE state for Dengue (multi-param)
            if (templateData.resultType === 'POSITIVE_NEGATIVE' && templateData.positiveNegativeOptions?.length > 1) {
                setStructuredFindings(Object.fromEntries(templateData.positiveNegativeOptions.map(opt => [opt, ''])));
            }
          }
        } catch (e) {
          console.error("Error fetching data:", e);
        } finally {
          setFetchLoading(false);
        }
      };
      initPage();
    }
  }, [itemId]);

  // ── Logic Helpers ────────────────────────────────────────────────────────

  const getFlag = (val, low, high) => {
    if (!val || low === null || high === null) return 'NORMAL';
    const v = parseFloat(val);
    if (v < low) return 'LOW';
    if (v > high) return 'HIGH';
    return 'NORMAL';
  };

  const getFlagColor = (flag) => {
    if (flag === 'HIGH') return 'text-red-600 bg-red-100';
    if (flag === 'LOW') return 'text-orange-600 bg-orange-100';
    return 'text-emerald-600 bg-emerald-100';
  };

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

  const validate = () => {
    const newErrors = {};
    if (template.resultType === 'NUMERIC' && !numericValue) newErrors.numericValue = "Value is required";
    if (template.resultType === 'MULTIPLE_NUMERIC' && panelResults.some(p => !p.value)) newErrors.panel = "All values are required";
    if (template.resultType === 'POSITIVE_NEGATIVE' && !template.positiveNegativeOptions?.length && !resultValue) newErrors.resultValue = "Result is required";
    if (template.resultType === 'POSITIVE_NEGATIVE' && template.positiveNegativeOptions?.length > 0 && Object.values(structuredFindings).some(v => !v)) newErrors.resultValue = "All results are required";
    if (template.resultType === 'FILE' && !diagnosisSummary) newErrors.diagnosisSummary = "Diagnosis summary is required";
    // File is now optional
    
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
          payload.unit = template.parameters[0].unit;
          payload.referenceRangeLow = template.parameters[0].refLow;
          payload.referenceRangeHigh = template.parameters[0].refHigh;
          break;
        case 'MULTIPLE_NUMERIC':
          payload.panelResultsJson = JSON.stringify(panelResults);
          break;
        case 'POSITIVE_NEGATIVE':
          if (template.positiveNegativeOptions?.length > 1) {
            // e.g. Dengue IgM/IgG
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
          if (template.testCode === 'STC012') { // Stool summary
             const summ = Object.entries(structuredFindings)
                .filter(([k, v]) => v === 'POSITIVE')
                .map(([k]) => k.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()))
                .join(', ');
             payload.valueText = summ ? `Stool Findings: ${summ}` : "Stool: No significant findings";
          }
          break;
        case 'FILE':
          payload.diagnosisSummary = diagnosisSummary;
          break;
        default:
          payload.valueText = valueText;
      }

      const response = await submitLabResult(targetItem.itemId, payload, file);
      
      // Extract PDF info from response
      const pdfUrl = response?.pdfUrl;
      
      alert("Test results submitted successfully! Report generated.");
      
      // Navigate to TestDetails with state
      navigate(`/lab/requests/${targetItem.itemId}`, { 
        state: { 
          pdfUrl: pdfUrl, 
          justSubmitted: true 
        },
        replace: true
      });
    } catch (error) {
      alert("Error submitting results: " + (error.response?.data?.message || "Internal server error"));
    } finally {
      setLoading(false);
    }
  };

  // ── Render Form Sections ──────────────────────────────────────────────────

  const renderNumericForm = () => {
    const p = template.parameters[0];
    const flag = getFlag(numericValue, p.refLow, p.refHigh);
    return (
      <div className="space-y-6">
        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-end gap-6">
            <div className="flex-1 space-y-2">
              <label className="block text-sm font-black text-gray-700 uppercase tracking-wider">Observed Value</label>
              <div className="flex items-center gap-4">
                <input
                  type="number"
                  placeholder="e.g. 14.2"
                  value={numericValue}
                  onChange={(e) => setNumericValue(e.target.value)}
                  className={`flex-1 px-6 py-4 bg-gray-50 border rounded-2xl text-2xl font-black transition-all outline-none focus:ring-4 focus:ring-blue-50
                    ${errors.numericValue ? 'border-red-300' : 'border-gray-100 focus:border-[#2aa7ff]'}`}
                />
                <span className="text-xl font-bold text-gray-400 bg-gray-100 px-6 py-4 rounded-2xl min-w-[100px] text-center">
                  {p.unit}
                </span>
              </div>
            </div>
            {numericValue && (
               <div className={`px-8 py-4 rounded-2xl font-black text-lg tracking-tighter shadow-sm animate-in zoom-in-95 duration-200 ${getFlagColor(flag)}`}>
                  {flag}
               </div>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm font-bold text-gray-400 bg-gray-50 p-4 rounded-xl border border-gray-100/50">
             <Info size={16} />
             Normal Reference Range: {p.refLow} – {p.refHigh} {p.unit}
          </div>
        </div>
      </div>
    );
  };

  const renderMultipleNumericForm = () => {
    const abnormalCount = panelResults.filter(p => p.flag !== 'NORMAL').length;
    return (
      <div className="space-y-6">
        <div className="overflow-hidden bg-white rounded-2xl border border-gray-100 shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-6 py-4 text-[11px] font-black text-gray-500 uppercase tracking-widest">Parameter</th>
                <th className="px-6 py-4 text-[11px] font-black text-gray-500 uppercase tracking-widest">Value</th>
                <th className="px-6 py-4 text-[11px] font-black text-gray-500 uppercase tracking-widest text-center">Unit</th>
                <th className="px-6 py-4 text-[11px] font-black text-gray-500 uppercase tracking-widest">Ref. Range</th>
                <th className="px-6 py-4 text-[11px] font-black text-gray-500 uppercase tracking-widest text-right">Flag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {panelResults.map((p, idx) => (
                <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                  <td className="px-6 py-4 font-bold text-gray-700">{p.parameter}</td>
                  <td className="px-6 py-4">
                    <input
                      type="number"
                      value={p.value}
                      onChange={(e) => handlePanelChange(idx, e.target.value)}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg font-bold focus:ring-2 focus:ring-blue-100 outline-none"
                    />
                  </td>
                  <td className="px-6 py-4 text-center font-bold text-gray-400 text-sm">{p.unit}</td>
                  <td className="px-6 py-4 text-xs font-bold text-gray-400">{p.refLow} – {p.refHigh}</td>
                  <td className="px-6 py-4 text-right">
                    {p.value && (
                       <span className={`px-3 py-1 rounded-full text-[10px] font-black tracking-tighter uppercase ${getFlagColor(p.flag)}`}>
                         {p.flag}
                       </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-6 bg-gray-50/50 border-t border-gray-100 flex justify-between items-center">
             <p className="text-sm font-bold text-gray-500">Total Parameters: {panelResults.length}</p>
             <p className={`text-sm font-black tracking-tight ${abnormalCount > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                {abnormalCount} abnormal values detected
             </p>
          </div>
        </div>
      </div>
    );
  };

  const renderPositiveNegativeForm = () => {
    const options = template.positiveNegativeOptions || ['Result'];
    return (
      <div className="space-y-8">
        {options.map((opt, idx) => (
          <div key={idx} className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm space-y-4">
            <label className="block text-sm font-black text-gray-700 uppercase tracking-wider">{opt}</label>
            <div className="flex flex-wrap gap-4">
              {['POSITIVE', 'NEGATIVE', 'BORDERLINE'].map(val => {
                const currentVal = options.length > 1 ? structuredFindings[opt] : resultValue;
                const isActive = currentVal === val;
                let activeColor = 'bg-gray-100 text-gray-400';
                if (isActive) {
                  if (val === 'POSITIVE') activeColor = 'bg-red-500 text-white shadow-lg shadow-red-100';
                  else if (val === 'NEGATIVE') activeColor = 'bg-emerald-500 text-white shadow-lg shadow-emerald-100';
                  else activeColor = 'bg-amber-500 text-white shadow-lg shadow-amber-100';
                }
                return (
                  <button
                    key={val}
                    onClick={() => options.length > 1 ? handleStructuredChange(opt, val) : setResultValue(val)}
                    className={`flex-1 min-w-[140px] py-4 rounded-2xl font-black text-sm tracking-tight transition-all duration-200 border-2
                      ${isActive ? 'border-transparent' : 'border-gray-50 bg-white text-gray-400 hover:border-gray-200'}`}
                  >
                    {val}
                  </button>
                );
              })}
            </div>
            {opt === 'COVID-19 PCR' && (
               <div className="pt-6 animate-in slide-in-from-top-2 duration-300">
                  <label className="block text-sm font-bold text-gray-600 mb-2">Ct Value (Cycle Threshold)</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 28.5"
                    value={ctValue}
                    onChange={(e) => setCtValue(e.target.value)}
                    className="w-48 px-6 py-3 bg-gray-50 border border-gray-100 rounded-xl font-bold"
                  />
               </div>
            )}
          </div>
        ))}
        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm space-y-4">
           <label className="block text-sm font-black text-gray-700 uppercase tracking-wider">Clinical Remarks</label>
           <textarea
              placeholder="Enter specific observations..."
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              className="w-full p-6 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-4 focus:ring-blue-50 transition-all"
              rows={3}
           />
        </div>
      </div>
    );
  };

  const renderSensitivityForm = () => {
    return (
      <div className="space-y-8">
        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm space-y-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-black tracking-tight flex items-center gap-2">
               <Beaker className="text-blue-500" size={20} /> Organism Isolation
            </h3>
            <label className="flex items-center gap-3 cursor-pointer group">
               <input type="checkbox" checked={noGrowth} onChange={(e) => setNoGrowth(e.target.checked)} className="w-5 h-5 rounded-md text-blue-500 focus:ring-0" />
               <span className="text-sm font-black text-gray-500 uppercase tracking-widest group-hover:text-blue-500 transition-colors">No Growth Observed</span>
            </label>
          </div>
          <div className={`grid grid-cols-2 gap-8 transition-opacity duration-300 ${noGrowth ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>
            <div className="space-y-2">
               <label className="block text-xs font-black text-gray-400 uppercase tracking-widest">Identified Organism</label>
               <input
                 placeholder="e.g. Escherichia coli"
                 value={organism}
                 onChange={(e) => setOrganism(e.target.value)}
                 className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl font-bold text-lg"
               />
            </div>
            <div className="space-y-2">
               <label className="block text-xs font-black text-gray-400 uppercase tracking-widest">Colony Count (CFU/mL)</label>
               <input
                 type="number"
                 placeholder="e.g. 100000"
                 value={colonyCount}
                 onChange={(e) => setColonyCount(e.target.value)}
                 className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl font-bold text-lg"
               />
            </div>
          </div>
        </div>

        {!noGrowth && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="px-8 py-4 bg-[#212121] flex justify-between items-center">
                <span className="text-white font-bold text-sm tracking-tight uppercase">Antibiotic Sensitivity Panel</span>
                <div className="flex gap-4">
                   <span className="text-[10px] font-black text-gray-400 tracking-widest uppercase flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Sensitive</span>
                   <span className="text-[10px] font-black text-gray-400 tracking-widest uppercase flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500" /> Intermediate</span>
                   <span className="text-[10px] font-black text-gray-400 tracking-widest uppercase flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500" /> Resistant</span>
                </div>
             </div>
             <table className="w-full text-left border-collapse">
                <tbody className="divide-y divide-gray-50">
                   {template.antibiotics?.map(ab => (
                      <tr key={ab} className="hover:bg-blue-50/30 transition-colors">
                         <td className="px-8 py-4 font-bold text-gray-700">{ab}</td>
                         <td className="px-8 py-4">
                            <div className="flex gap-2">
                               {['S', 'I', 'R'].map(lvl => (
                                  <button
                                     key={lvl}
                                     onClick={() => handleSensitivityChange(ab, lvl)}
                                     className={`w-10 h-10 rounded-xl font-black text-sm transition-all duration-200 border-2
                                        ${sensitivity[ab] === lvl 
                                           ? (lvl === 'S' ? 'bg-emerald-500 border-emerald-500 text-white' : lvl === 'I' ? 'bg-amber-500 border-amber-500 text-white' : 'bg-red-500 border-red-500 text-white')
                                           : 'bg-white border-gray-100 text-gray-300 hover:border-gray-200'}`}
                                  >
                                     {lvl}
                                  </button>
                               ))}
                            </div>
                         </td>
                      </tr>
                   ))}
                </tbody>
             </table>
             <div className="p-8 border-t border-gray-100 space-y-4 bg-gray-50/50">
                <label className="block text-sm font-black text-gray-700 uppercase tracking-wider">Final Interpretation</label>
                <textarea
                   placeholder="Clinical summary of sensitivity..."
                   value={interpretation}
                   onChange={(e) => setInterpretation(e.target.value)}
                   className="w-full p-6 bg-white border border-gray-100 rounded-2xl outline-none focus:ring-4 focus:ring-blue-50 transition-all"
                   rows={3}
                />
             </div>
          </div>
        )}
      </div>
    );
  };

  const renderStructuredTextForm = () => {
    if (template.testCode === 'STC012') { // Stool
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {template.positiveNegativeOptions?.map(opt => (
            <div key={opt} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
              <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest">
                {opt.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
              </label>
              <div className="flex gap-2">
                {['POSITIVE', 'NEGATIVE', 'NOT_EXAMINED'].map(val => {
                   const isActive = structuredFindings[opt] === val;
                   const label = val.replace('_', ' ');
                   return (
                     <button
                        key={val}
                        onClick={() => handleStructuredChange(opt, val)}
                        className={`flex-1 py-3 px-1 rounded-xl text-[10px] font-black tracking-tighter transition-all duration-200 border-2
                          ${isActive 
                             ? (val === 'POSITIVE' ? 'bg-red-500 border-red-500 text-white' : val === 'NEGATIVE' ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-gray-500 border-gray-500 text-white')
                             : 'bg-white border-gray-50 text-gray-300 hover:border-gray-100'}`}
                     >
                        {label}
                     </button>
                   );
                })}
              </div>
            </div>
          ))}
        </div>
      );
    }
    
    if (template.testCode === 'PAP020') { // Pap Smear
       return (
          <div className="space-y-8">
             <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm grid grid-cols-2 gap-8">
                <div className="space-y-2">
                   <label className="block text-xs font-black text-gray-400 uppercase tracking-widest">Bethesda Classification</label>
                   <select 
                     value={structuredFindings.bethesdaClass}
                     onChange={(e) => handleStructuredChange('bethesdaClass', e.target.value)}
                     className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl font-bold appearance-none outline-none focus:ring-4 focus:ring-blue-50"
                   >
                      <option value="">Select Class</option>
                      {['NILM', 'ASCUS', 'LSIL', 'HSIL', 'AGC', 'MALIGNANT'].map(v => <option key={v} value={v}>{v}</option>)}
                   </select>
                </div>
                <div className="space-y-2">
                   <label className="block text-xs font-black text-gray-400 uppercase tracking-widest">Specimen Adequacy</label>
                   <select 
                     value={structuredFindings.adequacy}
                     onChange={(e) => handleStructuredChange('adequacy', e.target.value)}
                     className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl font-bold appearance-none outline-none focus:ring-4 focus:ring-blue-50"
                   >
                      <option value="">Select Adequacy</option>
                      {['SATISFACTORY', 'UNSATISFACTORY'].map(v => <option key={v} value={v}>{v}</option>)}
                   </select>
                </div>
             </div>
             <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm space-y-4">
                <label className="block text-sm font-black text-gray-700 uppercase tracking-wider">Cytological Comments</label>
                <textarea
                   placeholder="Detailed findings..."
                   value={structuredFindings.comments}
                   onChange={(e) => handleStructuredChange('comments', e.target.value)}
                   className="w-full p-6 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-4 focus:ring-blue-50 transition-all"
                   rows={5}
                />
             </div>
          </div>
       );
    }
    return null;
  };

  const renderFileForm = () => {
    return (
      <div className="space-y-8">
        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm space-y-4">
           <label className="block text-sm font-black text-gray-700 uppercase tracking-wider">Final Diagnosis Summary</label>
           <input
             placeholder="e.g. Findings suspicious of localized adenocarcinoma..."
             value={diagnosisSummary}
             onChange={(e) => setDiagnosisSummary(e.target.value)}
             className={`w-full px-6 py-4 bg-gray-50 border rounded-2xl font-bold transition-all outline-none focus:ring-4 focus:ring-blue-50
               ${errors.diagnosisSummary ? 'border-red-300' : 'border-gray-100 focus:border-blue-400'}`}
           />
        </div>
        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm space-y-6">
           <label className="block text-sm font-black text-gray-700 uppercase tracking-wider">Upload Pathological Report (PDF/IMAGE)</label>
           <label className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-3xl cursor-pointer transition-all duration-300 hover:bg-blue-50/50
              ${errors.file ? 'border-red-300' : 'border-gray-100 hover:border-blue-300'}`}>
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                {file ? (
                   <>
                     <CheckCircle2 className="w-12 h-12 text-emerald-500 mb-4" />
                     <p className="text-sm font-black text-gray-700 uppercase tracking-tight">{file.name}</p>
                     <p className="text-[10px] text-gray-400 mt-1 uppercase font-bold">{(file.size / (1024 * 1024)).toFixed(2)} MB • Ready for submission</p>
                   </>
                ) : (
                   <>
                     <Upload className="w-12 h-12 text-gray-300 mb-4 group-hover:text-blue-500 transition-colors" />
                     <p className="text-sm font-bold text-gray-500 uppercase tracking-tight">Click or Drag to Upload Report</p>
                     <p className="text-[10px] text-gray-400 mt-2 uppercase font-black tracking-widest">PDF • PNG • JPG • Max 10MB</p>
                   </>
                )}
              </div>
              <input type="file" className="hidden" onChange={(e) => setFile(e.target.files[0])} />
           </label>
        </div>
      </div>
    );
  };

  const renderFormContent = () => {
    if (!template) return null;
    switch (template.resultType) {
      case 'NUMERIC': return renderNumericForm();
      case 'MULTIPLE_NUMERIC': return renderMultipleNumericForm();
      case 'POSITIVE_NEGATIVE': return renderPositiveNegativeForm();
      case 'SENSITIVITY_TABLE': return renderSensitivityForm();
      case 'STRUCTURED_TEXT': return renderStructuredTextForm();
      case 'FILE': return renderFileForm();
      default: return null;
    }
  };

  if (!itemId) {
    return (
      <div className="flex flex-col h-screen bg-[#F9F9F9]">
        <Navbar />
        <div className="flex flex-1 overflow-hidden">
          <Sidebar />
          <div className="flex-1 overflow-auto flex items-center justify-center p-12">
            <div className="bg-white p-10 rounded-3xl shadow-sm text-center max-w-md border border-gray-100">
              <AlertCircle size={48} className="mx-auto text-amber-500 mb-4" />
              <h2 className="text-2xl font-black text-gray-800 tracking-tight">No Test Selected</h2>
              <p className="text-gray-500 mt-2 mb-8 font-medium">Please select a test from the processing list to enter results.</p>
              <Link to="/lab/test-processing" className="bg-[#2aa7ff] text-white px-10 py-4 rounded-2xl font-black text-sm shadow-lg shadow-blue-100 inline-block uppercase tracking-widest">
                Go to Test Queue
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-[#F9F9F9] font-['Poppins',sans-serif]">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-auto">
          <div className="max-w-6xl mx-auto px-8 py-10 space-y-10">
            
            {/* Page Header */}
            <div className="flex items-center justify-between">
               <div className="space-y-1">
                  <h1 className="text-3xl font-black text-gray-900 tracking-tighter flex items-center gap-3">
                     <Activity className="text-blue-500" size={32} /> Result Entry Dashboard
                  </h1>
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Workflow Step 3/4 • Submission</p>
               </div>
               <Link to="/lab/test-processing" className="text-sm font-black text-[#2aa7ff] uppercase tracking-widest hover:underline">
                  ← Back to queue
               </Link>
            </div>

            {fetchLoading ? (
               <div className="py-40 text-center text-gray-500 flex flex-col items-center gap-6">
                  <Loader2 className="animate-spin text-[#2aa7ff]" size={48} />
                  <p className="font-black text-gray-400 uppercase tracking-widest animate-pulse">Syncing Test Configurations...</p>
               </div>
            ) : targetItem ? (
              <div className="grid grid-cols-1 gap-10">
                {/* Patient & Test Context Card */}
                <div className="bg-white rounded-[2.5rem] shadow-[0_15px_50px_rgba(0,0,0,0.03)] p-10 flex flex-col md:flex-row gap-10 border border-gray-50">
                  <div className="flex items-center gap-6 md:w-2/5 md:border-r border-gray-100 md:pr-10">
                     <div className="bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-600 w-24 h-24 rounded-3xl flex items-center justify-center font-black text-3xl shadow-inner uppercase tracking-tighter">
                        {targetItem.patientName?.substring(0, 2)}
                     </div>
                    <div className="space-y-1">
                      <h3 className="font-black text-2xl text-gray-800 tracking-tighter">{targetItem.patientName}</h3>
                      <div className="flex items-center gap-2 px-3 py-1 bg-gray-50 rounded-lg w-fit">
                         <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">ID: {targetItem.patientId}</span>
                      </div>
                      <p className="text-xs font-bold text-[#2aa7ff] uppercase tracking-widest mt-2">Barcode: {targetItem.barcodeNumber}</p>
                    </div>
                  </div>

                  <div className="md:w-3/5 grid grid-cols-2 gap-y-6 gap-x-10 items-center">
                    <div className="space-y-1">
                       <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest block">Analysis Target</span>
                       <p className="font-black text-lg text-gray-700 tracking-tight flex items-center gap-2">
                          <Beaker size={18} className="text-blue-500" /> {targetItem.testName}
                       </p>
                    </div>
                    <div className="space-y-1 text-right md:text-left">
                       <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest block">Current Workflow</span>
                       <div className="flex items-center justify-end md:justify-start gap-2">
                          <span className="w-3 h-3 rounded-full bg-blue-500 animate-pulse" />
                          <p className="font-black text-blue-500 uppercase tracking-tighter">{targetItem.status.replace(/_/g, ' ')}</p>
                       </div>
                    </div>
                    <div className="space-y-1">
                       <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest block">Sample Type</span>
                       <p className="font-bold text-gray-600">{targetItem.sampleType || 'N/A'}</p>
                    </div>
                    <div className="space-y-1 text-right md:text-left">
                       <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest block">Requesting Physician</span>
                       <p className="font-bold text-gray-600">Dr. {targetItem.doctorName}</p>
                    </div>
                  </div>
                </div>

                {/* Main Form Area */}
                <div className="space-y-8 animate-in fade-in duration-700 slide-in-from-bottom-6">
                   <div className="flex items-center gap-3 ml-2">
                      <FileText className="text-gray-400" size={20} />
                      <h2 className="text-sm font-black text-gray-400 uppercase tracking-[0.2em]">{template?.resultType.replace(/_/g, ' ')} DATA ENTRY</h2>
                   </div>
                   
                   {renderFormContent()}

                   {/* Global Validation Error */}
                   {Object.keys(errors).length > 0 && (
                      <div className="p-4 bg-red-50 rounded-2xl border border-red-100 flex items-center gap-3 text-red-600 animate-bounce">
                         <AlertCircle size={20} />
                         <span className="text-sm font-bold uppercase tracking-tight">Please complete all required fields correctly before submitting.</span>
                      </div>
                   )}

                   {/* Submission Bar */}
                   <div className="pt-10 flex items-center justify-between border-t border-gray-100 px-2">
                      <div className="flex items-center gap-3 text-gray-400">
                         <Info size={16} />
                         <span className="text-xs font-bold uppercase tracking-widest">Once submitted, results are final and visible to doctors.</span>
                      </div>
                      <div className="flex gap-4">
                         <button 
                           onClick={() => navigate('/lab/test-processing')}
                           className="px-8 py-4 bg-white text-gray-400 rounded-2xl font-black text-xs uppercase tracking-widest border border-gray-100 hover:bg-gray-50 transition-colors"
                         >
                           Discard
                         </button>
                         <button
                           onClick={handleSubmit}
                           disabled={loading}
                           className="bg-[#2aa7ff] text-white px-12 py-4 rounded-2xl font-black text-xs shadow-xl shadow-blue-100 flex items-center gap-3 hover:bg-blue-600 transition-all uppercase tracking-widest"
                         >
                           {loading ? <Loader2 className="animate-spin" size={18} /> : <><CheckCircle2 size={18} /> Push To Laboratory Record</>}
                         </button>
                      </div>
                   </div>
                </div>
              </div>
            ) : (
              <div className="py-20 text-center">
                 <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                    <AlertCircle className="text-red-500" size={40} />
                 </div>
                 <h3 className="text-2xl font-black text-gray-800 tracking-tight mb-2">Unauthorized or Missing Data</h3>
                 <p className="text-gray-500 font-medium">This test item was not found or is not assigned to your laboratory unit.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default UploadReport;
