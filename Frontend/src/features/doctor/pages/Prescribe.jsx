import React, { useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Edit3, Trash2 } from 'lucide-react';
import { patientData } from '../data/patients';

// ================= MOCK SERVER DATA =================
const MOCK_MEDICINES = [
  "D01 - Paracetamol",
  "D08 - Citrizine",
  "D12 - Amoxicillin",
  "D15 - Ibuprofen",
  "D19 - Metformin",
  "D22 - Omeprazole",
  "D30 - Atorvastatin"
];

const Prescribe = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const patient = patientData.find((p) => p.id === id);

  // Form States
  const [medicine, setMedicine] = useState('');
  const [quantity, setQuantity] = useState('');
  const [mealTime, setMealTime] = useState('After Meals');
  const [morning, setMorning] = useState('0');
  const [afternoon, setAfternoon] = useState('0');
  const [night, setNight] = useState('0');

  // Dropdown States for Medicine
  const [showDropdown, setShowDropdown] = useState(false);
  const [isMedicineSelected, setIsMedicineSelected] = useState(false);
  const dropdownRef = useRef(null);

  // List of added medicines
  const [prescriptions, setPrescriptions] = useState([
    { id: 'D01', name: 'Paracetamol', quantity: '20 Tablets', time: 'Before Meals', schedule: 'Morning 1, Afternoon 1, Night 1' },
    { id: 'D08', name: 'Citrizine', quantity: '14 Tablets', time: 'After Meals', schedule: 'Morning 1, Afternoon 0, Night 1' }
  ]);

  // Modal States
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Filter medicines
  const filteredMedicines = MOCK_MEDICINES.filter(med => 
    med.toLowerCase().includes(medicine.toLowerCase())
  );

  const handleAdd = () => {
    // 1. Validate Medicine Selection
    if (!isMedicineSelected) {
      if (medicine.trim() === '') {
        setErrorMessage("Please search and select a valid medicine.");
      } else {
        setErrorMessage("This medicine doesn't exist in the system. Please select a valid option.");
      }
      setShowErrorModal(true);
      return;
    }

    // 2. Validate Quantity
    if (!quantity.trim()) {
      setErrorMessage("Please enter a quantity before adding.");
      setShowErrorModal(true);
      return;
    }

    // Split "D19 - Metformin" into ID and Name for the table
    const [medId, ...medNameParts] = medicine.split(' - ');
    const medName = medNameParts.join(' - ');

    const newMed = {
      id: medId,
      name: medName,
      quantity: `${quantity} Tablets`,
      time: mealTime,
      schedule: `Morning ${morning}, Afternoon ${afternoon}, Night ${night}`
    };

    setPrescriptions([...prescriptions, newMed]);
    
    // Clear form
    setMedicine('');
    setIsMedicineSelected(false);
    setQuantity('');
    setMorning('0');
    setAfternoon('0');
    setNight('0');
  };

  const handleDelete = (indexToRemove) => {
    setPrescriptions(prescriptions.filter((_, index) => index !== indexToRemove));
  };

  const handleSend = () => {
    if (prescriptions.length === 0) {
      setErrorMessage("Please add at least one medicine to the prescription list before sending.");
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
          <span>Prescribe</span>
        </h1>

        {/* INPUT FORM SECTION */}
        <div className="shrink-0 grid grid-cols-2 gap-x-12 gap-y-6 pt-2">
          {/* Left Column */}
          <div className="flex flex-col gap-4">
            
            {/* MEDICINE SEARCH BAR WITH DROPDOWN */}
            <div className="flex items-center gap-4 relative" ref={dropdownRef}>
              {/* CHANGED: Increased width to 150px and added whitespace-nowrap */}
              <label className="w-[150px] whitespace-nowrap text-gray-700 text-[14px] font-medium shrink-0">Medicine Name or ID</label>
              <div className="relative flex-1">
                <input 
                  type="text" 
                  value={medicine} 
                  onChange={(e) => {
                    setMedicine(e.target.value);
                    setIsMedicineSelected(false);
                    setShowDropdown(true);
                  }} 
                  onFocus={() => setShowDropdown(true)}
                  onBlur={() => setShowDropdown(false)}
                  className="w-full bg-[#E3EBF3] rounded-md px-4 py-2.5 text-[14px] outline-none shadow-[inset_0_0_0_0.2px_#1D242E]" 
                  placeholder="e.g. D19" 
                />
                {/* Dropdown Menu */}
                {showDropdown && medicine && (
                  <ul className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-gray-100 max-h-48 overflow-y-auto z-50 py-2">
                    {filteredMedicines.length > 0 ? (
                      filteredMedicines.map((med, index) => (
                        <li 
                          key={index}
                          onMouseDown={(e) => {
                            e.preventDefault(); 
                            setMedicine(med);
                            setIsMedicineSelected(true); 
                            setShowDropdown(false);
                          }}
                          className="px-4 py-2 text-[13px] text-gray-700 hover:bg-gray-50 hover:text-[#4DA3D4] cursor-pointer transition-colors"
                        >
                          {med}
                        </li>
                      ))
                    ) : (
                      <li className="px-4 py-2 text-[13px] text-gray-400 italic">No medicine found</li>
                    )}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* CHANGED: Match the exact width of the label above so inputs align perfectly */}
              <label className="w-[150px] whitespace-nowrap text-gray-700 text-[14px] font-medium shrink-0">Quantity</label>
              <input type="text" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="flex-1 bg-[#E3EBF3] rounded-md px-4 py-2.5 text-[14px] outline-none shadow-[inset_0_0_0_0.2px_#1D242E]" placeholder="e.g. 16" />
            </div>
            
            <div className="flex items-center justify-center gap-8 mt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="meal" checked={mealTime === 'Before Meals'} onChange={() => setMealTime('Before Meals')} className="w-4 h-4 accent-gray-800" />
                <span className="text-[14px] text-gray-700 font-medium">Before Meals</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="meal" checked={mealTime === 'After Meals'} onChange={() => setMealTime('After Meals')} className="w-4 h-4 accent-gray-800" />
                <span className="text-[14px] text-gray-700 font-medium">After Meals</span>
              </label>
            </div>
          </div>

          {/* Right Column */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <label className="w-20 text-gray-700 text-[14px] font-medium shrink-0">Morning</label>
              <input type="text" value={morning} onChange={(e) => setMorning(e.target.value)} className="flex-1 bg-[#E3EBF3] rounded-md px-4 py-2.5 text-[14px] outline-none shadow-[inset_0_0_0_0.2px_#1D242E]" />
            </div>
            <div className="flex items-center gap-4">
              <label className="w-20 text-gray-700 text-[14px] font-medium shrink-0">Afternoon</label>
              <input type="text" value={afternoon} onChange={(e) => setAfternoon(e.target.value)} className="flex-1 bg-[#E3EBF3] rounded-md px-4 py-2.5 text-[14px] outline-none shadow-[inset_0_0_0_0.2px_#1D242E]" />
            </div>
            <div className="flex items-center gap-4">
              <label className="w-20 text-gray-700 text-[14px] font-medium shrink-0">Night</label>
              <input type="text" value={night} onChange={(e) => setNight(e.target.value)} className="flex-1 bg-[#E3EBF3] rounded-md px-4 py-2.5 text-[14px] outline-none shadow-[inset_0_0_0_0.2px_#1D242E]" />
            </div>
          </div>
        </div>

        {/* ADD BUTTON */}
        <div className="flex justify-end shrink-0">
          <button onClick={handleAdd} className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-12 py-2.5 rounded-lg font-bold text-[14px] transition-colors shadow-sm outline-none">
            Add
          </button>
        </div>

        {/* TABLE SECTION */}
        <div className="bg-white rounded-[2rem] p-4 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col flex-1 min-h-0">
          <div className="overflow-y-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-white">
                <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
                  <th className="py-4 px-6 rounded-l-xl whitespace-nowrap">Medicine ID</th>
                  <th className="py-4 px-6 whitespace-nowrap">Medicine Name</th>
                  <th className="py-4 px-6 whitespace-nowrap">Quantity</th>
                  <th className="py-4 px-6 whitespace-nowrap">Time</th>
                  <th className="py-4 px-6 whitespace-nowrap">Schedule</th>
                  <th className="py-4 px-6 text-center rounded-r-xl whitespace-nowrap">Activity</th>
                </tr>
              </thead>
              <tbody>
                {prescriptions.map((med, index) => (
                  <tr key={index} className="text-[13px] text-gray-600 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                    <td className="py-4 px-6 font-medium text-gray-800">{med.id}</td>
                    <td className="py-4 px-6">{med.name}</td>
                    <td className="py-4 px-6">{med.quantity}</td>
                    <td className="py-4 px-6">{med.time}</td>
                    <td className="py-4 px-6">{med.schedule}</td>
                    <td className="py-4 px-6 flex justify-center gap-3">
                      <button className="text-[#4DA3D4] hover:text-blue-600 transition-colors"><Edit3 size={16} strokeWidth={2.5}/></button>
                      <button onClick={() => handleDelete(index)} className="text-[#D84B4B] hover:text-red-700 transition-colors"><Trash2 size={16} strokeWidth={2.5}/></button>
                    </td>
                  </tr>
                ))}
                {prescriptions.length === 0 && (
                  <tr><td colSpan="6" className="text-center py-8 text-gray-400 italic">No medicines added yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          
          <div className="flex justify-end pt-4 mt-2 border-t border-gray-50 shrink-0">
            <button onClick={handleSend} className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-12 py-2.5 rounded-lg font-bold text-[14px] transition-colors shadow-sm outline-none">
              Send
            </button>
          </div>
        </div>
      </div>

      {/* MODALS */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center w-[450px] py-12 px-8 transform transition-all animate-in fade-in zoom-in duration-200">
            <h2 className="text-[#00C853] text-[32px] font-extrabold tracking-tight mb-2">Success!</h2>
            <p className="text-gray-500 text-[15px] mb-8 text-center leading-tight">Prescription sent to<br/>the pharmacy successfully</p>
            <button onClick={() => { setShowSuccessModal(false); setPrescriptions([]); navigate(`/patients/${id}`); }} className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none">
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

export default Prescribe;