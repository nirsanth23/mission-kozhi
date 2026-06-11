import React, { useState } from 'react';
import { 
  Activity, 
  CheckCircle, 
  Clock, 
  Plus, 
  SlidersHorizontal, 
  Calendar, 
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Heart,
  TrendingDown,
  Trash2,
  Info,
  ChevronDown,
  Check,
  Search,
  Dumbbell,
  X,
  RotateCw
} from 'lucide-react';
import Swal from 'sweetalert2';
import therapyBenchImage from '../../../assets/therapy_bench.png';
import quadSetsImage from '../../../assets/quad_sets.png';
import heelSlidesImage from '../../../assets/heel_slides.png';
import legRaisesImage from '../../../assets/leg_raises.png';

// ─── Complete Mock Therapy Dataset for 12 Patients (3 Pages of 4 Patients) ───
const ALL_THERAPY_PATIENTS = [
  // Page 1
  {
    id: 1,
    pid: '88219',
    name: 'Sarah Jenkins',
    initials: 'SJ',
    image: 'https://randomuser.me/api/portraits/women/32.jpg',
    avatarBg: 'bg-[#EAF6FF] text-[#061E8A]',
    diagnosis: 'ACL Reconstruction',
    bulletColor: 'bg-[#061E8A]',
    status: 'Active',
    statusClass: 'bg-[#EAF6FF] text-[#061E8A] border-[#D9EAFD]',
    lastSession: 'Oct 24, 2023 10:30 AM',
    sparkHeights: [20, 40, 60, 80, 100],
    sparkColor: 'bg-[#061E8A]'
  },
  {
    id: 2,
    pid: '88342',
    name: 'Robert Chen',
    initials: 'RC',
    image: 'https://randomuser.me/api/portraits/men/44.jpg',
    avatarBg: 'bg-gray-150 text-gray-700',
    diagnosis: 'Herniated Disc (L4-L5)',
    bulletColor: 'bg-red-500',
    status: 'Pending',
    statusClass: 'bg-[#FEE2E2] text-[#EF4444] border-[#FCA5A5]/30',
    lastSession: 'Oct 23, 2023 02:15 PM',
    sparkHeights: [100, 80, 60, 40, 20],
    sparkColor: 'bg-red-500'
  },
  {
    id: 3,
    pid: '88091',
    name: 'Marcus Wright',
    initials: 'MW',
    avatarBg: 'bg-gray-100 text-gray-600',
    diagnosis: 'Rotator Cuff Repair',
    bulletColor: 'bg-green-500',
    status: 'Completed',
    statusClass: 'bg-[#DCFCE7] text-[#22C55E] border-[#BBF7D0]',
    lastSession: 'Oct 20, 2023 09:00 AM',
    sparkHeights: [40, 60, 80, 100, 100],
    sparkColor: 'bg-green-500'
  },
  {
    id: 4,
    pid: '88410',
    name: 'Elena Petrova',
    initials: 'EP',
    image: 'https://randomuser.me/api/portraits/women/68.jpg',
    avatarBg: 'bg-[#EAF6FF] text-[#061E8A]',
    diagnosis: 'Sciatica Management',
    bulletColor: 'bg-[#061E8A]',
    status: 'Active',
    statusClass: 'bg-[#EAF6FF] text-[#061E8A] border-[#D9EAFD]',
    lastSession: 'Oct 25, 2023 11:45 AM',
    sparkHeights: [30, 50, 70, 90, 100],
    sparkColor: 'bg-[#061E8A]'
  },
  // Page 2
  {
    id: 5,
    pid: '88123',
    name: 'David Miller',
    initials: 'DM',
    image: 'https://randomuser.me/api/portraits/men/45.jpg',
    avatarBg: 'bg-orange-50 text-orange-700',
    diagnosis: 'Knee Replacement Rehab',
    bulletColor: 'bg-orange-500',
    status: 'Active',
    statusClass: 'bg-[#EAF6FF] text-[#061E8A] border-[#D9EAFD]',
    lastSession: 'Oct 24, 2023 10:00 AM',
    sparkHeights: [15, 30, 45, 65, 80],
    sparkColor: 'bg-[#061E8A]'
  },
  {
    id: 6,
    pid: '88145',
    name: 'Sarah Lee',
    initials: 'SL',
    image: 'https://randomuser.me/api/portraits/women/50.jpg',
    avatarBg: 'bg-[#EAF6FF] text-[#061E8A]',
    diagnosis: 'Shoulder Impingement',
    bulletColor: 'bg-[#061E8A]',
    status: 'Active',
    statusClass: 'bg-[#EAF6FF] text-[#061E8A] border-[#D9EAFD]',
    lastSession: 'Oct 24, 2023 02:30 PM',
    sparkHeights: [20, 40, 50, 70, 90],
    sparkColor: 'bg-[#061E8A]'
  },
  {
    id: 7,
    pid: '88204',
    name: 'James Wilson',
    initials: 'JW',
    image: 'https://randomuser.me/api/portraits/men/62.jpg',
    avatarBg: 'bg-purple-50 text-purple-700',
    diagnosis: 'Chronic Sciatica',
    bulletColor: 'bg-red-500',
    status: 'Pending',
    statusClass: 'bg-[#FEE2E2] text-[#EF4444] border-[#FCA5A5]/30',
    lastSession: 'Oct 25, 2023 09:15 AM',
    sparkHeights: [90, 70, 50, 30, 10],
    sparkColor: 'bg-red-500'
  },
  {
    id: 8,
    pid: '88301',
    name: 'John Doe',
    initials: 'JD',
    image: 'https://randomuser.me/api/portraits/men/65.jpg',
    avatarBg: 'bg-gray-150 text-gray-700',
    diagnosis: 'Carpal Tunnel Therapy',
    bulletColor: 'bg-green-500',
    status: 'Completed',
    statusClass: 'bg-[#DCFCE7] text-[#22C55E] border-[#BBF7D0]',
    lastSession: 'Oct 22, 2023 04:30 PM',
    sparkHeights: [30, 50, 80, 100, 100],
    sparkColor: 'bg-green-500'
  },
  // Page 3
  {
    id: 9,
    pid: '88456',
    name: 'Elena Martinez',
    initials: 'EM',
    image: 'https://randomuser.me/api/portraits/women/22.jpg',
    avatarBg: 'bg-green-50 text-green-700',
    diagnosis: 'Lumbar Strain Rehab',
    bulletColor: 'bg-[#061E8A]',
    status: 'Active',
    statusClass: 'bg-[#EAF6FF] text-[#061E8A] border-[#D9EAFD]',
    lastSession: 'Oct 23, 2023 03:45 PM',
    sparkHeights: [10, 25, 40, 60, 75],
    sparkColor: 'bg-[#061E8A]'
  },
  {
    id: 10,
    pid: '88512',
    name: 'Robert Brown',
    initials: 'RB',
    image: 'https://randomuser.me/api/portraits/men/25.jpg',
    avatarBg: 'bg-gray-150 text-gray-700',
    diagnosis: 'Post-Op Hip Mobility',
    bulletColor: 'bg-green-500',
    status: 'Completed',
    statusClass: 'bg-[#DCFCE7] text-[#22C55E] border-[#BBF7D0]',
    lastSession: 'Oct 21, 2023 11:30 AM',
    sparkHeights: [20, 50, 75, 100, 100],
    sparkColor: 'bg-green-500'
  },
  {
    id: 11,
    pid: '88602',
    name: 'Priya Sharma',
    initials: 'PS',
    image: 'https://randomuser.me/api/portraits/women/28.jpg',
    avatarBg: 'bg-purple-50 text-purple-700',
    diagnosis: 'Cervical Spondylosis',
    bulletColor: 'bg-red-500',
    status: 'Pending',
    statusClass: 'bg-[#FEE2E2] text-[#EF4444] border-[#FCA5A5]/30',
    lastSession: 'Oct 21, 2023 02:15 PM',
    sparkHeights: [80, 60, 50, 40, 30],
    sparkColor: 'bg-red-500'
  },
  {
    id: 12,
    pid: '88711',
    name: 'Ramesh Patel',
    initials: 'RP',
    image: 'https://randomuser.me/api/portraits/men/82.jpg',
    avatarBg: 'bg-[#EAF6FF] text-[#061E8A]',
    diagnosis: 'Ankle Fracture Recovery',
    bulletColor: 'bg-[#061E8A]',
    status: 'Active',
    statusClass: 'bg-[#EAF6FF] text-[#061E8A] border-[#D9EAFD]',
    lastSession: 'Oct 20, 2023 09:45 AM',
    sparkHeights: [40, 50, 65, 80, 95],
    sparkColor: 'bg-[#061E8A]'
  }
];

const Physiotherapy = () => {
  const [view, setView] = useState('dashboard'); // 'dashboard', 'create', or 'exercise'
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4;
  const mockTotalPatients = 124;
  const mockItemsPerPage = 10;
  const totalPages = 13;

  // ─── Exercise View State ───
  const [selectedPatientForExercise, setSelectedPatientForExercise] = useState(null);
  const [assignedExercises, setAssignedExercises] = useState([
    {
      id: 1,
      title: 'Isometric Quad Sets',
      description: 'Tighten the muscle on the top of your thigh by pushing the back of your knee down into the bed...',
      image: quadSetsImage,
      setsReps: '3 Sets of 10',
      hold: '10 Sec Hold',
      frequency: 'Daily'
    },
    {
      id: 2,
      title: 'Active Heel Slides',
      description: 'Slowly slide your heel toward your buttocks, bending your knee as far as comfortable...',
      image: heelSlidesImage,
      setsReps: '2 Sets of 15',
      hold: 'Smooth Motion',
      frequency: 'Twice Daily'
    },
    {
      id: 3,
      title: 'Straight Leg Raises',
      description: 'Keep your knee locked and straight as you lift your leg about 12 inches off the bed...',
      image: legRaisesImage,
      setsReps: '3 Sets of 10',
      hold: 'No Hold',
      frequency: 'Daily'
    }
  ]);

  // Assign form inputs
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const [selectedLibraryItem, setSelectedLibraryItem] = useState({
    title: 'Ankle Pumps',
    description: 'Move your feet up and down repeatedly to improve circulation and reduce ankle swelling.'
  });
  const [clinicalInstructions, setClinicalInstructions] = useState('');
  const [assignRepsSets, setAssignRepsSets] = useState('3 Sets of 10');
  const [assignFrequency, setAssignFrequency] = useState('Once Daily');
  const [assignHold, setAssignHold] = useState(10);

  const exerciseLibrary = [
    { title: 'Ankle Pumps', description: 'Move your feet up and down repeatedly to improve circulation and reduce ankle swelling.' },
    { title: 'Wall Squats', description: 'Lean against a wall and slide down until your thighs are parallel to the floor, holding the position.' },
    { title: 'Plank Hold', description: 'Maintain a push-up style position resting on your forearms to build core stabilization.' },
    { title: 'Calf Stretches', description: 'Facing a wall, extend one leg backward and press the heel down flat to stretch calf fibers.' },
    { title: 'Hamstring Stretch', description: 'Extend your leg straight while sitting or lying down, reaching forward to stretch back thighs.' }
  ];

  // Filtered exercise library list based on search
  const filteredLibrary = exerciseLibrary.filter(ex => 
    ex.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // ─── Create Form State ───
  const [selectedPatient, setSelectedPatient] = useState('');
  const [isPatientDropdownOpen, setIsPatientDropdownOpen] = useState(false);
  const [diagnosisText, setDiagnosisText] = useState('');
  const [goals, setGoals] = useState(['Pain Management', 'Range of Motion', 'Post-Op Recovery']);
  const [customGoal, setCustomGoal] = useState('');
  const [therapyType, setTherapyType] = useState('Manual Therapy');
  const [isTherapyDropdownOpen, setIsTherapyDropdownOpen] = useState(false);
  const [frequency, setFrequency] = useState(3);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const dropdownPatients = [
    { name: 'Sarah Jenkins', pid: '88219' },
    { name: 'Robert Chen', pid: '88342' },
    { name: 'Marcus Wright', pid: '88091' },
    { name: 'Elena Petrova', pid: '88410' },
    { name: 'David Miller', pid: '88123' },
    { name: 'Sarah Lee', pid: '88145' },
    { name: 'James Wilson', pid: '88204' }
  ];

  const calculateDuration = () => {
    if (!startDate || !endDate) return { weeks: 12, sessions: 36 };
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const weeks = Math.max(1, Math.round(diffDays / 7));
    return {
      weeks,
      sessions: weeks * (Number(frequency) || 3)
    };
  };

  const { weeks, sessions } = calculateDuration();

  // Slices mock registry (12 items) to show exactly 4 items per page, wrapping around to page 1 data if currentPage > 3
  const pageIndex = (currentPage - 1) % 3;
  const currentPatients = ALL_THERAPY_PATIENTS.slice(pageIndex * itemsPerPage, (pageIndex + 1) * itemsPerPage);

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  const getPageNumbers = () => {
    if (currentPage <= 3) {
      return [1, 2, 3, '...', 13];
    } else if (currentPage >= 11) {
      return [1, '...', 11, 12, 13];
    } else {
      return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', 13];
    }
  };

  const handleAddGoal = (e) => {
    if (e) e.preventDefault();
    if (customGoal.trim() && !goals.includes(customGoal.trim())) {
      setGoals([...goals, customGoal.trim()]);
      setCustomGoal('');
    }
  };

  const handleRemoveGoal = (idxToRemove) => {
    setGoals(goals.filter((_, idx) => idx !== idxToRemove));
  };

  const handleSavePlan = () => {
    if (!selectedPatient) {
      Swal.fire({
        title: 'Validation Error',
        text: 'Please select a patient before saving.',
        icon: 'error',
        confirmButtonColor: '#061E8A'
      });
      return;
    }

    Swal.fire({
      title: 'Plan Saved Successfully',
      text: `Therapy plan for ${selectedPatient.split(' (')[0]} has been registered.`,
      icon: 'success',
      confirmButtonColor: '#061E8A'
    }).then(() => {
      setSelectedPatient('');
      setDiagnosisText('');
      setGoals(['Pain Management', 'Range of Motion', 'Post-Op Recovery']);
      setStartDate('');
      setEndDate('');
      setFrequency(3);
      setTherapyType('Manual Therapy');
      setView('dashboard');
    });
  };

  const handleDeletePlan = () => {
    Swal.fire({
      title: 'Discard Draft?',
      text: 'Are you sure you want to delete this therapy plan draft? Unsaved changes will be lost.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#BA1A1A',
      cancelButtonColor: '#6B7280',
      confirmButtonText: 'Yes, discard draft',
      cancelButtonText: 'No, keep editing'
    }).then((res) => {
      if (res.isConfirmed) {
        setView('dashboard');
      }
    });
  };

  const handleAssignExercise = () => {
    if (!selectedLibraryItem) {
      Swal.fire({
        title: 'Validation Error',
        text: 'Please select an exercise from the library.',
        icon: 'error',
        confirmButtonColor: '#061E8A'
      });
      return;
    }

    const newExercise = {
      id: assignedExercises.length + 1,
      title: selectedLibraryItem.title,
      description: selectedLibraryItem.description,
      image: quadSetsImage, // fallback to illustration
      setsReps: assignRepsSets,
      hold: assignHold > 0 ? `${assignHold} Sec Hold` : 'No Hold',
      frequency: assignFrequency
    };

    setAssignedExercises([...assignedExercises, newExercise]);

    Swal.fire({
      title: 'Exercise Assigned',
      text: `"${selectedLibraryItem.title}" has been assigned to ${selectedPatientForExercise.name}.`,
      icon: 'success',
      confirmButtonColor: '#061E8A'
    });

    // Reset fields
    setClinicalInstructions('');
    setAssignRepsSets('3 Sets of 10');
    setAssignFrequency('Once Daily');
    setAssignHold(10);
  };

  const handleClearAssignForm = () => {
    setClinicalInstructions('');
    setAssignRepsSets('3 Sets of 10');
    setAssignFrequency('Once Daily');
    setAssignHold(10);
  };

  const handleRowClick = (patient, e) => {
    // Avoid triggering navigation if action menu is clicked
    if (e.target.closest('button') || e.target.closest('svg') || e.target.closest('span.border')) {
      return;
    }
    setSelectedPatientForExercise(patient);
    setView('exercise');
  };

  const handleActionMenu = (patient) => {
    Swal.fire({
      title: patient.name,
      text: `Select action for therapy plan:`,
      icon: 'question',
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Modify Plan',
      denyButtonText: 'Log Session',
      denyButtonColor: '#0A2BA8',
      cancelButtonText: 'Cancel'
    }).then((res) => {
      if (res.isConfirmed) {
        Swal.fire('Modify Plan', `Opening plan settings for ${patient.name}...`, 'info');
      } else if (res.isDenied) {
        Swal.fire('Session Logged', `Rehabilitation session registered for ${patient.name}.`, 'success');
      }
    });
  };

  const handleViewResearch = () => {
    Swal.fire({
      title: 'Hydrotherapy Research Data',
      text: 'Opening external clinical research documentation on hydrotherapy and lumbar strain recovery...',
      icon: 'info',
      confirmButtonColor: '#061E8A'
    });
  };

  // ─── RENDER METHOD: EXERCISE DETAILS ───
  const renderExerciseView = () => {
    if (!selectedPatientForExercise) return null;

    return (
      <div className="flex flex-col gap-6 pb-10">
        
        {/* ================= BREADCRUMBS & BACK HEADER ================= */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setView('dashboard')}
            className="p-2 bg-white border border-gray-250/70 rounded-lg text-gray-500 hover:bg-gray-50 hover:text-gray-800 cursor-pointer outline-none transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            Exercise
          </h1>
        </div>

        {/* ================= PATIENT HEADER BOX ================= */}
        <div className="bg-[#EFF6FF] border border-[#DBEAFE] rounded-2xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3.5">
            {selectedPatientForExercise.image ? (
              <img 
                src={selectedPatientForExercise.image} 
                alt={selectedPatientForExercise.name} 
                className="w-12 h-12 rounded-full object-cover shrink-0 border border-blue-200/50" 
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-blue-100 text-[#061E8A] border border-blue-200 flex items-center justify-center font-bold text-[14px] shrink-0">
                {selectedPatientForExercise.initials}
              </div>
            )}
            <div>
              <h4 className="font-extrabold text-gray-950 text-[16px] leading-tight">
                {selectedPatientForExercise.name}
              </h4>
              <p className="text-[12.5px] text-gray-500 font-semibold mt-1 flex items-center gap-1.5">
                <span>ID: #PT-{selectedPatientForExercise.pid}</span>
                <span className="text-gray-300">•</span>
                <span>Diagnosis: {selectedPatientForExercise.diagnosis} (Week 4)</span>
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5 self-end sm:self-center">
            <span className="text-[10px] font-black px-3 py-1 bg-blue-100 text-[#061E8A] border border-blue-200 rounded-full tracking-wider uppercase leading-none">
              Active Plan
            </span>
            <span className="text-[11.5px] text-gray-400 font-bold tracking-wide mt-0.5">
              Updated: {selectedPatientForExercise.lastSession.split(',')[0]}
            </span>
          </div>
        </div>

        {/* ================= MAIN COLUMN GRID ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* LEFT COLUMN: CURRENT ASSIGNMENTS (lg:span-8) */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="flex justify-between items-center px-1">
              <h3 className="text-[15px] font-extrabold text-[#061E8A] uppercase tracking-wide">
                Current Assignments
              </h3>
              <span className="text-[12.5px] text-gray-400 font-semibold">
                {assignedExercises.length} Exercises Assigned
              </span>
            </div>

            {/* Exercise List */}
            <div className="flex flex-col gap-4">
              {assignedExercises.map((ex) => (
                <div key={ex.id} className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm flex flex-col sm:flex-row gap-4 hover:shadow-md transition-shadow duration-300">
                  <img 
                    src={ex.image} 
                    alt={ex.title} 
                    className="w-24 h-24 rounded-xl object-cover shrink-0 border border-gray-100" 
                  />
                  <div className="flex flex-col justify-between py-0.5 gap-2">
                    <div>
                      <h4 className="font-extrabold text-[#061E8A] text-[15px] leading-tight">
                        {ex.title}
                      </h4>
                      <p className="text-[12.5px] text-gray-500 font-medium leading-relaxed mt-1.5">
                        {ex.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-[12px] text-gray-500 font-semibold mt-1">
                      <div className="flex items-center gap-1">
                        <RotateCw size={13} className="text-[#061E8A]" />
                        <span>{ex.setsReps}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock size={13} className="text-[#061E8A]" />
                        <span>{ex.hold}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar size={13} className="text-[#061E8A]" />
                        <span>{ex.frequency}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>

          {/* RIGHT COLUMN: ASSIGN NEW EXERCISE (lg:span-4) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            
            <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm flex flex-col gap-4">
              <h3 className="text-[15px] font-extrabold text-gray-900 pb-1.5 border-b border-gray-100">
                Assign New Exercise
              </h3>

              {/* Search Exercise Library */}
              <div className="flex flex-col gap-1.5 relative">
                <label className="text-[12px] font-extrabold text-[#374151] uppercase tracking-wide">Search Exercise Library</label>
                <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden focus-within:ring-1 focus-within:ring-[#061E8A] h-[40px] px-3 bg-white">
                  <Search size={16} className="text-gray-400 shrink-0 mr-2" />
                  <input 
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setIsSearchDropdownOpen(true);
                    }}
                    placeholder="e.g. Wall Squats, Plank..."
                    className="w-full text-[13px] bg-transparent outline-none text-gray-800 placeholder-gray-400"
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')} className="text-gray-400 hover:text-gray-650">
                      <X size={15} />
                    </button>
                  )}
                </div>

                {/* Autocomplete Results Dropdown */}
                {isSearchDropdownOpen && searchQuery && (
                  <div className="absolute top-[68px] left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg z-50 overflow-hidden py-1 max-h-40 overflow-y-auto">
                    {filteredLibrary.length > 0 ? (
                      filteredLibrary.map((item) => (
                        <button
                          key={item.title}
                          onClick={() => {
                            setSelectedLibraryItem(item);
                            setSearchQuery('');
                            setIsSearchDropdownOpen(false);
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-gray-50 text-[13px] text-gray-700 font-bold transition-colors cursor-pointer"
                        >
                          {item.title}
                        </button>
                      ))
                    ) : (
                      <div className="px-4 py-2 text-[12.5px] text-gray-400 font-semibold">No exercises found</div>
                    )}
                  </div>
                )}
              </div>

              {/* Selected Exercise Badge */}
              {selectedLibraryItem && (
                <div className="bg-[#EFF6FF] border border-blue-100 rounded-xl p-3 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-blue-100 text-[#061E8A] rounded-lg flex items-center justify-center shrink-0">
                      <Dumbbell size={16} />
                    </div>
                    <div>
                      <h5 className="font-extrabold text-[#061E8A] text-[13px] leading-tight">
                        {selectedLibraryItem.title}
                      </h5>
                      <span className="text-[11px] text-gray-400 font-bold mt-0.5 uppercase tracking-wide">
                        Selected from Library
                      </span>
                    </div>
                  </div>
                  <button 
                    onClick={() => setSelectedLibraryItem(null)}
                    className="text-gray-400 hover:text-[#BA1A1A] transition-colors outline-none cursor-pointer p-1"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}

              {/* Clinical Instructions Textarea */}
              <div className="flex flex-col gap-1.5 mt-1">
                <label className="text-[12px] font-extrabold text-[#374151] uppercase tracking-wide">Clinical Instructions</label>
                <textarea 
                  value={clinicalInstructions}
                  onChange={(e) => setClinicalInstructions(e.target.value)}
                  placeholder="Enter specific modifications or verbal cues for the patient..."
                  className="w-full h-20 border border-gray-200 p-3 rounded-xl text-[13px] bg-[#F9FAFB] placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#061E8A] focus:bg-white resize-none"
                />
              </div>

              {/* Dropdowns Row */}
              <div className="grid grid-cols-2 gap-3.5 mt-1">
                
                {/* Repetitions/Sets */}
                <div className="flex flex-col gap-1.5 relative">
                  <label className="text-[11.5px] font-extrabold text-[#374151] uppercase tracking-wide">Repetitions/Sets</label>
                  <select
                    value={assignRepsSets}
                    onChange={(e) => setAssignRepsSets(e.target.value)}
                    className="w-full border border-gray-200 p-2.5 rounded-lg text-[12.5px] font-bold bg-white text-gray-750 focus:outline-none focus:ring-1 focus:ring-[#061E8A] cursor-pointer"
                  >
                    <option>3 Sets of 10</option>
                    <option>2 Sets of 15</option>
                    <option>3 Sets of 12</option>
                    <option>3 Sets of 8</option>
                  </select>
                </div>

                {/* Frequency */}
                <div className="flex flex-col gap-1.5 relative">
                  <label className="text-[11.5px] font-extrabold text-[#374151] uppercase tracking-wide">Frequency</label>
                  <select
                    value={assignFrequency}
                    onChange={(e) => setAssignFrequency(e.target.value)}
                    className="w-full border border-gray-200 p-2.5 rounded-lg text-[12.5px] font-bold bg-white text-gray-750 focus:outline-none focus:ring-1 focus:ring-[#061E8A] cursor-pointer"
                  >
                    <option>Once Daily</option>
                    <option>Twice Daily</option>
                    <option>Three Times Daily</option>
                    <option>Alternate Days</option>
                  </select>
                </div>

              </div>

              {/* Duration/Hold field */}
              <div className="flex flex-col gap-1.5 mt-1">
                <label className="text-[12px] font-extrabold text-[#374151] uppercase tracking-wide">Duration/Hold</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="number"
                    value={assignHold}
                    onChange={(e) => setAssignHold(Math.max(0, Number(e.target.value) || 0))}
                    className="w-16 border border-gray-200 p-2.5 rounded-lg text-[13px] font-bold bg-white text-gray-800 text-center focus:outline-none focus:ring-1 focus:ring-[#061E8A]"
                  />
                  <span className="text-[12.5px] text-gray-500 font-semibold">Seconds per rep</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 mt-3 pt-3 border-t border-gray-100">
                <button 
                  onClick={handleAssignExercise}
                  className="flex-1 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-lg text-[13.5px] font-bold transition-colors shadow-sm cursor-pointer outline-none text-center"
                >
                  Assign Exercise
                </button>
                <button 
                  onClick={handleClearAssignForm}
                  className="px-4 py-2.5 border border-gray-250 hover:bg-gray-50 text-gray-650 rounded-lg text-[13.5px] font-bold transition-colors cursor-pointer outline-none text-center bg-white"
                >
                  Clear
                </button>
              </div>

            </div>

          </div>

        </div>

      </div>
    );
  };

  // ─── RENDER METHOD: CREATE PLAN FORM ───
  const renderCreatePlanForm = () => {
    return (
      <div className="flex flex-col gap-6 pb-10">
        
        {/* ================= BREADCRUMB & HEADER ================= */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex flex-col gap-1">
            <div className="text-[13px] text-gray-400 font-medium flex items-center gap-1">
              <span className="hover:underline cursor-pointer" onClick={() => setView('dashboard')}>Physiotherapy</span>
              <span>/</span>
              <span className="hover:underline cursor-pointer" onClick={() => setView('dashboard')}>Therapy Plans</span>
              <span>/</span>
              <span className="text-gray-950 font-bold">New Plan</span>
            </div>
            <h1 className="text-[26px] font-extrabold text-gray-950 tracking-tight leading-tight mt-1">
              Create Therapy Plan
            </h1>
            <p className="text-gray-400 text-[13.5px] font-semibold">
              Define the clinical roadmap for patient recovery and rehabilitation.
            </p>
          </div>
          
          <button 
            onClick={handleDeletePlan}
            className="flex items-center gap-1.5 text-[#BA1A1A] hover:text-[#A01212] font-bold text-[13.5px] transition-colors outline-none cursor-pointer py-2 px-1"
          >
            <Trash2 size={16} />
            Delete Plan
          </button>
        </div>

        {/* ================= FORM GRID ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* LEFT SIDE FORM CONTENT (lg:span-8) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            
            {/* Card 1: Clinical Overview */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col gap-5">
              <div className="border-b border-gray-100 pb-3">
                <h3 className="text-[16px] font-extrabold text-gray-900">Clinical Overview</h3>
              </div>
              
              {/* Patient Dropdown */}
              <div className="flex flex-col gap-1.5 relative">
                <label className="text-[13px] font-bold text-[#374151]">Patient Name / ID</label>
                <button 
                  onClick={() => setIsPatientDropdownOpen(!isPatientDropdownOpen)}
                  className="w-full flex items-center justify-between border border-gray-200 p-3 rounded-xl text-left bg-white text-[13.5px] font-medium text-gray-750 focus:outline-none focus:ring-1 focus:ring-[#061E8A] cursor-pointer"
                >
                  <span className={selectedPatient ? "text-gray-900" : "text-gray-400"}>
                    {selectedPatient || "Select a patient..."}
                  </span>
                  <ChevronDown size={16} className="text-gray-400" />
                </button>

                {isPatientDropdownOpen && (
                  <div className="absolute top-[75px] left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg z-50 overflow-hidden py-1 max-h-48 overflow-y-auto">
                    {dropdownPatients.map((pat) => (
                      <button
                        key={pat.pid}
                        onClick={() => {
                          setSelectedPatient(`${pat.name} (PID: #${pat.pid})`);
                          setIsPatientDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-gray-50 text-[13.5px] text-gray-700 font-medium transition-colors cursor-pointer"
                      >
                        {pat.name} (PID: #{pat.pid})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Diagnosis Details */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-bold text-[#374151]">Diagnosis / Condition Details</label>
                <textarea 
                  value={diagnosisText}
                  onChange={(e) => setDiagnosisText(e.target.value)}
                  placeholder="Detailed clinical diagnosis, injury history, and current physical constraints..."
                  className="w-full h-28 border border-gray-250/80 p-3 rounded-xl text-[13.5px] bg-[#F9FAFB] placeholder-gray-450 focus:outline-none focus:ring-1 focus:ring-[#061E8A] focus:bg-white resize-none"
                />
              </div>

              {/* Goal Pills and Input */}
              <div className="flex flex-col gap-2">
                <label className="text-[13px] font-bold text-[#374151]">Primary Treatment Goals</label>
                
                {/* Active Goal Tags */}
                <div className="flex flex-wrap gap-2 mb-1">
                  {goals.map((goal, idx) => (
                    <span 
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#EFF6FF] border border-[#DBEAFE] rounded-full text-[12.5px] font-bold text-[#1E40AF]"
                    >
                      {goal}
                      <button 
                        onClick={() => handleRemoveGoal(idx)}
                        className="hover:text-red-500 font-bold ml-0.5 outline-none cursor-pointer"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>

                {/* Custom goal input */}
                <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden focus-within:ring-1 focus-within:ring-[#061E8A] bg-white h-[44px]">
                  <input 
                    type="text"
                    value={customGoal}
                    onChange={(e) => setCustomGoal(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleAddGoal(e); }}
                    placeholder="Add custom goal and press enter..."
                    className="flex-1 px-3.5 text-[13.5px] bg-transparent outline-none text-gray-800 placeholder-gray-400"
                  />
                  <button 
                    onClick={handleAddGoal}
                    className="px-4 text-[13px] font-bold text-[#061E8A] hover:text-[#0A2BA8] border-l border-gray-100 h-full cursor-pointer bg-white outline-none"
                  >
                    Add
                  </button>
                </div>
              </div>

            </div>

            {/* Card 2: Therapy Parameters */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col gap-5">
              <div className="border-b border-gray-100 pb-3">
                <h3 className="text-[16px] font-extrabold text-gray-900">Therapy Parameters</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                
                {/* Therapy Type Dropdown */}
                <div className="flex flex-col gap-1.5 relative">
                  <label className="text-[13px] font-bold text-[#374151]">Therapy Type</label>
                  <button 
                    onClick={() => setIsTherapyDropdownOpen(!isTherapyDropdownOpen)}
                    className="w-full flex items-center justify-between border border-gray-200 p-3 rounded-xl text-left bg-white text-[13.5px] font-medium text-gray-750 focus:outline-none focus:ring-1 focus:ring-[#061E8A] cursor-pointer"
                  >
                    <span>{therapyType}</span>
                    <ChevronDown size={16} className="text-gray-400" />
                  </button>

                  {isTherapyDropdownOpen && (
                    <div className="absolute top-[75px] left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg z-50 overflow-hidden py-1">
                      {['Manual Therapy', 'Electrotherapy', 'Hydrotherapy', 'Exercise Therapy'].map((type) => (
                        <button
                          key={type}
                          onClick={() => {
                            setTherapyType(type);
                            setIsTherapyDropdownOpen(false);
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-gray-50 text-[13.5px] text-gray-700 font-medium transition-colors cursor-pointer"
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Session Frequency input */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-bold text-[#374151]">Session Frequency (Weekly)</label>
                  <input 
                    type="number"
                    value={frequency}
                    onChange={(e) => setFrequency(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full border border-gray-200 p-3 rounded-xl text-[13.5px] font-medium bg-[#F9FAFB] text-gray-800 focus:outline-none focus:ring-1 focus:ring-[#061E8A] focus:bg-white"
                  />
                </div>

              </div>
            </div>

          </div>

          {/* RIGHT SIDE FORM CONTROLS (lg:span-4) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* Card 1: Duration & Schedule */}
            <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2 text-[#061E8A]">
                <Calendar size={18} />
                <h3 className="text-[15px] font-extrabold text-gray-900 tracking-tight">
                  Duration & Schedule
                </h3>
              </div>
              
              <div className="flex flex-col gap-3.5 mt-2">
                
                {/* Start Date */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-extrabold text-gray-450 uppercase tracking-wide">Start Date</label>
                  <input 
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full border border-gray-200 p-2.5 rounded-lg text-[13px] text-gray-800 focus:outline-none focus:ring-1 focus:ring-[#061E8A]"
                  />
                </div>

                {/* End Date */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-extrabold text-gray-450 uppercase tracking-wide">End Date (Estimated)</label>
                  <input 
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full border border-gray-200 p-2.5 rounded-lg text-[13px] text-gray-800 focus:outline-none focus:ring-1 focus:ring-[#061E8A]"
                  />
                </div>

              </div>

              {/* Summary Stats Grid */}
              <div className="border-t border-b border-gray-100 py-3 mt-1.5 flex flex-col gap-2.5">
                <div className="flex justify-between items-center text-[13px] font-medium text-gray-500">
                  <span>Total Duration:</span>
                  <span className="font-extrabold text-gray-900">{weeks} Weeks</span>
                </div>
                <div className="flex justify-between items-center text-[13px] font-medium text-gray-500">
                  <span>Est. Sessions:</span>
                  <span className="font-extrabold text-gray-900">{sessions} Sessions</span>
                </div>
              </div>

              {/* Alert Info box */}
              <div className="bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl p-3.5 flex gap-2.5 items-start mt-1">
                <Info size={16} className="text-[#061E8A] shrink-0 mt-0.5" />
                <p className="text-[12px] text-[#1E40AF] font-medium leading-relaxed">
                  Plan will be reviewed automatically every 4 weeks to adjust based on patient progress metrics.
                </p>
              </div>

            </div>

            {/* Card 2: Guidelines and Image */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
              <img 
                src={therapyBenchImage} 
                alt="Therapy Guidelines" 
                className="w-full h-40 object-cover" 
              />
              <div className="p-5 flex flex-col gap-3 bg-[#F9FAFB]/50">
                <h4 className="font-extrabold text-[13.5px] text-gray-900">Reference Guidelines</h4>
                
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 text-[12.5px] text-gray-700 font-semibold">
                    <div className="w-[18px] h-[18px] rounded-full bg-blue-50 text-[#061E8A] border border-blue-100 flex items-center justify-center">
                      <Check size={11} className="stroke-[3]" />
                    </div>
                    <span>Standard ACL Protocol Rev. 4.2</span>
                  </div>
                  <div className="flex items-center gap-2 text-[12.5px] text-gray-700 font-semibold">
                    <div className="w-[18px] h-[18px] rounded-full bg-blue-50 text-[#061E8A] border border-blue-100 flex items-center justify-center">
                      <Check size={11} className="stroke-[3]" />
                    </div>
                    <span>FDA Compliance Guidelines</span>
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* ================= FOOTER ACTIONS ================= */}
        <div className="flex items-center justify-end gap-5 border-t border-gray-100 pt-6 mt-2">
          <button 
            onClick={() => setView('dashboard')}
            className="text-[13.5px] font-bold text-gray-500 hover:text-gray-700 outline-none cursor-pointer"
          >
            Cancel
          </button>
          
          <button 
            onClick={handleSavePlan}
            className="px-6 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-lg text-[13.5px] font-bold transition-colors shadow-md cursor-pointer outline-none"
          >
            Save Therapy Plan
          </button>
        </div>

      </div>
    );
  };

  // ─── RENDER METHOD: DASHBOARD VIEW ───
  if (view === 'create') {
    return renderCreatePlanForm();
  }

  if (view === 'exercise') {
    return renderExerciseView();
  }

  return (
    <div className="flex flex-col gap-6 pb-10">
      
      {/* ================= HEADER BLOCK ================= */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-gray-950 tracking-tight leading-tight">
            Therapy Plan Management
          </h1>
          <p className="text-gray-400 mt-1 text-[13.5px] font-semibold">
            Review and manage active rehabilitation schedules for your clinical roster.
          </p>
        </div>
        
        <button 
          onClick={() => setView('create')}
          className="flex items-center gap-1.5 px-6 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-lg text-[13.5px] font-bold transition-colors shadow-sm cursor-pointer outline-none shrink-0"
        >
          <Plus size={15} />
          Create New Plan
        </button>
      </div>

      {/* ================= METRICS ROW ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Active Patients */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 flex flex-col justify-between h-[125px] hover:shadow-sm transition-all duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#EAF6FF] text-[#061E8A] rounded-xl flex items-center justify-center border border-[#D9EAFD]">
              <Activity size={18} />
            </div>
            <span className="text-[13.5px] font-bold text-[#4B5563]">Active Patients</span>
          </div>
          <div className="flex items-center gap-2.5 mt-2">
            <span className="text-[28px] font-extrabold text-[#111827] leading-none">124</span>
            <span className="text-[11px] font-bold text-[#15803D] bg-[#DCFCE7] border border-[#BBF7D0] px-2.5 py-0.5 rounded-full">
              +12%
            </span>
          </div>
        </div>

        {/* Plans Completed */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 flex flex-col justify-between h-[125px] hover:shadow-sm transition-all duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#EAF6FF] text-[#061E8A] rounded-xl flex items-center justify-center border border-[#D9EAFD]">
              <CheckCircle size={18} />
            </div>
            <span className="text-[13.5px] font-bold text-[#4B5563]">Plans Completed</span>
          </div>
          <div className="flex items-center gap-2.5 mt-2">
            <span className="text-[28px] font-extrabold text-[#111827] leading-none">48</span>
            <span className="text-[11px] font-bold text-[#1D4ED8] bg-[#EFF6FF] border border-[#DBEAFE] px-2.5 py-0.5 rounded-full">
              This Month
            </span>
          </div>
        </div>

        {/* Avg. Progress Rate */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 flex flex-col justify-between h-[125px] hover:shadow-sm transition-all duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-50 text-gray-500 rounded-xl flex items-center justify-center border border-gray-200">
              <TrendingUp size={18} />
            </div>
            <span className="text-[13.5px] font-bold text-[#4B5563]">Avg. Progress Rate</span>
          </div>
          <div className="flex items-center gap-2.5 mt-2">
            <span className="text-[28px] font-extrabold text-[#111827] leading-none">76%</span>
            <span className="text-[11px] font-bold text-[#6B21A8] bg-[#F3E8FF] border border-[#E9D5FF] px-2.5 py-0.5 rounded-full">
              Optimum
            </span>
          </div>
        </div>

        {/* Pending Reviews */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 flex flex-col justify-between h-[125px] hover:shadow-sm transition-all duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#FEE2E2] text-red-500 rounded-xl flex items-center justify-center border border-[#FCA5A5]/30">
              <Calendar size={18} />
            </div>
            <span className="text-[13.5px] font-bold text-[#4B5563]">Pending Reviews</span>
          </div>
          <div className="flex items-center gap-2.5 mt-2">
            <span className="text-[28px] font-extrabold text-[#111827] leading-none">15</span>
            <span className="text-[11px] font-bold text-[#B91C1C] bg-[#FEE2E2] border border-[#FECACA] px-2.5 py-0.5 rounded-full">
              Urgent
            </span>
          </div>
        </div>

      </div>

      {/* ================= ROSTER TABLE ================= */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
        
        {/* Table Title and Actions */}
        <div className="p-5 px-6 flex justify-between items-center border-b border-gray-100 bg-white">
          <h3 className="text-[16px] font-extrabold text-gray-950 tracking-tight">
            Current Therapy Roster
          </h3>
          <div className="flex items-center gap-2 shrink-0">
            <button 
              onClick={() => Swal.fire('Filter', 'Opening program status filters...', 'info')}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 rounded-lg text-[12px] font-bold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer outline-none"
            >
              <SlidersHorizontal size={14} className="text-gray-400" />
              Filters
            </button>
            <button 
              onClick={() => Swal.fire('Sort', 'Sorting roster records by Date...', 'info')}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 rounded-lg text-[12px] font-bold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer outline-none"
            >
              <Calendar size={14} className="text-gray-400" />
              Sort by Date
            </button>
          </div>
        </div>

        {/* Table Body */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-gray-100 text-[#4B5563] text-[12.5px] font-bold">
                <th className="py-4 pl-6 pr-4 font-bold text-left">Patient Identity</th>
                <th className="py-4 px-4 font-bold text-left">Diagnosis</th>
                <th className="py-4 px-4 font-bold text-center">Plan Status</th>
                <th className="py-4 px-4 font-bold text-left">Last Session</th>
                <th className="py-4 px-4 font-bold text-center">Progress Track</th>
                <th className="py-4 pl-4 pr-6 font-bold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {currentPatients.map((p) => (
                <tr 
                  key={p.id} 
                  onClick={(e) => handleRowClick(p, e)}
                  className="text-[13.5px] text-gray-655 hover:bg-gray-50/50 transition-colors cursor-pointer"
                >
                  
                  {/* Patient Identity */}
                  <td className="py-4 pl-6 pr-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      {p.image ? (
                        <img src={p.image} alt={p.name} className="w-9 h-9 rounded-full object-cover shrink-0" />
                      ) : (
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-[12.5px] shrink-0 ${p.avatarBg}`}>
                          {p.initials}
                        </div>
                      )}
                      <div>
                        <div className="font-bold text-gray-900 text-[14px] leading-tight">{p.name}</div>
                        <div className="text-[11.5px] text-gray-400 font-medium mt-0.5 uppercase tracking-wide">PID: #{p.pid}</div>
                      </div>
                    </div>
                  </td>

                  {/* Diagnosis */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${p.bulletColor}`} />
                      <span className="font-semibold text-gray-800 text-[13.5px]">{p.diagnosis}</span>
                    </div>
                  </td>

                  {/* Plan Status */}
                  <td className="py-4 px-4 text-center whitespace-nowrap">
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-full tracking-wider inline-block uppercase border ${p.statusClass}`}>
                      {p.status}
                    </span>
                  </td>

                  {/* Last Session */}
                  <td className="py-4 px-4 whitespace-nowrap text-gray-600 font-medium text-[13px]">
                    {p.lastSession}
                  </td>

                  {/* Progress Track columns sparkline */}
                  <td className="py-4 px-4 text-center whitespace-nowrap">
                    <div className="inline-flex items-end gap-1 h-7">
                      {p.sparkHeights.map((h, index) => (
                        <div 
                          key={index} 
                          className={`w-[4.5px] rounded-full ${p.sparkColor}`} 
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                  </td>

                  {/* Action vertical trigger */}
                  <td className="py-4 pl-4 pr-6 text-center whitespace-nowrap animate-none">
                    <button 
                      onClick={() => handleActionMenu(p)}
                      className="text-gray-450 hover:text-gray-700 cursor-pointer outline-none p-1 rounded border border-transparent hover:bg-gray-100"
                    >
                      <MoreVertical size={16} />
                    </button>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Table Footer / Pagination */}
        <div className="p-4 px-6 border-t border-gray-100 bg-white flex items-center justify-between">
          <div className="text-[13px] text-gray-500 font-medium">
            Showing {(currentPage - 1) * mockItemsPerPage + 1} to {Math.min(currentPage * mockItemsPerPage, mockTotalPatients)} of {mockTotalPatients} patients
          </div>

          <div className="flex items-center gap-1.5">
            <button 
              onClick={handlePrevPage}
              disabled={currentPage === 1}
              className="w-8 h-8 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-55 disabled:opacity-40 flex items-center justify-center transition-colors outline-none cursor-pointer"
            >
              <ChevronLeft size={15} />
            </button>

            {getPageNumbers().map((page, idx) => {
              if (page === '...') {
                return (
                  <span key={`dots-${idx}`} className="w-8 h-8 flex items-center justify-center text-gray-400 text-xs font-semibold">
                    ...
                  </span>
                );
              }
              return (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors outline-none cursor-pointer
                    ${currentPage === page 
                      ? 'bg-[#061E8A] border border-[#061E8A] text-white shadow-sm' 
                      : 'border border-gray-200 text-gray-605 hover:bg-gray-50 bg-white'}`}
                >
                  {page}
                </button>
              );
            })}

            <button 
              onClick={handleNextPage}
              disabled={currentPage === totalPages}
              className="w-8 h-8 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-55 disabled:opacity-40 flex items-center justify-center transition-colors outline-none cursor-pointer"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

      </div>

      {/* ================= BOTTOM METRICS & ASSESSMENTS SECTION ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Adherence Insights & Recommendations (lg:span-8) */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-gray-200 flex flex-col md:flex-row justify-between gap-6">
          
          <div className="flex-1 flex flex-col justify-between gap-6">
            <div>
              <h3 className="text-[18px] font-extrabold text-gray-900 tracking-tight mb-2.5">
                Therapy Progress Insights
              </h3>
              <p className="text-gray-500 text-[13px] font-medium leading-relaxed">
                Patient adherence to home-based exercise modules has increased by 18% following the new mobile app rollout.
              </p>
            </div>
            
            <div className="flex flex-col gap-4 py-1">
              
              {/* Adherence Rate */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center text-[13px] font-bold text-gray-750">
                  <span className="text-[#374151]">Adherence Rate</span>
                  <span className="text-[#061E8A] font-extrabold">82%</span>
                </div>
                <div className="w-full bg-[#E5E7EB] h-2.5 rounded-full overflow-hidden">
                  <div className="bg-[#061E8A] h-full" style={{ width: '82%' }} />
                </div>
              </div>

              {/* Pain Reduction */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center text-[13px] font-bold text-gray-750">
                  <span className="text-[#374151]">Pain Reduction Avg.</span>
                  <span className="text-[#061E8A] font-extrabold">64%</span>
                </div>
                <div className="w-full bg-[#E5E7EB] h-2.5 rounded-full overflow-hidden">
                  <div className="bg-[#061E8A] h-full" style={{ width: '64%' }} />
                </div>
              </div>

            </div>
          </div>

          {/* Clinical Recommendation Card inside insights */}
          <div className="flex-1 bg-[#EFF6FF] border border-[#DBEAFE] rounded-2xl p-5 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-[#1E3A8A]">
                <Activity size={16} />
                <h4 className="font-extrabold text-[13.5px] tracking-tight">Clinical Recommendation</h4>
              </div>
              <p className="text-[12.5px] text-[#1E40AF] font-medium leading-relaxed">
                Consider reviewing current "Lower Back Pain" protocols. Recent data suggests adding hydrotherapy sessions could improve recovery times for acute cases by up to 3 session cycles.
              </p>
            </div>

            <button 
              onClick={handleViewResearch}
              className="text-[11.5px] font-black text-[#1E40AF] tracking-wider hover:underline text-left cursor-pointer outline-none flex items-center gap-1 mt-1 uppercase"
            >
              View Research Data &rarr;
            </button>
          </div>

        </div>

        {/* Upcoming Reviews Schedule (lg:span-4) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-gray-200 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-[16px] font-extrabold text-gray-900 tracking-tight border-b border-gray-100 pb-3">
              Upcoming Reviews
            </h3>

            <div className="flex flex-col gap-4 mt-4">
              
              {/* Review 1 */}
              <div className="flex items-center gap-3">
                {/* Date Box orange */}
                <div className="w-12 h-12 bg-[#FFF7ED] border border-[#FFEDD5] rounded-xl flex flex-col items-center justify-center shrink-0">
                  <span className="text-[8.5px] font-extrabold text-[#C2410C] tracking-wider uppercase leading-none">OCT</span>
                  <span className="text-[16px] font-extrabold text-[#C2410C] leading-none mt-0.5">26</span>
                </div>
                <div>
                  <h4 className="font-bold text-[13px] text-gray-950 leading-tight">David Miller - Progress Check</h4>
                  <p className="text-[11.5px] text-gray-400 font-semibold mt-0.5 uppercase tracking-wider">Knee Replacement • 10:00 AM</p>
                </div>
              </div>

              {/* Review 2 */}
              <div className="flex items-center gap-3">
                {/* Date Box blue */}
                <div className="w-12 h-12 bg-[#F0F9FF] border border-[#E0F2FE] rounded-xl flex flex-col items-center justify-center shrink-0">
                  <span className="text-[8.5px] font-extrabold text-[#0284C7] tracking-wider uppercase leading-none">OCT</span>
                  <span className="text-[16px] font-extrabold text-[#0284C7] leading-none mt-0.5">26</span>
                </div>
                <div>
                  <h4 className="font-bold text-[13px] text-gray-950 leading-tight">Sarah Lee - Final Assessment</h4>
                  <p className="text-[11.5px] text-gray-400 font-semibold mt-0.5 uppercase tracking-wider">Shoulder Impingement • 02:30 PM</p>
                </div>
              </div>

              {/* Review 3 */}
              <div className="flex items-center gap-3">
                {/* Date Box purple */}
                <div className="w-12 h-12 bg-[#FAF5FF] border border-[#F3E8FF] rounded-xl flex flex-col items-center justify-center shrink-0">
                  <span className="text-[8.5px] font-extrabold text-[#7E22CE] tracking-wider uppercase leading-none">OCT</span>
                  <span className="text-[16px] font-extrabold text-[#7E22CE] leading-none mt-0.5">27</span>
                </div>
                <div>
                  <h4 className="font-bold text-[13px] text-gray-950 leading-tight">James Wilson - Plan Update</h4>
                  <p className="text-[11.5px] text-gray-400 font-semibold mt-0.5 uppercase tracking-wider">Chronic Sciatica • 09:15 AM</p>
                </div>
              </div>

            </div>
          </div>

          <button 
            onClick={() => Swal.fire('Calendar', 'Redirecting to full reviews schedule calendar view...', 'info')}
            className="w-full border border-gray-250 hover:bg-gray-50 text-[#061E8A] py-2.5 rounded-xl font-bold text-[13px] transition-colors cursor-pointer outline-none text-center"
          >
            View Calendar
          </button>
        </div>

      </div>

    </div>
  );
};

export default Physiotherapy;
