import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Loader2, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { getMyActiveTests, submitLabResult } from '../services/labService';

function UploadReport() {
  const { itemId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [targetItem, setTargetItem] = useState(null);
  
  // Form State
  const [valueNumber, setValueNumber] = useState('');
  const [unit, setUnit] = useState('');
  const [valueText, setValueText] = useState('');
  const [file, setFile] = useState(null);
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    if (itemId) {
      const fetchItem = async () => {
        setFetchLoading(true);
        try {
          const data = await getMyActiveTests();
          const item = data.find(i => String(i.itemId) === String(itemId));
          if (item) {
            setTargetItem(item);
          }
        } catch (e) {
          console.error("Error fetching item:", e);
        } finally {
          setFetchLoading(false);
        }
      };
      fetchItem();
    }
  }, [itemId]);

  const handleSubmit = async () => {
    if (!targetItem) return;
    setLoading(true);
    try {
      const resultData = {
        valueNumber: valueNumber ? parseFloat(valueNumber) : null,
        unit: unit || null,
        valueText: valueText || remarks // Use remarks as default for text result if not specified
      };

      await submitLabResult(targetItem.itemId, resultData, file);
      alert("Test results submitted successfully! Report generated.");
      navigate('/lab/test-processing');
    } catch (error) {
      alert("Error submitting results: " + (error.response?.data?.message || "Internal server error"));
    } finally {
      setLoading(false);
    }
  };

  if (!itemId) {
    return (
      <div className="flex flex-col h-screen bg-[#F9F9F9]">
        <Navbar />
        <div className="flex flex-1 overflow-hidden">
          <Sidebar />
          <div className="flex-1 overflow-auto flex items-center justify-center p-12">
            <div className="bg-white p-10 rounded-2xl shadow-sm text-center max-w-md">
              <AlertCircle size={48} className="mx-auto text-amber-500 mb-4" />
              <h2 className="text-xl font-bold text-gray-800">No Test Selected</h2>
              <p className="text-gray-500 mt-2 mb-6">Please select a test from the processing list to enter results.</p>
              <Link to="/lab/test-processing" className="bg-[#2aa7ff] text-white px-6 py-2 rounded-lg font-bold">
                Go to Test Processing
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-[#F9F9F9]">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-auto">
          <div className="px-8 py-6 space-y-6">
            <h1 className="text-[22px] font-bold text-black">Result Entry & Submission</h1>

          {fetchLoading ? (
             <div className="py-20 text-center text-gray-500 flex flex-col items-center gap-2">
                <Loader2 className="animate-spin text-[#2aa7ff]" />
                <p>Fetching test configuration...</p>
             </div>
          ) : targetItem ? (
            <>
              {/* Patient Info Card */}
              <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] p-6 flex gap-6">
                <div className="flex items-center gap-4 w-1/3 border-r pr-6">
                   <div className="bg-blue-50 text-blue-600 p-4 rounded-full font-bold text-xl uppercase tracking-tighter shadow-inner">
                      {targetItem.patientName?.substring(0, 2)}
                   </div>
                  <div>
                    <h3 className="font-bold text-lg">{targetItem.patientName}</h3>
                    <p className="text-sm font-mono text-gray-400">Barcode: {targetItem.barcodeNumber}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 text-sm text-gray-700 w-2/3 items-center">
                  <p><strong>Item ID:</strong> #{targetItem.itemId}</p>
                  <p><strong>Test:</strong> {targetItem.testName}</p>
                  <p><strong>Status:</strong> <span className="text-blue-500 font-bold uppercase tracking-tighter">{targetItem.status.replace(/_/g, ' ')}</span></p>
                </div>
              </div>

              {/* Data Entry Card */}
              <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] overflow-hidden">
                <div className="bg-[#212121] px-6 py-4">
                  <h2 className="text-white font-bold text-base flex items-center gap-2">
                    Parameter Entry Dashboard
                  </h2>
                </div>

                <div className="p-8">
                  <div className="grid grid-cols-2 gap-8">
                    {/* Numeric Value Entry */}
                    <div className="space-y-4">
                      <label className="block text-sm font-bold text-gray-700">Numeric Result</label>
                      <div className="flex gap-4">
                        <input
                          type="number"
                          placeholder="Value (e.g. 107.5)"
                          value={valueNumber}
                          onChange={(e) => setValueNumber(e.target.value)}
                          className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-400 text-lg font-bold"
                        />
                        <input
                          type="text"
                          placeholder="Unit (mg/dL)"
                          value={unit}
                          onChange={(e) => setUnit(e.target.value)}
                          className="w-24 px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-400 font-bold text-gray-600"
                        />
                      </div>
                    </div>

                    {/* Text Findings Entry */}
                    <div className="space-y-4">
                      <label className="block text-sm font-bold text-gray-700">Key Observations / Text Result</label>
                      <input
                        type="text"
                        placeholder="Summary of findings..."
                        value={valueText}
                        onChange={(e) => setValueText(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-400"
                      />
                    </div>
                  </div>

                  {/* File Upload Section */}
                  <div className="mt-10 pt-8 border-t border-gray-100">
                    <label className="block text-sm font-bold text-gray-700 mb-4">Attach Analysis Report (PDF/Image)</label>
                    <div className="flex items-center gap-6">
                      <label className="flex flex-col items-center justify-center w-64 h-32 border-2 border-dashed border-gray-300 rounded-2xl cursor-pointer hover:bg-gray-50 transition-colors">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                          <Upload className="w-8 h-8 text-gray-400 mb-2" />
                          <p className="text-xs text-gray-500">{file ? file.name : 'Click to upload files'}</p>
                        </div>
                        <input type="file" className="hidden" onChange={(e) => setFile(e.target.files[0])} />
                      </label>
                      <div className="text-xs text-gray-400 max-w-xs capitalize italic">
                        Upload raw data from machine or manual scan if applicable. Supports PDF, PNG, JPG.
                      </div>
                    </div>
                  </div>

                  {/* Remarks Section */}
                  <div className="mt-10 pt-8 border-t border-gray-100">
                    <label className="block text-sm font-bold text-gray-700 mb-4">Internal Remarks (Optional)</label>
                    <textarea
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      rows="4"
                      className="w-full border border-gray-200 rounded-2xl p-4 focus:ring-2 focus:ring-blue-400"
                      placeholder="Enter technician remarks for doctor review..."
                    />
                  </div>

                  {/* Submission Actions */}
                  <div className="mt-10 pt-8 border-t border-gray-100 flex justify-end gap-3">
                    <button 
                      onClick={() => navigate('/lab/test-processing')}
                      className="px-8 py-3 bg-gray-100 text-gray-600 rounded-xl font-bold text-sm hover:bg-gray-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSubmit}
                      disabled={loading}
                      className="bg-blue-600 text-white px-10 py-3 rounded-xl font-bold text-sm shadow-lg shadow-blue-100 flex items-center gap-2 hover:bg-blue-700"
                    >
                      {loading ? <Loader2 className="animate-spin" size={18} /> : <><CheckCircle2 size={18} /> Submit Results</>}
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="py-20 text-center text-red-500">Test item not found or not assigned to you.</div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default UploadReport;
