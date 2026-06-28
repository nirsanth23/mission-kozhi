import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search, ChevronDown, AlertTriangle, CheckSquare,
  Square, Trash2, Loader2, User, Calendar
} from 'lucide-react';
import { getDoctorPatient } from '../api/patientsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { createDoctorLabRequest, getDoctorLabTests } from '../api/requestTestsApi';

// ─── ID generator ────────────────────────────────────────────────────────────
const buildFlowRequestId = () =>
  typeof globalThis.crypto?.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : `lab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

// ─── LAB PROTOCOL ALERTS ──────────────────────────────────────────────────────
const LAB_ALERTS = [
  {
    type: 'moderate',
    title: 'Pregnancy Notice',
    body: 'Verify pregnancy status before ordering any diagnostic X-rays or CT scans.',
  },
  {
    type: 'info',
    title: 'Fasting Requirements',
    body: 'Lipid panels and fasting glucose tests require the patient to fast for 8-12 hours prior to draw.',
  },
];

// ─── SAFETY CHECKLIST ITEMS ──────────────────────────────────────────────────
const INITIAL_CHECKLIST = [
  { id: 1, label: 'Verify patient identity and match lab order', checked: true },
  { id: 2, label: 'Check for pregnancy or contraindications (if imaging/radiation)', checked: false },
  { id: 3, label: 'Confirm patient instructions (e.g. fasting, meds hold)', checked: false },
];

const RequestTest = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // ── navigation context ──
  const visitId = location.state?.visitId || null;
  const breadcrumbLabel = location.state?.fromLabel || 'Medical Records';
  const breadcrumbPath = location.state?.fromPath || '/doctor/records';
  const breadcrumbState = {
    fromLabel: breadcrumbLabel,
    fromPath: breadcrumbPath,
    consultationActivity: location.state?.consultationActivity || {},
  };

  // ── remote data ──
  const [patient, setPatient] = useState(null);
  const [loadingPatient, setLoadingPatient] = useState(true);
  const [doctor, setDoctor] = useState(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [availableTests, setAvailableTests] = useState([]);
  const [loadingTests, setLoadingTests] = useState(true);

  // ── submission ──
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFlowSubmitted, setIsFlowSubmitted] = useState(false);
  const [flowRequestId] = useState(() => buildFlowRequestId());

  // ── lab request form ──
  const [testName, setTestName] = useState('');
  const [selectedTest, setSelectedTest] = useState(null);
  const [requestedBefore, setRequestedBefore] = useState(
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
  );
  const [specification, setSpecification] = useState('');
  const [isEmergency, setIsEmergency] = useState(true);

  // ── dropdown states for tests ──
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // ── date picker states ──
  const [showDatePicker, setShowDatePicker] = useState(false);
  const datePickerRef = useRef(null);
  const dateInputRef = useRef(null);

  // ── list of added tests ──
  const [tests, setTests] = useState([]);

  // ── safety checklist ──
  const [checklist, setChecklist] = useState(INITIAL_CHECKLIST);

  // ── modals ──
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // ─── load remote data ────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        setLoadingPatient(true);
        const data = await getDoctorPatient(id);
        setPatient(data);
      } catch {
        setPatient(null);
      } finally {
        setLoadingPatient(false);
      }
    })();
  }, [id]);

  useEffect(() => {
    (async () => {
      try {
        setLoadingDoctor(true);
        const data = await getDoctorProfile();
        setDoctor(data);
      } catch {
        setDoctor(null);
      } finally {
        setLoadingDoctor(false);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        setLoadingTests(true);
        const data = await getDoctorLabTests();
        setAvailableTests(Array.isArray(data) ? data : []);
      } catch {
        setAvailableTests([]);
      } finally {
        setLoadingTests(false);
      }
    })();
  }, []);

  // ── close test dropdown on outside click ──────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── close date picker on outside click ───────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (
        datePickerRef.current && !datePickerRef.current.contains(e.target) &&
        dateInputRef.current && !dateInputRef.current.contains(e.target)
      ) {
        setShowDatePicker(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── filtered tests ───────────────────────────────────────────────────────
  const filteredTests = availableTests
    .filter((test) => {
      const q = testName.toLowerCase().trim();
      return !q || test.code.toLowerCase().includes(q) || test.name.toLowerCase().includes(q);
    })
    .map((test) => ({ ...test, label: `${test.code} - ${test.name}` }));

  // ── checklist toggle ──────────────────────────────────────────────────────
  const toggleCheck = (checkId) =>
    setChecklist((prev) =>
      prev.map((item) => (item.id === checkId ? { ...item, checked: !item.checked } : item))
    );

  // ── add test to list ─────────────────────────────────────────────────────
  const handleAdd = () => {
    if (!selectedTest) {
      if (testName.trim() === '') {
        setErrorMessage('Please search and select a valid test.');
      } else {
        setErrorMessage("This test doesn't exist in the system. Please select a valid option.");
      }
      setShowErrorModal(true);
      return;
    }

    if (!specification.trim()) {
      setErrorMessage('Please enter a Specification before adding.');
      setShowErrorModal(true);
      return;
    }

    const newTest = {
      id: selectedTest.code,
      code: selectedTest.code,
      name: selectedTest.name,
      reqBefore: requestedBefore,
      spec: specification,
      isEmergency,
    };

    setTests((prev) => [...prev, newTest]);
    setTestName('');
    setSelectedTest(null);
    setSpecification('');
  };

  // ── remove test from list ────────────────────────────────────────────────
  const handleDelete = (indexToRemove) => {
    setTests((current) => current.filter((_, index) => index !== indexToRemove));
  };

  // ── date picker helpers ──────────────────────────────────────────────────
  const parseDate = (dateString) => {
    if (!dateString) return new Date();
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const parts = dateString.trim().split(' ');
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = months.indexOf(parts[1]);
      const year = parseInt(parts[2], 10);
      if (!isNaN(day) && month !== -1 && !isNaN(year)) {
        return new Date(year, month, day);
      }
    }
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

  // ── calendar picker component ────────────────────────────────────────────
  const CalendarPicker = () => {
    const currentDate = parseDate(requestedBefore);
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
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
      <div
        ref={datePickerRef}
        className="absolute top-full left-0 mt-2 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 p-4 w-72"
      >
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={handlePrevMonth}
            className="hover:bg-gray-100 px-2 py-1 rounded text-gray-600 transition-colors"
          >
            ←
          </button>
          <h3 className="text-[13px] font-bold text-gray-800 w-32 text-center">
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
            <div key={day} className="text-center text-[10px] font-bold text-gray-400 py-1 uppercase">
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
                py-1.5 text-[12px] rounded transition-colors font-medium
                ${!day ? 'text-transparent cursor-not-allowed' : ''}
                ${
                  day === currentDate.getDate() &&
                  month === currentDate.getMonth() &&
                  year === currentDate.getFullYear()
                    ? 'bg-[#061E8A] text-white font-bold'
                    : day
                    ? 'hover:bg-blue-50 text-gray-700 cursor-pointer'
                    : ''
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

  // ── confirm lab request ──────────────────────────────────────────────────
  const handleRequest = async () => {
    if (isSubmitting) return;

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
      setErrorMessage('Please add at least one test to the list before requesting.');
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
          emergency: test.isEmergency,
        })),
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

  // ── loading states ───────────────────────────────────────────────────────
  if (loadingPatient || loadingDoctor) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={32} className="animate-spin text-[#061E8A]" />
      </div>
    );
  }

  if (!patient) {
    return <div className="p-8 text-red-500 font-bold">Patient not found.</div>;
  }

  return (
    <>
      <div className="flex flex-col gap-5 w-full pb-8">
        {/* ── BREADCRUMB + TITLE ── */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <nav className="flex items-center gap-1.5 text-[12.5px] text-gray-400 font-semibold mb-2">
              {location.state?.breadcrumbs ? (
                location.state.breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={idx}>
                    <Link to={crumb.path} className="hover:text-[#061E8A] transition-colors">
                      {crumb.label}
                    </Link>
                    <span className="text-gray-300">›</span>
                  </React.Fragment>
                ))
              ) : (
                <>
                  {breadcrumbLabel !== 'Patient Details' && (
                    <>
                      <Link to={breadcrumbPath} className="hover:text-[#061E8A] transition-colors">
                        {breadcrumbLabel}
                      </Link>
                      <span className="text-gray-300">›</span>
                    </>
                  )}
                  <Link
                    to={`/doctor/patients/${id}`}
                    state={location.state?.patientDetailsBreadcrumb || breadcrumbState}
                    className="hover:text-[#061E8A] transition-colors"
                  >
                    Patient Files
                  </Link>
                  <span className="text-gray-300">›</span>
                </>
              )}
              <span className="text-[#061E8A]">Request Test</span>
            </nav>
            <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
              Request Test
            </h1>
          </div>

          {/* Patient chip */}
          <div className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-4 py-2.5 shadow-sm shrink-0">
            {patient.profilePicture ? (
              <img src={patient.profilePicture} alt={patient.name} className="w-9 h-9 rounded-full object-cover" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#061E8A]/10 flex items-center justify-center shrink-0">
                <User size={16} className="text-[#061E8A]" />
              </div>
            )}
            <div>
              <p className="text-[13.5px] font-extrabold text-gray-900 leading-tight">{patient.name}</p>
              <p className="text-[11px] text-gray-400 font-semibold mt-0.5">
                ID: #{patient.patientCode} • Age: {patient.age} • {patient.sex}
              </p>
            </div>
          </div>
        </div>

        {/* ── MAIN CONTENT: LEFT (form) + RIGHT (sidebar) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5">
          {/* Left Column */}
          <div className="flex flex-col gap-5">
            {/* ── TEST DETAILS CARD ── */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col gap-5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#061E8A]/10 flex items-center justify-center shrink-0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3ZM13 17H11V13H7V11H11V7H13V11H17V13H13V17Z" fill="#061E8A" />
                  </svg>
                </div>
                <h2 className="text-[15px] font-extrabold text-gray-900 tracking-tight">Test Details</h2>
              </div>

              {/* row 1: Test Autocomplete + Requested Before */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Select Lab Test */}
                <div className="flex flex-col gap-1.5 relative" ref={dropdownRef}>
                  <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">
                    Select Lab Test
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={testName}
                      onChange={(e) => {
                        setTestName(e.target.value);
                        setSelectedTest(null);
                        setShowDropdown(true);
                      }}
                      onFocus={() => setShowDropdown(true)}
                      placeholder="e.g. FBC, Lipid Profile"
                      className="w-full h-[42px] rounded-xl border border-gray-200 bg-[#F7F9FF] pl-4 pr-10 text-[13.5px] text-gray-800 font-medium outline-none focus:ring-1 focus:ring-[#061E8A]/20 focus:border-[#061E8A]/30"
                    />
                    <Search
                      size={14}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                    />
                    {showDropdown && testName && (
                      <ul className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-gray-100 max-h-48 overflow-y-auto z-50 py-1.5">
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
                              className="px-4 py-2 text-[13px] text-gray-700 hover:bg-[#F0F4FF] hover:text-[#061E8A] cursor-pointer transition-colors"
                            >
                              {test.label}
                            </li>
                          ))
                        ) : (
                          <li className="px-4 py-2 text-[13px] text-gray-400 italic">
                            {loadingTests ? 'Loading tests...' : 'No test found'}
                          </li>
                        )}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Requested Before */}
                <div className="flex flex-col gap-1.5 relative">
                  <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">
                    Requested Before
                  </label>
                  <div className="relative flex items-center">
                    <input
                      ref={dateInputRef}
                      type="text"
                      value={requestedBefore}
                      onChange={handleDateInputChange}
                      onFocus={() => setShowDatePicker(true)}
                      className="w-full h-[42px] rounded-xl border border-gray-200 bg-[#F7F9FF] pl-4 pr-10 text-[13.5px] text-gray-800 font-medium outline-none focus:ring-1 focus:ring-[#061E8A]/20 focus:border-[#061E8A]/30"
                      placeholder="DD Month YYYY"
                    />
                    <Calendar
                      size={14}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#061E8A] cursor-pointer"
                      onClick={() => setShowDatePicker(!showDatePicker)}
                    />
                  </div>
                  {showDatePicker && <CalendarPicker />}
                </div>
              </div>

              {/* row 2: Specification + Emergency flag */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                {/* Specification */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">
                    Specification of Test
                  </label>
                  <input
                    type="text"
                    value={specification}
                    onChange={(e) => setSpecification(e.target.value)}
                    placeholder="e.g. 12-hour fasting, left arm draw"
                    className="w-full h-[42px] rounded-xl border border-gray-200 bg-[#F7F9FF] px-4 text-[13.5px] text-gray-800 font-medium outline-none focus:ring-1 focus:ring-[#061E8A]/20 focus:border-[#061E8A]/30"
                  />
                </div>

                {/* Emergency Flag */}
                <div className="h-[42px] flex items-center pl-1">
                  <button
                    type="button"
                    onClick={() => setIsEmergency(!isEmergency)}
                    className="flex items-center gap-2.5 text-left outline-none cursor-pointer bg-transparent border-none"
                  >
                    {isEmergency ? (
                      <CheckSquare size={17} className="text-[#061E8A] shrink-0" />
                    ) : (
                      <Square size={17} className="text-gray-300 shrink-0" />
                    )}
                    <span
                      className={`text-[12.5px] font-semibold transition-colors ${
                        isEmergency ? 'text-gray-900 font-bold' : 'text-gray-400 font-medium'
                      }`}
                    >
                      Mark as Emergency Request
                    </span>
                  </button>
                </div>
              </div>

              {/* ADD BUTTON */}
              <div className="flex justify-end pt-1">
                <button
                  onClick={handleAdd}
                  className="flex items-center gap-2 px-6 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-xl font-bold text-[13.5px] transition-colors shadow-sm cursor-pointer outline-none"
                >
                  + Add Test
                </button>
              </div>
            </div>

            {/* ── REQUESTED TESTS LIST CARD ── */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#061E8A]/10 flex items-center justify-center shrink-0">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M9 5H7C5.9 5 5 5.9 5 7V19C5 20.1 5.9 21 7 21H17C18.1 21 19 20.1 19 19V7C19 5.9 18.1 5 17 5H15M9 5C9 5.55 9.45 6 10 6H14C14.55 6 15 5.55 15 5M9 5C9 4.45 9.45 4 10 4H14C14.55 4 15 4.45 15 5M12 12H15M12 16H15M9 12H9.01M9 16H9.01" stroke="#061E8A" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </div>
                  <h2 className="text-[15px] font-extrabold text-gray-900 tracking-tight">Requested Tests List</h2>
                </div>
                {tests.length > 0 && (
                  <span className="text-[11px] font-extrabold text-[#061E8A] bg-[#EFF6FF] border border-[#DBEAFE] px-2.5 py-0.5 rounded-full">
                    {tests.length} item{tests.length !== 1 ? 's' : ''}
                  </span>
                )}
              </div>

              {/* Table */}
              <div className="overflow-x-auto border border-gray-100 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                      <th className="py-3 px-4 font-semibold rounded-tl-xl">Test (ID - Name)</th>
                      <th className="py-3 px-4 font-semibold">Requested Before</th>
                      <th className="py-3 px-4 font-semibold">Specification</th>
                      <th className="py-3 px-4 font-semibold text-center">Emergency</th>
                      <th className="py-3 px-4 font-semibold text-center rounded-tr-xl">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {tests.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-gray-400 text-[13px] italic">
                          No tests requested yet. Select a test from the form above and click "+ Add Test".
                        </td>
                      </tr>
                    ) : (
                      tests.map((test, index) => (
                        <tr key={index} className="text-[13px] text-gray-600 hover:bg-gray-50/50 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-gray-900 text-[13px]">
                            {test.code}-{test.name}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-gray-700">{test.reqBefore}</td>
                          <td className="py-3.5 px-4 font-medium text-gray-700">{test.spec}</td>
                          <td className="py-3.5 px-4 text-center font-bold">
                            {test.isEmergency ? (
                              <span className="text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-200 text-[11px] font-extrabold uppercase tracking-wider">
                                Emergency
                              </span>
                            ) : (
                              <span className="text-gray-400 text-[11px] font-bold uppercase tracking-wider">
                                Routine
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              onClick={() => handleDelete(index)}
                              className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-gray-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors outline-none cursor-pointer mx-auto"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="flex flex-col gap-4">
            {/* ── LAB PROTOCOL ALERTS ── */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle size={15} className="text-amber-500" />
                <h3 className="text-[13.5px] font-extrabold text-gray-900">Lab Protocol Alerts</h3>
              </div>
              <div className="flex flex-col gap-2.5">
                {LAB_ALERTS.map((alert, i) => (
                  <div
                    key={i}
                    className={`rounded-xl border px-3.5 py-3 ${
                      alert.type === 'moderate'
                        ? 'border-amber-200 bg-amber-50/60'
                        : 'border-blue-100 bg-blue-50/40'
                    }`}
                  >
                    <p
                      className={`text-[11.5px] font-extrabold mb-0.5 ${
                        alert.type === 'moderate' ? 'text-amber-700' : 'text-[#061E8A]'
                      }`}
                    >
                      {alert.title}
                    </p>
                    <p className="text-[12px] text-gray-600 font-medium leading-relaxed">{alert.body}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* ── SAFETY CHECKLIST ── */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col gap-3">
              <h3 className="text-[13.5px] font-extrabold text-gray-900">Safety Checklist</h3>
              <div className="flex flex-col gap-2.5">
                {checklist.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => toggleCheck(item.id)}
                    className="flex items-start gap-2.5 text-left outline-none cursor-pointer bg-transparent border-none w-full"
                  >
                    {item.checked ? (
                      <CheckSquare size={16} className="text-[#061E8A] shrink-0 mt-0.5" />
                    ) : (
                      <Square size={16} className="text-gray-300 shrink-0 mt-0.5" />
                    )}
                    <span
                      className={`text-[12.5px] font-semibold leading-snug ${
                        item.checked ? 'text-gray-700 font-bold' : 'text-gray-400 font-medium'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* ── REQUEST SUMMARY CARD ── */}
            <div className="bg-[#061E8A] rounded-2xl p-5 flex flex-col gap-4">
              <p className="text-[10px] font-extrabold text-white/60 uppercase tracking-widest">
                Lab Request Summary
              </p>
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] text-white/60 font-semibold">Patient</span>
                  <span className="text-[12.5px] text-white font-extrabold text-right truncate max-w-[150px]">{patient.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] text-white/60 font-semibold">Total Tests</span>
                  <span className="text-[12.5px] text-white font-extrabold">{tests.length} test(s)</span>
                </div>
                <div className="flex items-center justify-between border-t border-white/10 pt-2.5">
                  <span className="text-[11px] text-white/40 font-semibold uppercase tracking-wider">Flow ID</span>
                  <span className="text-[11px] text-white/60 font-mono truncate max-w-[140px]" title={flowRequestId}>
                    {flowRequestId}
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col gap-2.5 mt-1 border-t border-white/10 pt-3">
                <button
                  onClick={handleRequest}
                  disabled={isSubmitting || isFlowSubmitted}
                  className="w-full py-2.5 bg-white text-[#061E8A] rounded-xl font-extrabold text-[13px] hover:bg-blue-50 disabled:opacity-60 disabled:cursor-not-allowed transition-colors outline-none cursor-pointer flex items-center justify-center gap-2"
                >
                  {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                  {isSubmitting ? 'Requesting…' : isFlowSubmitted ? 'Requested ✓' : 'Confirm Request'}
                </button>
                <button
                  onClick={() => alert('Draft saved locally. Connect a draft endpoint to persist it.')}
                  disabled={isSubmitting || isFlowSubmitted}
                  className="w-full py-2.5 bg-transparent border border-white/30 text-white rounded-xl font-extrabold text-[13px] hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors outline-none cursor-pointer"
                >
                  Save as Draft
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── SUCCESS MODAL ── */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-3xl shadow-2xl flex flex-col items-center justify-center w-[400px] py-10 px-8 transform transition-all animate-in fade-in zoom-in duration-200">
            <div className="w-12 h-12 rounded-full bg-green-50 border border-green-200 flex items-center justify-center mb-4">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#00C853" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h2 className="text-gray-900 text-[20px] font-extrabold tracking-tight mb-2">Lab Request Submitted!</h2>
            <p className="text-gray-400 text-[13.5px] mb-8 text-center leading-relaxed font-semibold">
              The laboratory diagnostic requests have been successfully sent to the clinical lab.
            </p>
            <button
              onClick={() => {
                setShowSuccessModal(false);
                setTests([]);
                setSelectedTest(null);
                setSpecification('');
                const redirectPath = location.state?.fromPath || `/doctor/patients/${id}`;
                navigate(redirectPath, {
                  state: location.state?.patientDetailsBreadcrumb || {
                    ...breadcrumbState,
                    visitId,
                    consultationActivity: {
                      ...breadcrumbState.consultationActivity,
                      testsHaveItems: true,
                    },
                  },
                });
              }}
              className="bg-[#061E8A] hover:bg-[#0A2BA8] text-white w-[180px] py-2.5 rounded-xl font-bold text-[14px] transition-colors shadow-sm outline-none cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ── ERROR MODAL ── */}
      {showErrorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-3xl shadow-2xl flex flex-col items-center justify-center w-[400px] py-10 px-8 transform transition-all animate-in fade-in zoom-in duration-200">
            <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mb-4">
              <AlertTriangle size={20} className="text-red-500" />
            </div>
            <h2 className="text-gray-900 text-[20px] font-extrabold tracking-tight mb-2">Request Failed</h2>
            <p className="text-gray-400 text-[13.5px] mb-8 text-center leading-relaxed font-semibold px-2">
              {errorMessage}
            </p>
            <button
              onClick={() => setShowErrorModal(false)}
              className="bg-red-600 hover:bg-red-700 text-white w-[180px] py-2.5 rounded-xl font-bold text-[14px] transition-colors shadow-sm outline-none cursor-pointer"
            >
              Try Again
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default RequestTest;