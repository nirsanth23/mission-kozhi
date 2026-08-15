import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Beaker, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  User, 
  Calendar, 
  Activity, 
  FileText, 
  Lock,
  ChevronRight,
  ClipboardList
} from 'lucide-react';
import Swal from 'sweetalert2';
import { getTestDetails, collectSample, getMyActiveTests, getLabProfile } from '../services/labService';

// Container Images
import edtaImg from '../../../assets/EDTA.jpg';
import sstImg from '../../../assets/SST.jpg';
import fluorideImg from '../../../assets/Fluoride.jpg';
import plainImg from '../../../assets/Plain.jpg';
import otherImg from '../../../assets/Other.jpg';

function SampleCollectionDetail() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  
  const [test, setTest] = useState(null);
  const [techProfile, setTechProfile] = useState(null);
  const [upcomingTests, setUpcomingTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [specimenType, setSpecimenType] = useState('BLOOD');
  const [collectionSite, setCollectionSite] = useState('Left Antecubital Fossa');
  const [collectionDate, setCollectionDate] = useState(new Date().toISOString().split('T')[0]);
  const [collectionTime, setCollectionTime] = useState(new Date().toTimeString().slice(0, 5));
  const [fastingStatus, setFastingStatus] = useState('Fasting (8+ hrs)');
  const [notes, setNotes] = useState('');
  const [selectedContainer, setSelectedContainer] = useState('EDTA');

  // Checklist state
  const [checklist, setChecklist] = useState({
    verifyIdentity: false,
    confirmOrder: false,
    explainProcedure: false,
    ensureCollection: false,
    labelCorrectly: false
  });

  const containers = [
    { id: 'EDTA', name: 'EDTA', desc: 'Purple Top', color: '#8B5CF6', capClass: 'bg-purple-600', image: edtaImg },
    { id: 'SST', name: 'SST', desc: 'Gold Top', color: '#F59E0B', capClass: 'bg-amber-500', image: sstImg },
    { id: 'Fluoride', name: 'Fluoride', desc: 'Grey Top', color: '#9CA3AF', capClass: 'bg-gray-400', image: fluorideImg },
    { id: 'Plain', name: 'Plain', desc: 'Red Top', color: '#EF4444', capClass: 'bg-red-500', image: plainImg },
    { id: 'Other', name: 'Other', desc: 'Specify', color: '#10B981', capClass: 'bg-emerald-500', image: otherImg }
  ];

  const fetchPageData = async () => {
    try {
      setLoading(true);
      const [testData, profileData, activeData] = await Promise.all([
        getTestDetails(itemId),
        getLabProfile().catch(() => null),
        getMyActiveTests().catch(() => [])
      ]);

      if (testData.status === 'SAMPLE_COLLECTED' || testData.status === 'PROCESSING' || testData.status === 'COMPLETED') {
        navigate(`/lab/requests/${itemId}`, { replace: true });
        return;
      }

      setTest(testData);
      setTechProfile(profileData);
      
      // Filter out completed ones and current test to show in upcoming queue
      const upcoming = activeData.filter(t => !t.sampleCollected && String(t.itemId) !== String(itemId));
      setUpcomingTests(upcoming);

      // Pre-populate fields based on test details
      if (testData.sampleType) {
        setSpecimenType(testData.sampleType);
        
        // Auto-select corresponding container
        const st = testData.sampleType.toUpperCase();
        if (st === 'BLOOD') setSelectedContainer('EDTA');
        else if (st === 'SERUM') setSelectedContainer('SST');
        else if (st === 'URINE' || st === 'STOOL' || st === 'CULTURE' || st === 'SWAB') setSelectedContainer('Other');
        else setSelectedContainer('Plain');

        // Suggest collection site
        if (st === 'BLOOD' || st === 'SERUM') setCollectionSite('Left Antecubital Fossa');
        else if (st === 'URINE') setCollectionSite('Urine Sample Cup');
        else if (st === 'STOOL') setCollectionSite('Stool Sample Cup');
        else if (st === 'SWAB') setCollectionSite('Nasal/Throat Swab');
        else setCollectionSite('Other');
      }
    } catch (err) {
      console.error('Error fetching collection page data:', err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to load sample details. Redirecting...',
        confirmButtonColor: '#061E8A'
      });
      navigate('/lab/sample-collection');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPageData();
    // Reset checklist on item change
    setChecklist({
      verifyIdentity: false,
      confirmOrder: false,
      explainProcedure: false,
      ensureCollection: false,
      labelCorrectly: false
    });
  }, [itemId]);

  const handlePrintBarcode = () => {
    if (!test) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    const barcodeVal = test.barcode || `ORD-${test.itemId || itemId}`;
    
    printWindow.document.write(`
      <html>
        <head>
          <title>Print Barcode - ${barcodeVal}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;700;900&display=swap');
            body { 
              margin: 0; 
              padding: 20px; 
              display: flex; 
              justify-content: center; 
              align-items: center; 
              height: 100vh;
              font-family: 'Poppins', sans-serif;
            }
            .barcode-card {
              width: 500px;
              padding: 40px;
              border-radius: 40px;
              background: white;
              border: 1px solid #f3f4f6;
              box-shadow: 0 10px 30px rgba(0,0,0,0.05);
              text-align: center;
            }
            .header {
              display: flex;
              justify-content: space-between;
              margin-bottom: 30px;
            }
            .label {
              font-size: 10px;
              font-weight: 900;
              color: #d1d5db;
              text-transform: uppercase;
              letter-spacing: 2px;
            }
            .barcode-box {
              padding: 30px;
              border: 2px dashed #e5e7eb;
              border-radius: 24px;
              margin-bottom: 20px;
            }
            .barcode-id {
              font-size: 28px;
              font-weight: 900;
              color: #061E8A;
              letter-spacing: 5px;
              margin: 10px 0;
              font-family: monospace;
            }
            .test-name {
              font-size: 10px;
              font-weight: 900;
              color: #9ca3af;
              text-transform: uppercase;
              letter-spacing: 2px;
              font-style: italic;
            }
          </style>
        </head>
        <body>
          <div class="barcode-card">
            <div class="header">
              <span class="label">Patient: ${test.patientName || 'N/A'}</span>
              <span class="label">ID: ${test.patientId || 'N/A'}</span>
            </div>
            <div class="barcode-box">
              <div class="label" style="color: #9ca3af;">Unique Barcode ID</div>
              <div class="barcode-id">${barcodeVal}</div>
            </div>
            <div class="test-name">Test: ${test.testName || 'N/A'}</div>
          </div>
          <script>
            window.onload = function() {
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleCheck = (key) => {
    setChecklist(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const isChecklistComplete = Object.values(checklist).every(v => v === true);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!isChecklistComplete) return;

    setSubmitting(true);
    try {
      await collectSample(itemId);
      await Swal.fire({
        icon: 'success',
        title: 'Collection Completed',
        text: 'Sample details recorded and marked as collected!',
        confirmButtonColor: '#061E8A',
        timer: 2000,
        showConfirmButton: false
      });
      navigate(`/lab/requests/${itemId}`);
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.response?.data?.message || 'Failed to complete sample collection.',
        confirmButtonColor: '#061E8A'
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F8F9FB] font-['Poppins',sans-serif]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#061E8A]"></div>
      </div>
    );
  }

  return (
        <div className="flex-1 overflow-auto">
          <div className="px-8 py-6 max-w-6xl mx-auto">
            
            {/* Breadcrumb and Back */}
            <div className="mb-6">
              <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mb-3">
                <Link to="/lab/dashboard" className="hover:text-[#061E8A] transition-colors">Dashboard</Link>
                <span>›</span>
                <Link to="/lab/sample-collection" className="hover:text-[#061E8A] transition-colors">Sample Collection</Link>
                <span>›</span>
                <span className="text-gray-600 font-semibold">Collection Detail</span>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight flex items-center gap-2">
                    <Beaker className="text-[#061E8A]" size={26} />
                    Sample Collection Detail
                  </h1>
                  <p className="text-sm text-gray-400 font-medium mt-0.5">
                    Review and complete sample collection for this test
                  </p>
                </div>
                {test && (
                  <div className="flex items-center gap-2 shrink-0">
                      {test.priority === 'high' ? (
                        <span className="text-[10px] font-black bg-red-50 text-red-600 px-2.5 py-1 rounded-full border border-red-100 uppercase tracking-widest flex items-center gap-1.5 shadow-[0_0_10px_rgba(220,38,38,0.3)]">
                          <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></span> Emergency
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 uppercase tracking-wider border border-gray-200">
                          Priority: {test.priority || 'Normal'}
                        </span>
                      )}
                    <span className="text-xs font-bold bg-amber-50 text-amber-600 px-2.5 py-1 rounded-full border border-amber-100 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                      {test.status?.replace(/_/g, ' ') || 'Pending'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Main Layout Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Column: Sample Collection Details Form (8 cols) */}
              <div className="lg:col-span-8 bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-6">
                <div className="flex items-center gap-2 border-b border-gray-50 pb-4">
                  <Beaker size={20} className="text-[#061E8A]" />
                  <h3 className="text-base font-bold text-gray-800 uppercase tracking-wide">Sample Collection Details</h3>
                </div>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  
                  {/* Patient ID */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                      Patient ID <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={test?.patientId || ''}
                        disabled
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-600 focus:outline-none cursor-not-allowed h-11"
                      />
                      <User className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300" size={16} />
                    </div>
                  </div>

                  {/* Order ID */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                      Order ID <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={test?.barcode || `ORD-${test?.itemId || itemId}`}
                        disabled
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-600 focus:outline-none cursor-not-allowed h-11"
                      />
                      <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300" size={16} />
                    </div>
                  </div>

                  {/* Patient Name & Details */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Patient Name</label>
                    <input
                      type="text"
                      value={test ? `${test.patientName} (${test.patientAge ?? 'N/A'}y / ${test.patientGender ?? 'N/A'})` : ''}
                      disabled
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-600 focus:outline-none cursor-not-allowed h-11"
                    />
                  </div>

                  {/* Test Type */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Test Type</label>
                    <input
                      type="text"
                      value={test?.testName || ''}
                      disabled
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-600 focus:outline-none cursor-not-allowed h-11"
                    />
                  </div>

                  {/* Specimen Type */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                      Specimen Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={specimenType}
                      onChange={(e) => setSpecimenType(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#061E8A] focus:border-transparent transition h-11"
                    >
                      <option value="BLOOD">Whole Blood</option>
                      <option value="SERUM">Serum</option>
                      <option value="URINE">Urine</option>
                      <option value="STOOL">Stool</option>
                      <option value="SWAB">Swab</option>
                      <option value="TISSUE">Tissue</option>
                      <option value="CELLS">Cells</option>
                      <option value="CULTURE">Culture</option>
                    </select>
                  </div>

                  {/* Collection Site */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                      Collection Site <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={collectionSite}
                      onChange={(e) => setCollectionSite(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#061E8A] focus:border-transparent transition h-11"
                    >
                      <option value="Left Antecubital Fossa">Left Antecubital Fossa</option>
                      <option value="Right Antecubital Fossa">Right Antecubital Fossa</option>
                      <option value="Left Hand Vein">Left Hand Vein</option>
                      <option value="Right Hand Vein">Right Hand Vein</option>
                      <option value="Fingerprick">Fingerprick</option>
                      <option value="Nasal Swab">Nasal Swab</option>
                      <option value="Throat Swab">Throat Swab</option>
                      <option value="Urine Sample Cup">Urine Sample Cup</option>
                      <option value="Stool Sample Cup">Stool Sample Cup</option>
                      <option value="Other">Other Site</option>
                    </select>
                  </div>

                  {/* Collection Date */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                      Collection Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={collectionDate}
                      onChange={(e) => setCollectionDate(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#061E8A] focus:border-transparent transition cursor-pointer h-11"
                    />
                  </div>

                  {/* Collection Time */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                      Collection Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="time"
                      value={collectionTime}
                      onChange={(e) => setCollectionTime(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#061E8A] focus:border-transparent transition cursor-pointer h-11"
                    />
                  </div>

                  {/* Collector ID */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                      Collector ID <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={techProfile ? `${techProfile.labTechId || '1007'} (${techProfile.fullName})` : '1007 (Aditi Sharma)'}
                      disabled
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-600 focus:outline-none cursor-not-allowed h-11"
                    />
                  </div>

                  {/* Fasting Status */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Fasting Status</label>
                    <select
                      value={fastingStatus}
                      onChange={(e) => setFastingStatus(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#061E8A] focus:border-transparent transition h-11"
                    >
                      <option value="Fasting (8+ hrs)">Fasting (8+ hrs)</option>
                      <option value="Fasting (4+ hrs)">Fasting (4+ hrs)</option>
                      <option value="Non-Fasting">Non-Fasting</option>
                      <option value="Not Required">Not Required</option>
                    </select>
                  </div>

                  {/* Notes */}
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Notes</label>
                    <textarea
                      placeholder="Add any additional notes (optional)..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      className="w-full bg-white border border-gray-200 rounded-2xl px-4 py-2.5 text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#061E8A] focus:border-transparent transition resize-none"
                    />
                  </div>

                  {/* Barcode & Container Sections (Full Span) */}
                  <div className="md:col-span-2 flex flex-col md:flex-row gap-6 pt-6 border-t border-gray-50 items-end">
                    
                    {/* Left Column: Scan Barcode / Print Label Card */}
                    <div 
                      onClick={handlePrintBarcode}
                      className="w-full md:w-[130px] h-[110px] bg-[#F5F8FC] border border-[#E2E8F0] rounded-2xl p-2 flex flex-col items-center justify-between shrink-0 cursor-pointer hover:border-[#061E8A]/50 hover:bg-[#F0F4FA] transition-all"
                      title="Click to print barcode label"
                    >
                      <div className="text-left w-full px-0.5">
                        <span className="text-[8px] font-bold text-[#8FA3C7] uppercase tracking-wider leading-tight block">
                          SCAN BARCODE / PRINT<br />LABEL
                        </span>
                      </div>
                      <div className="bg-white p-0.5 border border-[#E2E8F0] rounded-xl flex items-center justify-center shadow-sm">
                        {/* Simulated Barcode on White */}
                        <div className="bg-white py-1 px-1.5 flex flex-col items-center justify-center w-[76px] h-[44px] rounded-lg relative border border-gray-100/50">
                          <div className="flex items-end h-4.5 w-12 gap-[1px] mb-1">
                            {[1, 2, 1, 3, 1, 1, 2, 1, 4, 1, 2].map((w, idx) => (
                              <div key={idx} className="bg-black h-full" style={{ width: `${w * 0.7}px` }} />
                            ))}
                          </div>
                          <span className="text-[6px] font-bold text-black font-mono tracking-wide leading-none whitespace-nowrap">
                            {test?.barcodeNumber || "166 660 13989"}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-[#334155] tracking-tight leading-none truncate w-full text-center pb-0.5">
                        {test?.barcode || `ORD-${test?.itemId || itemId}`}
                      </span>
                    </div>

                    {/* Right Column: Specimen Container Selection */}
                    <div className="flex-grow flex flex-col justify-end">
                      <label className="block text-[10px] font-bold text-[#8FA3C7] uppercase tracking-widest mb-2 px-1">
                        Specimen Container
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {containers.map(c => {
                          const isSelected = selectedContainer === c.id;
                          return (
                            <div
                              key={c.id}
                              type="button"
                              onClick={() => setSelectedContainer(c.id)}
                              className={`relative w-[78px] h-[110px] p-2 rounded-2xl border cursor-pointer transition-all flex flex-col items-center justify-center text-center bg-white
                                ${isSelected 
                                  ? 'border-2 border-[#061E8A] shadow-md shadow-blue-50/50' 
                                  : 'border-gray-200 hover:border-gray-300'}`}
                            >
                              {isSelected && (
                                <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#061E8A] rounded-full flex items-center justify-center text-white text-[10px] font-extrabold border-2 border-white shadow-md z-10 shrink-0">
                                  ✓
                                </div>
                              )}
                              {/* 36x36 image container */}
                              <div className="w-[36px] h-[36px] rounded-lg overflow-hidden mb-2 flex items-center justify-center bg-gray-50 border border-gray-100 shrink-0">
                                <img src={c.image} alt={c.name} className="w-full h-full object-cover" />
                              </div>
                              <span className="text-[10px] font-black text-gray-800 leading-tight uppercase mb-0.5">{c.name}</span>
                              <span className="text-[8px] font-bold text-gray-400 leading-none">
                                {c.id === 'Other' ? '(Specify)' : `(${c.desc})`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                  </div>

                </form>
              </div>

              {/* Right Column: Checklist & Upcoming List (4 cols) */}
              <div className="lg:col-span-4 space-y-6">
                
                {/* Collection Checklist Card */}
                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-5">
                  <div className="flex items-center gap-2 border-b border-gray-50 pb-3">
                    <ClipboardList size={18} className="text-[#061E8A]" />
                    <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide">Collection Checklist</h3>
                  </div>

                  <div className="space-y-4">
                    {/* Item 1 */}
                    <div 
                      onClick={() => handleCheck('verifyIdentity')}
                      className="flex items-start gap-3 cursor-pointer group select-none"
                    >
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all mt-0.5
                        ${checklist.verifyIdentity 
                          ? 'bg-[#00743E] border-[#00743E] text-white shadow-md shadow-green-100/50' 
                          : 'border-gray-200 group-hover:border-gray-300'}`}
                      >
                        {checklist.verifyIdentity && <span className="text-xs font-bold">✓</span>}
                      </div>
                      <span className={`text-xs font-bold transition-colors mt-0.5
                        ${checklist.verifyIdentity ? 'text-gray-900' : 'text-gray-400'}`}
                      >
                        Verify patient identity (ID & Name)
                      </span>
                    </div>

                    {/* Item 2 */}
                    <div 
                      onClick={() => handleCheck('confirmOrder')}
                      className="flex items-start gap-3 cursor-pointer group select-none"
                    >
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all mt-0.5
                        ${checklist.confirmOrder 
                          ? 'bg-[#00743E] border-[#00743E] text-white shadow-md shadow-green-100/50' 
                          : 'border-gray-200 group-hover:border-gray-300'}`}
                      >
                        {checklist.confirmOrder && <span className="text-xs font-bold">✓</span>}
                      </div>
                      <span className={`text-xs font-bold transition-colors mt-0.5
                        ${checklist.confirmOrder ? 'text-gray-900' : 'text-gray-400'}`}
                      >
                        Confirm test order and requirements
                      </span>
                    </div>

                    {/* Item 3 */}
                    <div 
                      onClick={() => handleCheck('explainProcedure')}
                      className="flex items-start gap-3 cursor-pointer group select-none"
                    >
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all mt-0.5
                        ${checklist.explainProcedure 
                          ? 'bg-[#00743E] border-[#00743E] text-white shadow-md shadow-green-100/50' 
                          : 'border-gray-200 group-hover:border-gray-300'}`}
                      >
                        {checklist.explainProcedure && <span className="text-xs font-bold">✓</span>}
                      </div>
                      <span className={`text-xs font-bold transition-colors mt-0.5
                        ${checklist.explainProcedure ? 'text-gray-900' : 'text-gray-400'}`}
                      >
                        Explain procedure to patient
                      </span>
                    </div>

                    {/* Item 4 */}
                    <div 
                      onClick={() => handleCheck('ensureCollection')}
                      className="flex items-start gap-3 cursor-pointer group select-none"
                    >
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all mt-0.5
                        ${checklist.ensureCollection 
                          ? 'bg-[#00743E] border-[#00743E] text-white shadow-md shadow-green-100/50' 
                          : 'border-gray-200 group-hover:border-gray-300'}`}
                      >
                        {checklist.ensureCollection && <span className="text-xs font-bold">✓</span>}
                      </div>
                      <span className={`text-xs font-bold transition-colors mt-0.5
                        ${checklist.ensureCollection ? 'text-gray-900' : 'text-gray-400'}`}
                      >
                        Ensure proper sample collection
                      </span>
                    </div>

                    {/* Item 5 */}
                    <div 
                      onClick={() => handleCheck('labelCorrectly')}
                      className="flex items-start gap-3 cursor-pointer group select-none"
                    >
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all mt-0.5
                        ${checklist.labelCorrectly 
                          ? 'bg-[#00743E] border-[#00743E] text-white shadow-md shadow-green-100/50' 
                          : 'border-gray-200 group-hover:border-gray-300'}`}
                      >
                        {checklist.labelCorrectly && <span className="text-xs font-bold">✓</span>}
                      </div>
                      <span className={`text-xs font-bold transition-colors mt-0.5
                        ${checklist.labelCorrectly ? 'text-gray-900' : 'text-gray-400'}`}
                      >
                        Label specimen correctly
                      </span>
                    </div>
                  </div>

                  {/* Submission Action */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={!isChecklistComplete || submitting}
                      className={`w-full py-3.5 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all shadow-md
                        ${isChecklistComplete && !submitting
                          ? 'bg-[#061E8A] text-white hover:bg-[#041357] shadow-blue-100 active:scale-98'
                          : 'bg-gray-100 text-gray-400 border border-gray-200/50 cursor-not-allowed shadow-none'}`}
                    >
                      {submitting ? 'Recording...' : 'Complete collection details'}
                    </button>
                  </div>
                </div>

                {/* Upcoming Collections Card */}
                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-50 pb-3">
                    <div className="flex items-center gap-2">
                      <Clock size={18} className="text-orange-400" />
                      <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide">Upcoming Collections</h3>
                    </div>
                    <button 
                      onClick={() => navigate('/lab/sample-collection')}
                      className="text-[10px] font-bold text-[#061E8A] uppercase tracking-widest hover:underline"
                    >
                      View All
                    </button>
                  </div>

                  <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                    {upcomingTests.length > 0 ? (
                      upcomingTests.map((item) => (
                        <div
                          key={item.itemId}
                          onClick={() => navigate(`/lab/sample-collection/${item.itemId}`)}
                          className="p-3 bg-gray-50 hover:bg-gray-100/70 border border-gray-100 rounded-2xl cursor-pointer transition-all flex items-center gap-3 group"
                        >
                          <div className="w-2 h-2 rounded-full bg-orange-400 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-bold text-gray-900 truncate group-hover:text-[#061E8A] transition-colors">
                              {item.patientName}
                            </h4>
                            <p className="text-[10px] text-gray-400 font-bold uppercase mt-0.5">
                              #{item.itemId} • {item.testName}
                            </p>
                          </div>
                          <ChevronRight size={14} className="text-gray-300 group-hover:text-[#061E8A] transition-colors" />
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-6 text-gray-400">
                        <AlertCircle className="mx-auto mb-2 opacity-20" size={24} />
                        <p className="text-[10px] font-bold uppercase tracking-wider">No other pending collections</p>
                      </div>
                    )}
                  </div>
                </div>

              </div>

            </div>

          </div>
        </div>
  );
}

export default SampleCollectionDetail;
