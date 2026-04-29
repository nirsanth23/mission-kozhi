import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { Edit3, Trash2, Calendar } from 'lucide-react';
import { getDoctorPatient } from '../api/patientsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { createDoctorLabRequest, getDoctorLabTests } from '../api/requestTestsApi';

const buildFlowRequestId = () => {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return `lab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const RequestTest = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [patient, setPatient] = useState(null);
  const [loadingPatient, setLoadingPatient] = useState(true);
  const [doctor, setDoctor] = useState(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [availableTests, setAvailableTests] = useState([]);
  const [loadingTests, setLoadingTests] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFlowSubmitted, setIsFlowSubmitted] = useState(false);
  const [flowRequestId] = useState(() => buildFlowRequestId());

  // Form States
  const [testName, setTestName] = useState('');
  const [requestedBefore, setRequestedBefore] = useState(
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
  );
  const [specification, setSpecification] = useState('');
  const [isEmergency, setIsEmergency] = useState(true);
  const [selectedTest, setSelectedTest] = useState(null);

  // Dropdown States for Tests
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // Date Picker State
  const [showDatePicker, setShowDatePicker] = useState(false);
  const datePickerRef = useRef(null);
  const dateInputRef = useRef(null);

  // List of added tests
  const [tests, setTests] = useState([]);

  // Modal States
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const visitId = location.state?.visitId || null;

  const breadcrumbLabel = location.state?.fromLabel || 'Patients';
  const breadcrumbPath = location.state?.fromPath || '/doctor/patients';
  const breadcrumbState = {
    fromLabel: breadcrumbLabel,
    fromPath: breadcrumbPath,
    consultationActivity: location.state?.consultationActivity || {}
  };

  useEffect(() => {
    const loadPatient = async () => {
      try {
        setLoadingPatient(true);
        const data = await getDoctorPatient(id);
        setPatient(data);
      } catch (loadError) {
        setPatient(null);
      } finally {
        setLoadingPatient(false);
      }
    };

    loadPatient();
  }, [id]);

  useEffect(() => {
    const loadDoctor = async () => {
      try {
        setLoadingDoctor(true);
        const data = await getDoctorProfile();
        setDoctor(data);
      } catch (loadError) {
        setDoctor(null);
      } finally {
        setLoadingDoctor(false);
      }
    };

    loadDoctor();
  }, []);

  useEffect(() => {
    const loadTests = async () => {
      try {
        setLoadingTests(true);
        const data = await getDoctorLabTests();
        setAvailableTests(Array.isArray(data) ? data : []);
      } catch (loadError) {
        setAvailableTests([]);
      } finally {
        setLoadingTests(false);
      }
    };

    loadTests();
  }, []);

  // Filter tests
  const filteredTests = availableTests.filter((test) => {
    const query = testName.toLowerCase().trim();
    if (!query) {
      return true;
    }

    return test.code.toLowerCase().includes(query) || test.name.toLowerCase().includes(query);
  }).map((test) => ({
    ...test,
    label: `${test.code} - ${test.name}`
  }));

  const handleAdd = () => {
    // 1. Validate Test Selection
    if (!selectedTest) {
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

    const newTest = {
      id: selectedTest.code,
      code: selectedTest.code,
      name: selectedTest.name,
      reqBefore: requestedBefore,
      spec: specification,
      isEmergency
    };

    setTests((current) => [...current, newTest]);
    
    // Clear form
    setTestName('');
    setSelectedTest(null);
    setSpecification('');
  };

  const handleDelete = (indexToRemove) => {
    setTests(tests.filter((_, index) => index !== indexToRemove));
  };

  // Date Picker Helpers
  const parseDate = (dateString) => {
    // Try to parse the date from GB format: "DD Month YYYY"
    if (!dateString) return new Date();
    
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                   'July', 'August', 'September', 'October', 'November', 'December'];
    
    const parts = dateString.trim().split(' ');
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = months.indexOf(parts[1]);
      const year = parseInt(parts[2], 10);
      
      if (!isNaN(day) && month !== -1 && !isNaN(year)) {
        return new Date(year, month, day);
      }
    }
    
    // Fallback to Date.parse
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? new Date() : date;
  };

  const formatDateGB = (date) => {
    if (!date) return '';
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
  };

  const handleDateSelect = (day, month, year) => {
    const selectedDate = new Date(year, month, day);
    setRequestedBefore(formatDateGB(selectedDate));
    setShowDatePicker(false);
  };

  const handleDateInputChange = (e) => {
    setRequestedBefore(e.target.value);
  };

  // Close date picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target) && 
          dateInputRef.current && !dateInputRef.current.contains(event.target)) {
        setShowDatePicker(false);
      }
    };

    if (showDatePicker) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showDatePicker]);

  // Calendar Component
  const CalendarPicker = () => {
    const currentDate = parseDate(requestedBefore);
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December'];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    const days = [];
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    
    const handlePrevMonth = () => {
      const prevDate = new Date(year, month - 1, 1);
      setRequestedBefore(formatDateGB(prevDate));
    };
    
    const handleNextMonth = () => {
      const nextDate = new Date(year, month + 1, 1);
      setRequestedBefore(formatDateGB(nextDate));
    };
    
    return (
      <div ref={datePickerRef} className="absolute top-full left-0 mt-2 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 p-4 w-80">
        <div className="flex items-center justify-between mb-4">
          <button 
            onClick={handlePrevMonth}
            className="hover:bg-gray-100 px-2 py-1 rounded text-gray-600 transition-colors"
          >
            ←
          </button>
          <h3 className="text-[14px] font-bold text-gray-800 w-32 text-center">
            {monthNames[month]} {year}
          </h3>
          <button 
            onClick={handleNextMonth}
            className="hover:bg-gray-100 px-2 py-1 rounded text-gray-600 transition-colors"
          >
            →
          </button>
        </div>
        
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map((day) => (
            <div key={day} className="text-center text-[12px] font-bold text-gray-500 py-2">
              {day}
            </div>
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-1">
          {days.map((day, index) => (
            <button
              key={index}
              onClick={() => day && handleDateSelect(day, month, year)}
              disabled={!day}
              className={`
                py-2 text-[13px] rounded transition-colors font-medium
                ${!day ? 'text-transparent cursor-not-allowed' : ''}
                ${day === currentDate.getDate() && month === currentDate.getMonth() && year === currentDate.getFullYear()
                  ? 'bg-[#53B4E4] text-white' 
                  : day ? 'hover:bg-[#E3EBF3] text-gray-700 cursor-pointer' : ''
                }
              `}
            >
              {day}
            </button>
          ))}
        </div>
      </div>
    );
  };

  const handleRequest = async () => {
    if (isSubmitting) {
      return;
    }

    if (isFlowSubmitted) {
      setErrorMessage('This lab request was already submitted. Start a new request flow to send another one.');
      setShowErrorModal(true);
      return;
    }

    if (!doctor) {
      setErrorMessage('Unable to load doctor profile. Please refresh and try again.');
      setShowErrorModal(true);
      return;
    }

    if (tests.length === 0) {
      setErrorMessage("Please add at least one test to the list before requesting.");
      setShowErrorModal(true);
      return;
    }

    try {
      setIsSubmitting(true);
      await createDoctorLabRequest({
        clientRequestId: flowRequestId,
        doctorCode: doctor.doctorCode,
        doctorName: doctor.fullName,
        patientCode: patient.patientCode,
        patientName: patient.name,
        visitId,
        items: tests.map((test) => ({
          testCode: test.code,
          testName: test.name,
          requestedBefore: test.reqBefore,
          specification: test.spec,
          emergency: test.isEmergency
        }))
      });

      setIsFlowSubmitted(true);
      setShowSuccessModal(true);
    } catch (sendError) {
      const apiMessage = sendError?.response?.data?.message;
      setErrorMessage(apiMessage || 'Failed to send test request to lab. Please try again.');
      setShowErrorModal(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingPatient || loadingDoctor) {
    return <div className="text-gray-500">Loading patient...</div>;
  }

  if (!patient) return <div>Patient not found</div>;

  return (
    <>
      <div className="flex flex-col gap-6 h-full">
        {/* HEADER */}
        <h1 className="text-[24px] font-bold text-gray-900 tracking-tight flex items-center gap-2 shrink-0">
          <Link to={breadcrumbPath} className="text-gray-600 hover:text-gray-900 transition-colors">{breadcrumbLabel}</Link> 
          <span className="text-gray-400 text-lg">&gt;</span> 
          <Link to={`/doctor/patients/${id}`} state={breadcrumbState} className="text-gray-600 hover:text-gray-900 transition-colors">{patient.patientCode}-{patient.name}</Link>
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
                    setSelectedTest(null);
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
                            setTestName(test.label);
                            setSelectedTest(test);
                            setShowDropdown(false);
                          }}
                          className="px-4 py-2 text-[13px] text-gray-700 hover:bg-gray-50 hover:text-[#4DA3D4] cursor-pointer transition-colors"
                        >
                          {test.label}
                        </li>
                      ))
                    ) : (
                      <li className="px-4 py-2 text-[13px] text-gray-400 italic">{loadingTests ? 'Loading tests...' : 'No test found'}</li>
                    )}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label className="w-32 text-gray-700 text-[14px] font-medium shrink-0">Requested Before</label>
              <div className="flex-1 relative">
                <div className="flex gap-2 items-center">
                  <input 
                    ref={dateInputRef}
                    type="text" 
                    value={requestedBefore} 
                    onChange={handleDateInputChange} 
                    onFocus={() => setShowDatePicker(true)}
                    className="flex-1 bg-[#E3EBF3] rounded-md px-4 py-2.5 text-[14px] outline-none shadow-[inset_0_0_0_0.2px_#1D242E]" 
                    placeholder="DD Month YYYY"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowDatePicker(!showDatePicker)}
                    className="bg-[#53B4E4] hover:bg-[#4A9FCC] text-white px-3 py-2.5 rounded-md transition-colors flex items-center justify-center"
                  >
                    <Calendar size={18} strokeWidth={2} />
                  </button>
                </div>
                {showDatePicker && <CalendarPicker />}
              </div>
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
            <button
              onClick={handleRequest}
              disabled={isSubmitting || isFlowSubmitted}
              className="bg-[#53B4E4] hover:bg-[#53B4E4] disabled:bg-[#9fcde4] disabled:cursor-not-allowed text-white px-12 py-2.5 rounded-lg font-bold text-[14px] transition-colors shadow-sm outline-none"
            >
              {isSubmitting ? 'Requesting...' : 'Request'}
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
            <button onClick={() => { setShowSuccessModal(false); setTests([]); setSelectedTest(null); setSpecification(''); navigate(`/doctor/patients/${id}/consultation`, { state: { ...breadcrumbState, visitId, consultationActivity: { ...breadcrumbState.consultationActivity, testsHaveItems: true } } }); }} className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none">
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