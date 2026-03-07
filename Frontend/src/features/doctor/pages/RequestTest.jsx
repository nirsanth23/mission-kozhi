import React, { useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Edit3, Trash2 } from 'lucide-react';
import { patientData } from '../data/patients';

// ================= MOCK SERVER DATA =================
const MOCK_TESTS = [
  "T01 - X-Ray",
  "T03 - MRI Scan",
  "T05 - CT Scan",
  "T08 - Blood Sugar",
  "T12 - ECG",
  "T14 - Ultrasound",
  "T19 - Liver Function"
];

const RequestTest = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const patient = patientData.find((p) => p.id === id);

  // Form States
  const [testName, setTestName] = useState('');
  const [requestedBefore, setRequestedBefore] = useState('16 January 2025');
  const [specification, setSpecification] = useState('');
  const [isEmergency, setIsEmergency] = useState(true);

  // Dropdown States for Tests
  const [showDropdown, setShowDropdown] = useState(false);
  const [isTestSelected, setIsTestSelected] = useState(false);
  const dropdownRef = useRef(null);

  // List of added tests
  const [tests, setTests] = useState([
    { id: 'T01', name: 'X-Ray', reqBefore: '06.05.2025', spec: 'Feet', isEmergency: true },
    { id: 'T08', name: 'Blood Sugar', reqBefore: '06.05.2025', spec: 'General', isEmergency: false }
  ]);

  // Modal States
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Filter tests
  const filteredTests = MOCK_TESTS.filter(test => 
    test.toLowerCase().includes(testName.toLowerCase())
  );

  const handleAdd = () => {
    // 1. Validate Test Selection
    if (!isTestSelected) {
      if (testName.trim() === '') {
        setErrorMessage("Please search and select a valid test.");
      } else {
        setErrorMessage("This test doesn't exist in the system. Please select a valid option.");
      }
      setShowErrorModal(true);
      return;
    }

    // 2. Validate Specification
    if (!specification.trim()) {
      setErrorMessage("Please enter a Specification before adding.");
      setShowErrorModal(true);
      return;
    }

    // Split "T01 - X-Ray" into ID and Name for the table
    const [tId, ...tNameParts] = testName.split(' - ');
    const tName = tNameParts.join(' - ');

    const newTest = {
      id: tId,
      name: tName,
      reqBefore: requestedBefore,
      spec: specification,
      isEmergency: isEmergency
    };

    setTests([...tests, newTest]);
    
    // Clear form
    setTestName('');
    setIsTestSelected(false);
    setSpecification('');
  };

  const handleDelete = (indexToRemove) => {
    setTests(tests.filter((_, index) => index !== indexToRemove));
  };

  const handleRequest = () => {
    if (tests.length === 0) {
      setErrorMessage("Please add at least one test to the list before requesting.");
      setShowErrorModal(true);
    } else {
      setShowSuccessModal(true);
    }
  };

  if (!patient) return <div>Patient not found</div>;

  return (
    <>
      <div className="flex flex-col gap-6 h-full">
        {/* HEADER */}
        <h1 className="text-[24px] font-bold text-gray-900 tracking-tight flex items-center gap-2 shrink-0">
          <Link to="/patients" className="text-gray-600 hover:text-gray-900 transition-colors">Patients</Link> 
          <span className="text-gray-400 text-lg">&gt;</span> 
          <Link to={`/patients/${id}`} className="text-gray-600 hover:text-gray-900 transition-colors">{patient.id}-{patient.name}</Link>
          <span className="text-gray-400 text-lg">&gt;</span> 
          <span>Request Test</span>
        </h1>

        {/* INPUT FORM SECTION */}
        <div className="shrink-0 grid grid-cols-2 gap-x-12 gap-y-6 pt-2">
          {/* Left Column */}
          <div className="flex flex-col gap-4">
            
            {/* TEST SEARCH BAR WITH DROPDOWN */}
            <div className="flex items-center gap-4 relative" ref={dropdownRef}>
              <label className="w-32 text-gray-700 text-[14px] font-medium shrink-0">Test Name or ID</label>
              <div className="relative flex-1">
                <input 
                  type="text" 
                  value={testName} 
                  onChange={(e) => {
                    setTestName(e.target.value);
                    setIsTestSelected(false);
                    setShowDropdown(true);
                  }} 
                  onFocus={() => setShowDropdown(true)}
                  onBlur={() => setShowDropdown(false)}
                  className="w-full bg-[#E3EBF3] rounded-md px-4 py-2.5 text-[14px] outline-none shadow-[inset_0_0_0_0.2px_#1D242E]" 
                  placeholder="e.g. T01" 
                />
                {/* Dropdown Menu */}
                {showDropdown && testName && (
                  <ul className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-gray-100 max-h-48 overflow-y-auto z-50 py-2">
                    {filteredTests.length > 0 ? (
                      filteredTests.map((test, index) => (
                        <li 
                          key={index}
                          onMouseDown={(e) => {
                            e.preventDefault(); 
                            setTestName(test);
                            setIsTestSelected(true); 
                            setShowDropdown(false);
                          }}
                          className="px-4 py-2 text-[13px] text-gray-700 hover:bg-gray-50 hover:text-[#4DA3D4] cursor-pointer transition-colors"
                        >
                          {test}
                        </li>
                      ))
                    ) : (
                      <li className="px-4 py-2 text-[13px] text-gray-400 italic">No test found</li>
                    )}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label className="w-32 text-gray-700 text-[14px] font-medium shrink-0">Requested Before</label>
              <input type="text" value={requestedBefore} onChange={(e) => setRequestedBefore(e.target.value)} className="flex-1 bg-[#E3EBF3] rounded-md px-4 py-2.5 text-[14px] outline-none shadow-[inset_0_0_0_0.2px_#1D242E]" />
            </div>
          </div>

          {/* Right Column */}
          <div className="flex flex-col justify-between h-full">
            <div className="flex items-center gap-4">
              <label className="w-24 text-gray-700 text-[14px] font-medium shrink-0">Specification</label>
              <input type="text" value={specification} onChange={(e) => setSpecification(e.target.value)} className="flex-1 bg-[#E3EBF3] rounded-md px-4 py-2.5 text-[14px] outline-none shadow-[inset_0_0_0_0.2px_#1D242E]" placeholder="e.g. Feet" />
            </div>
            
            <div className="flex justify-between items-center mt-4">
              <label className="flex items-center gap-3 cursor-pointer pl-28">
                <div className="relative flex items-center justify-center">
                  <input type="checkbox" checked={isEmergency} onChange={(e) => setIsEmergency(e.target.checked)} className="peer appearance-none w-5 h-5 bg-[#E3EBF3] shadow-[inset_0_0_0_0.2px_#1D242E] rounded-full checked:bg-gray-900 checked:border-gray-900 cursor-pointer transition-all" />
                  <div className="absolute text-white pointer-events-none opacity-0 peer-checked:opacity-100">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  </div>
                </div>
                <span className="text-[14px] text-gray-700 font-medium">Emergency</span>
              </label>

              <button onClick={handleAdd} className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-12 py-2.5 rounded-lg font-bold text-[14px] transition-colors shadow-sm outline-none">
                Add
              </button>
            </div>
          </div>
        </div>

        {/* TABLE SECTION */}
        <div className="bg-white rounded-[2rem] p-4 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col flex-1 min-h-0 mt-4">
          <div className="overflow-y-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-white z-10">
                <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
                  <th className="py-4 px-6 rounded-l-xl whitespace-nowrap">Test ID</th>
                  <th className="py-4 px-6 whitespace-nowrap">Test Name</th>
                  <th className="py-4 px-6 whitespace-nowrap">Requested Before</th>
                  <th className="py-4 px-6 whitespace-nowrap">Specifications of Test</th>
                  <th className="py-4 px-6 whitespace-nowrap text-center">Emergency</th>
                  <th className="py-4 px-6 text-center rounded-r-xl whitespace-nowrap">Activity</th>
                </tr>
              </thead>
              <tbody>
                {tests.map((test, index) => (
                  <tr key={index} className="text-[13px] text-gray-600 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                    <td className="py-4 px-6 font-medium text-gray-800">{test.id}</td>
                    <td className="py-4 px-6">{test.name}</td>
                    <td className="py-4 px-6">{test.reqBefore}</td>
                    <td className="py-4 px-6">{test.spec}</td>
                    <td className="py-4 px-6 text-center">
                      {test.isEmergency ? <span className="text-[#D84B4B] font-bold">Yes</span> : <span className="text-gray-400">No</span>}
                    </td>
                    <td className="py-4 px-6 flex justify-center gap-3">
                      <button className="text-[#4DA3D4] hover:text-blue-600 transition-colors"><Edit3 size={16} strokeWidth={2.5}/></button>
                      <button onClick={() => handleDelete(index)} className="text-[#D84B4B] hover:text-red-700 transition-colors"><Trash2 size={16} strokeWidth={2.5}/></button>
                    </td>
                  </tr>
                ))}
                {tests.length === 0 && (
                  <tr><td colSpan="6" className="text-center py-8 text-gray-400 italic">No tests requested yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          
          <div className="flex justify-end pt-4 mt-2 border-t border-gray-50 shrink-0">
            <button onClick={handleRequest} className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-12 py-2.5 rounded-lg font-bold text-[14px] transition-colors shadow-sm outline-none">
              Request
            </button>
          </div>
        </div>
      </div>

      {/* MODALS */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center w-[450px] py-12 px-8 transform transition-all animate-in fade-in zoom-in duration-200">
            <h2 className="text-[#00C853] text-[32px] font-extrabold tracking-tight mb-2">Success!</h2>
            <p className="text-gray-500 text-[15px] mb-8 text-center leading-tight">Test request sent to<br/>the lab successfully</p>
            <button onClick={() => { setShowSuccessModal(false); setTests([]); navigate(`/patients/${id}`); }} className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none">
              Done
            </button>
          </div>
        </div>
      )}

      {showErrorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center w-[450px] py-12 px-8 transform transition-all animate-in fade-in zoom-in duration-200">
            <h2 className="text-[#D84B4B] text-[32px] font-extrabold tracking-tight mb-2">Failed!</h2>
            <p className="text-gray-500 text-[15px] mb-8 text-center px-4">{errorMessage}</p>
            <button onClick={() => setShowErrorModal(false)} className="bg-[#D84B4B] hover:bg-[#b83b3b] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none">
              Try Again
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default RequestTest;