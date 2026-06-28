import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import Swal from 'sweetalert2';
import {
  ArrowLeft,
  User,
  Stethoscope,
  CheckCircle2,
  Beaker,
  Settings,
  Phone,
  Mail,
  Clock,
  Activity,
  UserCheck,
  Tag,
  Printer,
  FileText,
  ExternalLink
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import '../styles/LabPrint.css';
import { getTestDetails, collectSample, sendToMachine, getReportByItem } from '../services/labService';

function TestDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [report, setReport] = useState(location.state?.pdfUrl ? { pdfUrl: location.state.pdfUrl } : null);

  useEffect(() => {
    fetchDetails();
  }, [id]);

  useEffect(() => {
    if (test?.status === 'COMPLETED') {
      fetchReport();
    }
  }, [test?.status, id]);

  const fetchReport = async (retries = 3) => {
    try {
      const data = await getReportByItem(id);
      if (data) {
        setReport(data);
      } else if (retries > 0) {
        setTimeout(() => fetchReport(retries - 1), 1000);
      }
    } catch (err) {
      if (retries > 0) {
        setTimeout(() => fetchReport(retries - 1), 1500);
      } else {
        // Report record not found in DB
      }
    }
  };

  const fetchDetails = async () => {
    try {
      setLoading(true);
      const data = await getTestDetails(id);
      setTest(data);
    } catch (err) {
      console.error("Error:", err);
      setError("Failed to load details.");
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (actionFn) => {
    try {
      await actionFn(id);
      fetchDetails();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Error: ' + (err.response?.data?.message || err.message),
        confirmButtonColor: '#2aa7ff'
      });
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return null;
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'SENT_TO_LAB':
      case 'PENDING':
        return 'bg-blue-100 text-blue-700';
      case 'IN_PROGRESS':
        return 'bg-yellow-100 text-yellow-700';
      case 'SAMPLE_COLLECTED':
        return 'bg-purple-100 text-purple-700';
      case 'PROCESSING':
        return 'bg-orange-100 text-orange-700';
      case 'COMPLETED':
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-[#F8F9FB] font-['Poppins',sans-serif]">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#061E8A]"></div>
    </div>
  );

  const steps = [
    { id: 'SENT_TO_LAB', label: 'Requested', time: formatTime(test.orderedAt) },
    { id: 'IN_PROGRESS', label: 'Accepted', time: formatTime(test.startedAt) },
    { id: 'SAMPLE_COLLECTED', label: 'Sample', time: test.status === 'SAMPLE_COLLECTED' || test.status === 'PROCESSING' || test.status === 'COMPLETED' ? "Updated" : null },
    { id: 'PROCESSING', label: 'Analyzing', time: test.status === 'PROCESSING' || test.status === 'COMPLETED' ? "In Machine" : null },
    { id: 'COMPLETED', label: 'Finished', time: formatTime(test.completedAt) },
  ];

  const currentIdx = steps.findIndex(s => s.id === test?.status);

  return (
    <div className="flex flex-col h-screen bg-[#F8F9FB] font-['Poppins',sans-serif]">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-auto">
          <div className="p-6 max-w-5xl mx-auto">

            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mb-3">
              <button onClick={() => navigate('/lab/dashboard')} className="hover:text-[#061E8A] transition-colors">Dashboard</button>
              <span>›</span>
              <button onClick={() => navigate(-1)} className="hover:text-[#061E8A] transition-colors">Test Requests</button>
              <span>›</span>
              <span className="text-gray-600 font-semibold">#{test.requestId}</span>
            </div>

            {/* Page navigation header */}
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-gray-500 hover:text-[#061E8A] text-sm font-medium transition"
              >
                <ArrowLeft size={16} /> Back
              </button>
              <div className="flex items-center gap-3">
                <span className="text-xs bg-gray-100 text-gray-400 px-2 py-0.5 rounded font-bold uppercase tracking-wider">Order #{test.requestId}</span>
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded font-bold uppercase tracking-wider border border-gray-200">Priority: Normal</span>
                <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-tight ${getStatusStyle(test.status)}`}>
                  {test.status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-6">

              {/* Display workflow status timeline */}
              <div className="col-span-12 md:col-span-3">
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                    <Clock size={14} /> Timeline
                  </h4>
                  <div className="relative pl-2">
                    <div className="absolute left-[13px] top-2 bottom-2 w-[1.5px] bg-gray-100"></div>
                    <div
                      className="absolute left-[13px] top-2 w-[1.5px] bg-[#061E8A] transition-all duration-700"
                      style={{ height: `${(currentIdx / (steps.length - 1)) * 100}%` }}
                    ></div>

                    <div className="space-y-6 relative">
                      {steps.map((step, idx) => {
                        const done = idx <= currentIdx;
                        return (
                          <div key={idx} className="flex gap-4 items-start group">
                            <div className={`w-3 h-3 rounded-full mt-1 z-10 border-2 transition-all ${done ? 'bg-[#061E8A] border-[#061E8A] scale-125' : 'bg-white border-gray-200'
                              }`}></div>
                            <div>
                              <p className={`text-[11px] font-bold ${done ? 'text-gray-900' : 'text-gray-300'}`}>{step.label}</p>
                              {step.time && <p className="text-[11px] text-gray-400 font-medium mt-0.5">{step.time}</p>}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Main detailed data view */}
              <div className="col-span-12 md:col-span-9 space-y-6">

                {/* Cards for patient and doctor info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Patient information summary */}
                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex gap-4 items-center">
                    <div className="h-14 w-14 bg-gray-50 rounded-xl flex items-center justify-center text-gray-300">
                      <User size={28} />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-[11px] font-bold text-gray-400 uppercase leading-none mb-1">Patient Details</p>
                      <h4 className="text-base font-bold text-gray-900 truncate">{test.patientName}</h4>
                      <p className="text-[11px] text-[#061E8A] font-bold">{test.patientId}</p>
                      <div className="flex gap-3 mt-2 text-xs text-gray-500 font-medium border-t border-gray-50 pt-2">
                        <span className="flex items-center gap-1"><UserCheck size={10} /> {test.patientGender ?? 'N/A'}</span>
                        <span className="flex items-center gap-1"><Phone size={10} /> {test.patientPhone ?? 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Requesting doctor details */}
                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex gap-4 items-center">
                    <div className="h-14 w-14 bg-blue-50 rounded-xl flex items-center justify-center overflow-hidden">
                      {test.doctorProfilePic ? (
                        <img
                          src={test.doctorProfilePic.startsWith('http') ? test.doctorProfilePic : `${test.doctorProfilePic.startsWith('/') ? '' : '/'}${test.doctorProfilePic}`}
                          alt="D"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.parentElement.innerHTML = '<div class="text-[#061E8A] flex items-center justify-center w-full h-full"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-stethoscope"><path d="M4.8 2.3A.3.3 0 1 0 5 2a.3.3 0 1 0-.2.3Z"/><path d="M10 22v-2"/><path d="M16 18a4 4 0 0 0-8 0v2a4 4 0 0 0 8 0Z"/><path d="M12 2v2"/><path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/><path d="M4 11v3a8 8 0 0 0 16 0v-3"/><path d="M20 7h-4"/><path d="M8 7H4"/></svg></div>';
                          }}
                        />
                      ) : (
                        <Stethoscope size={24} className="text-[#061E8A]" />
                      )}
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-[11px] font-bold text-gray-400 uppercase leading-none mb-1">Doctor in charge</p>
                      <h4 className="text-base font-bold text-gray-900 truncate">{test.doctorName}</h4>
                      <div className="flex flex-col gap-0.5 mt-2 text-xs text-gray-500 font-medium border-t border-gray-50 pt-2">
                        <span className="flex items-center gap-1"><Mail size={10} /> {test.doctorEmail ?? 'N/A'}</span>
                        <span className="flex items-center gap-1"><Phone size={10} /> {test.doctorPhone ?? 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Basic test identification and status */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 relative overflow-hidden">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-orange-50 text-orange-400 rounded-xl">
                        <Activity size={24} />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">{test.testName}</h3>
                        <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">{test.testCode}</p>
                      </div>
                    </div>
                    <div className="text-right">
                       <p className="text-xs text-gray-400 font-bold uppercase">Barcode</p>
                       <div className="flex items-center justify-end gap-2">
                         <p className="text-sm font-bold text-[#061E8A] font-mono tracking-wider">{test.barcode || 'PENDING'}</p>
                         {test.barcode && (
                          <button
                            onClick={() => {
                              document.body.classList.add('lab-print-active');
                              window.print();
                              document.body.classList.remove('lab-print-active');
                            }}
                            className="p-1.5 bg-blue-50 text-[#061E8A] rounded-lg hover:bg-[#061E8A] hover:text-white transition-all shadow-sm active:scale-95"
                            title="Re-print Barcode Label"
                          >
                            <Printer size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Clinical instructions or notes */}
                  <div className="bg-[#FAFBFD] p-5 rounded-2xl mb-6 flex gap-4">
                    <div className="text-[#061E8A] mt-1"><Tag size={16} /></div>
                    <div>
                      <p className="text-[11px] font-bold text-gray-400 uppercase mb-1">Clinical Instruction</p>
                      <p className="text-sm text-gray-700 font-medium italic">
                        "{test.notes || "Follow standard laboratory safety and processing protocols."}"
                      </p>
                    </div>
                  </div>

                  {/* Specific clinical and sample details */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                    <div className="p-3 bg-gray-50 rounded-xl text-center">
                      <p className="text-[11px] font-bold text-gray-400 uppercase mb-1">Sample</p>
                      <p className="text-xs font-bold text-gray-800">{test.sampleType ?? 'N/A'}</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-xl text-center">
                      <p className="text-[11px] font-bold text-gray-400 uppercase mb-1">Format</p>
                      <p className="text-xs font-bold text-gray-800">{test.resultType ?? 'N/A'}</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-xl text-center">
                      <p className="text-[11px] font-bold text-gray-400 uppercase mb-1">Assigned</p>
                      <p className="text-xs font-bold text-gray-800">{test.assignedToName ?? 'N/A'}</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-xl text-center">
                      <p className="text-[11px] font-bold text-gray-400 uppercase mb-1">Admitted</p>
                      <p className="text-xs font-bold text-gray-800">{test.patientAge ?? 'N/A'}y / {test.patientGender ?? 'N/A'}</p>
                    </div>
                  </div>

                  {/* Test state transition actions */}
                  <div className="pt-4 border-t border-gray-50">
                    {test.status === 'IN_PROGRESS' && (
                      <button
                        onClick={() => handleAction(collectSample)}
                        className="w-full bg-[#061E8A] text-white py-3.5 rounded-xl font-bold text-sm tracking-wide shadow-lg shadow-blue-900/20 transition hover:bg-[#041357] active:scale-[0.98]"
                      >
                        Complete Sample Collection
                      </button>
                    )}
                    {test.status === 'SAMPLE_COLLECTED' && (
                      <button
                        onClick={() => handleAction(sendToMachine)}
                        className="w-full bg-[#212121] text-white py-3.5 rounded-xl font-bold text-sm tracking-wide shadow-lg shadow-gray-200 transition hover:bg-black active:scale-[0.98]"
                      >
                        Initiate Machine Analysis
                      </button>
                    )}
                    {test.status === 'PROCESSING' && (
                      <button
                        onClick={() => navigate(`/lab/upload/${test.itemId}`)}
                        className="w-full bg-[#061E8A] text-white py-3.5 rounded-xl font-bold text-sm tracking-wide shadow-lg shadow-blue-900/20 transition hover:bg-[#041357] active:scale-[0.98]"
                      >
                        Enter Final Results
                      </button>
                    )}
                    {(test.status === 'COMPLETED' || report) && (
                      <div className="space-y-4">
                        <div className="w-full py-4 bg-green-50 text-green-600 rounded-xl font-bold text-sm text-center border border-green-100 flex items-center justify-center gap-2">
                          <CheckCircle2 size={18} /> Verification Complete — Report Generated
                        </div>

                        {report && (
                          <div className="bg-white p-5 rounded-2xl border-2 border-dashed border-[#061E8A]/20 flex flex-col items-center gap-4">
                            <div className="flex items-center gap-3 w-full">
                              <div className="p-3 bg-blue-50 text-[#061E8A] rounded-xl">
                                <FileText size={24} />
                              </div>
                              <div className="flex-1">
                                <h4 className="text-sm font-bold text-gray-900">Laboratory PDF Report</h4>
                                <p className="text-xs text-gray-500">Ready for viewing and clinical distribution</p>
                              </div>
                            </div>

                            <div className="flex gap-3 w-full">
                              <button
                                onClick={() => window.open(`/api/lab/reports/file/${report.pdfUrl.replace('/lab-reports/', '')}`, '_blank')}
                                className="flex-1 flex items-center justify-center gap-2 bg-[#061E8A] text-white py-3 rounded-xl font-bold text-xs transition hover:bg-[#041357] shadow-md shadow-blue-900/20"
                              >
                                <ExternalLink size={14} /> View PDF Report
                              </button>
                              <button
                                onClick={() => window.open(`/api/lab/reports/file/${report.pdfUrl.replace('/lab-reports/', '')}`, '_blank')}
                                className="flex-1 flex items-center justify-center gap-2 bg-gray-100 text-gray-600 py-3 rounded-xl font-bold text-xs transition hover:bg-gray-200"
                              >
                                <Printer size={14} /> Print
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hidden print layout for barcodes */}
      {test && (
        <div className="hidden lab-barcode-printable">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 flex flex-col items-center">
            <div className="flex justify-between w-full text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
              <span>Patient: {test.patientName}</span>
              <span>ID: {test.patientId}</span>
            </div>

            <div className="bg-white px-6 py-4 rounded-xl border-2 border-dashed border-gray-200 w-full mb-4">
              <p className="text-xs font-bold text-gray-400 uppercase text-center mb-2">Unique Barcode ID</p>
              <p className="text-2xl font-black text-[#061E8A] font-mono tracking-[0.2em] text-center">{test.barcode}</p>
            </div>

            <p className="text-[11px] font-bold text-gray-600 uppercase italic">Test: {test.testName}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default TestDetails;
