import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ExternalLink, 
  CheckCircle, 
  TrendingUp, 
  Award, 
  ChevronLeft,
  Calendar,
  Eye
} from 'lucide-react';
import Swal from '../utils/DoctorSwal';
import nutritionalExcellenceImg from '../../../assets/nutritional_excellence.png';

const PatientDietaryDetail = () => {
  const { patientId } = useParams();
  const navigate = useNavigate();

  // ─── PATIENT MOCK REGISTRY ───
  const PATIENT_REGISTRY = {
    '10102345': {
      name: 'Meera Joshi',
      mrn: '10102345',
      age: '42Y',
      gender: 'FEMALE',
      avatar: 'https://randomuser.me/api/portraits/women/44.jpg',
      allergies: ['No known allergies'],
      allergiesClass: 'bg-red-50 text-red-700 border-red-150',
      allergiesDot: 'bg-red-500',
      intolerances: ['Lactose Intolerance'],
      intolerancesClass: 'bg-blue-50 text-blue-700 border-blue-150',
      intolerancesDot: 'bg-blue-500',
      specialInstructions: 'Monitor blood sugar levels daily. Include 30 minutes of brisk walk. Avoid citrus fruits before medication.',
      dietType: 'Diabetic Diet',
      startDate: '05/14/2024',
      endDate: '06/14/2024',
      instructionsLeft: [
        '3 balanced meals with 2 healthy snacks.',
        'Prefer whole grains, high fiber and low glycemic index foods.'
      ],
      instructionsRight: [
        'Avoid sugar, refined carbs and deep fried items.',
        'Drink 2.5-3 litres of water daily.'
      ],
      history: [
        { date: '12/04/2024', dietType: 'Diabetic Diet', assignedBy: 'Dr. Arjun Mehta', status: 'Completed' },
        { date: '15/02/2024', dietType: 'Diabetic Diet', assignedBy: 'Dr. Arjun Mehta', status: 'Completed' },
        { date: '01/12/2023', dietType: 'Low Carb Diet', assignedBy: 'Dr. Arjun Mehta', status: 'Completed' }
      ]
    },
    '4421-B': {
      name: 'John Doe',
      mrn: '10044212',
      age: '45Y',
      gender: 'MALE',
      avatar: 'https://randomuser.me/api/portraits/men/32.jpg',
      allergies: ['Peanuts'],
      allergiesClass: 'bg-red-50 text-red-700 border-red-150',
      allergiesDot: 'bg-red-500',
      intolerances: ['No known intolerances'],
      intolerancesClass: 'bg-gray-50 text-gray-500 border-gray-150',
      intolerancesDot: 'bg-gray-400',
      specialInstructions: 'Monitor blood pressure daily. Maintain high fiber food. Restrict sodium levels.',
      dietType: 'Diabetic (Standard)',
      startDate: '05/20/2024',
      endDate: '06/20/2024',
      instructionsLeft: [
        '3 low-sodium meals per day.',
        'Focus on lean proteins and fresh vegetables.'
      ],
      instructionsRight: [
        'Avoid canned food, processed meats, and added table salt.',
        'Limit caffeine intake to 1 cup daily.'
      ],
      history: [
        { date: '20/04/2024', dietType: 'Low-Sodium', assignedBy: 'Dr. Sarah Jenkins', status: 'Completed' }
      ]
    },
    '5590-A': {
      name: 'Sarah Miller',
      mrn: '10055901',
      age: '38Y',
      gender: 'FEMALE',
      avatar: 'https://randomuser.me/api/portraits/women/62.jpg',
      allergies: ['Shellfish'],
      allergiesClass: 'bg-red-50 text-red-700 border-red-150',
      allergiesDot: 'bg-red-500',
      intolerances: ['Gluten Intolerance'],
      intolerancesClass: 'bg-blue-50 text-blue-700 border-blue-150',
      intolerancesDot: 'bg-blue-500',
      specialInstructions: 'Keep hydrated, avoid heavy carbohydrates. Log meal digestions.',
      dietType: 'Low-Sodium',
      startDate: '05/22/2024',
      endDate: '05/29/2024',
      instructionsLeft: [
        'Light portions served 4x daily.',
        'Vegetarian clear broths and steamed greens.'
      ],
      instructionsRight: [
        'Avoid wheat products, bread, and pasta.',
        'Report abdominal bloating immediately.'
      ],
      history: [
        { date: '10/05/2024', dietType: 'Clear Liquid', assignedBy: 'Dr. Emily Smith', status: 'Completed' }
      ]
    },
    '1022-C': {
      name: 'Robert White',
      mrn: '10010223',
      age: '60Y',
      gender: 'MALE',
      avatar: 'https://randomuser.me/api/portraits/men/84.jpg',
      allergies: ['No known allergies'],
      allergiesClass: 'bg-gray-50 text-gray-500 border-gray-150',
      allergiesDot: 'bg-gray-400',
      intolerances: ['No known intolerances'],
      intolerancesClass: 'bg-gray-50 text-gray-500 border-gray-150',
      intolerancesDot: 'bg-gray-400',
      specialInstructions: 'Strict clear liquid diet. Monitor residual stomach volumes before feeding cycles.',
      dietType: 'Clear Liquid',
      startDate: '06/01/2024',
      endDate: '06/04/2024',
      instructionsLeft: [
        'Clear broth, plain gelatin, apple juice only.',
        'Feedings via small hourly sips.'
      ],
      instructionsRight: [
        'Absolutely no solid food or dairy products.',
        'Monitor gastric swelling.'
      ],
      history: [
        { date: '28/05/2024', dietType: 'NPO (Nil Per Os)', assignedBy: 'Dr. Michael Chen', status: 'Completed' }
      ]
    }
  };

  // Resolve current patient details (fallback to Meera Joshi)
  const patient = PATIENT_REGISTRY[patientId] || PATIENT_REGISTRY['10102345'];

  // Form State
  const [dietType, setDietType] = useState(patient.dietType);
  const [startDate, setStartDate] = useState(patient.startDate);
  const [endDate, setEndDate] = useState(patient.endDate);
  const [specialInstructions, setSpecialInstructions] = useState(patient.specialInstructions);

  const handleSaveDraft = () => {
    Swal.fire({
      title: 'Save Draft?',
      text: 'Do you want to save this diet plan configuration as a draft?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Save Draft'
    }).then(result => {
      if (result.isConfirmed) {
        Swal.fire({
          title: 'Draft Saved',
          text: 'Dietary plan configuration saved successfully.',
          icon: 'success',
          confirmButtonColor: '#061E8A'
        });
      }
    });
  };

  const handleAssignDiet = () => {
    Swal.fire({
      title: 'Assign Diet Plan?',
      text: `Authorize assignment of the ${dietType} plan to ${patient.name}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Assign Plan'
    }).then(result => {
      if (result.isConfirmed) {
        Swal.fire({
          title: 'Plan Assigned',
          text: `Specialized nutrition plan assigned and active for ${patient.name}.`,
          icon: 'success',
          confirmButtonColor: '#061E8A'
        }).then(() => {
          navigate('/doctor/dietary');
        });
      }
    });
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-20">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/doctor/dietary')}
            className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:text-[#061E8A] hover:bg-gray-50 cursor-pointer outline-none shrink-0"
          >
            <ChevronLeft size={16} />
          </button>
          <div>
            <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">Dietary Management</h1>
            <p className="text-gray-400 mt-1 text-[13.5px] font-semibold">
              Configure and assign personalized nutrition plans.
            </p>
          </div>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button 
            onClick={handleSaveDraft}
            className="flex items-center gap-1.5 px-6 py-2.5 border border-gray-250 bg-white hover:bg-gray-50 text-gray-750 font-bold text-[13.5px] rounded-lg transition-colors shadow-sm cursor-pointer outline-none shrink-0"
          >
            Save as Draft
          </button>
          
          <button 
            onClick={handleAssignDiet}
            className="flex items-center gap-1.5 px-6 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-lg text-[13.5px] font-bold transition-colors shadow-sm cursor-pointer outline-none shrink-0"
          >
            Assign Diet Plan
          </button>
        </div>
      </div>

      {/* DETAILED LAYOUT GRID (Left 1/3, Right 2/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: PATIENT PROFILE CARD & SPECIAL INSTRUCTIONS (1/3 width) */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          
          {/* Patient Card */}
          <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col gap-5 relative">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-4">
                <img 
                  src={patient.avatar} 
                  alt={patient.name} 
                  className="w-16 h-16 rounded-xl object-cover border border-gray-150"
                />
                <div>
                  <h3 className="text-base font-extrabold text-gray-950 tracking-tight leading-tight">
                    {patient.name}
                  </h3>
                  <p className="text-[12px] text-gray-400 font-bold mt-1">MRN: {patient.mrn}</p>
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="bg-[#EFF6FF] text-[#061E8A] text-[9.5px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider">
                      {patient.age}
                    </span>
                    <span className="bg-gray-100 text-gray-700 text-[9.5px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider">
                      {patient.gender}
                    </span>
                  </div>
                </div>
              </div>

              {/* External Link Icon */}
              <button 
                onClick={() => navigate(`/doctor/patients/${patientId || '1'}`)}
                className="w-8 h-8 rounded-lg text-gray-400 hover:text-[#061E8A] hover:bg-gray-50 flex items-center justify-center outline-none transition-colors cursor-pointer border border-gray-100"
              >
                <ExternalLink size={14} />
              </button>
            </div>

            <div className="border-t border-gray-100 pt-4 flex flex-col gap-3.5">
              {/* Allergies tag */}
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-gray-400 block mb-1.5">
                  Allergies
                </span>
                <div className="flex flex-wrap gap-2">
                  {patient.allergies.map((allergy, i) => (
                    <span 
                      key={i} 
                      className={`px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-2 border select-none ${patient.allergiesClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${patient.allergiesDot}`} />
                      {allergy}
                    </span>
                  ))}
                </div>
              </div>

              {/* Food Intolerance tag */}
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-gray-400 block mb-1.5">
                  Food Intolerance
                </span>
                <div className="flex flex-wrap gap-2">
                  {patient.intolerances.map((intolerance, i) => (
                    <span 
                      key={i} 
                      className={`px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-2 border select-none ${patient.intolerancesClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${patient.intolerancesDot}`} />
                      {intolerance}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Special Instructions Card */}
          <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
            <h4 className="text-[14px] font-bold text-gray-900 tracking-tight">Special Instructions</h4>
            <div className="bg-[#EFF6FF]/40 border border-[#DBEAFE]/70 rounded-xl p-4">
              <textarea 
                rows="4"
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                className="w-full bg-transparent text-[13px] text-gray-700 font-medium leading-relaxed outline-none resize-none border-none p-0 focus:ring-0"
              />
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: DIET PLAN ASSIGNMENT & DIET HISTORY (2/3 width) */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* Diet Plan Assignment */}
          <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col gap-5">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-gray-900 tracking-tight">Diet Plan Assignment</h3>
              <span className="bg-[#EAF6FF] text-[#061E8A] border border-blue-100 text-[9px] font-extrabold px-2.5 py-0.5 rounded-md tracking-wider uppercase">
                New Assignment
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Diet Type */}
              <div>
                <label className="text-[10px] uppercase font-bold tracking-widest text-gray-400 block mb-1.5">
                  Diet Type
                </label>
                <select 
                  value={dietType}
                  onChange={(e) => setDietType(e.target.value)}
                  className="w-full h-[40px] rounded-xl border border-gray-200 px-3.5 text-[13px] text-gray-800 outline-none focus:ring-1 focus:ring-[#061E8A]/30 focus:border-[#061E8A]/30 cursor-pointer font-medium"
                >
                  <option value="Diabetic Diet">Diabetic Diet</option>
                  <option value="Low Carb Diet">Low Carb Diet</option>
                  <option value="Low-Sodium">Low-Sodium</option>
                  <option value="Clear Liquid">Clear Liquid</option>
                  <option value="Soft Diet">Soft Diet</option>
                </select>
              </div>

              {/* Start Date */}
              <div>
                <label className="text-[10px] uppercase font-bold tracking-widest text-gray-400 block mb-1.5">
                  Plan Start Date
                </label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full h-[40px] rounded-xl border border-gray-200 pl-4 pr-10 text-[13px] text-gray-800 outline-none focus:ring-1 focus:ring-[#061E8A]/30 font-medium"
                  />
                  <Calendar size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* End Date */}
              <div>
                <label className="text-[10px] uppercase font-bold tracking-widest text-gray-400 block mb-1.5">
                  Plan End Date
                </label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full h-[40px] rounded-xl border border-gray-200 pl-4 pr-10 text-[13px] text-gray-800 outline-none focus:ring-1 focus:ring-[#061E8A]/30 font-medium"
                  />
                  <Calendar size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Meal Instructions Grid (Two boxes side by side) */}
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-gray-400 block mb-2">
                Meal Instructions
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left Card */}
                <div className="bg-[#EFF6FF]/30 border border-[#DBEAFE]/40 rounded-xl p-4.5 flex flex-col gap-3 text-[13px] text-gray-700 font-medium">
                  {patient.instructionsLeft.map((inst, i) => (
                    <div key={i} className="flex gap-2.5 items-start">
                      <CheckCircle size={15} className="text-[#061E8A] shrink-0 mt-0.5" />
                      <span>{inst}</span>
                    </div>
                  ))}
                </div>
                {/* Right Card */}
                <div className="bg-[#EFF6FF]/30 border border-[#DBEAFE]/40 rounded-xl p-4.5 flex flex-col gap-3 text-[13px] text-gray-700 font-medium">
                  {patient.instructionsRight.map((inst, i) => (
                    <div key={i} className="flex gap-2.5 items-start">
                      <CheckCircle size={15} className="text-[#061E8A] shrink-0 mt-0.5" />
                      <span>{inst}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Diet History Section */}
          <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
            <div className="flex justify-between items-center mb-1">
              <h3 className="text-base font-bold text-gray-900 tracking-tight">Diet History</h3>
              <button 
                onClick={() => Swal.fire({
                  title: 'Diet History Archive',
                  text: 'Opening complete patient dietary record log...',
                  icon: 'info',
                  confirmButtonColor: '#061E8A'
                })}
                className="text-[#061E8A] hover:text-[#0A2BA8] font-bold text-[13.5px] hover:underline cursor-pointer outline-none bg-transparent border-none"
              >
                View Full History
              </button>
            </div>

            {/* Table logs */}
            <div className="overflow-x-auto border border-gray-150 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-3 px-5 font-semibold">Date</th>
                    <th className="py-3 px-5 font-semibold">Diet Type</th>
                    <th className="py-3 px-5 font-semibold">Assigned By</th>
                    <th className="py-3 px-5 font-semibold">Status</th>
                    <th className="py-3 px-5 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {patient.history.map((hist, i) => (
                    <tr key={i} className="text-[13px] text-gray-600 hover:bg-gray-50/40 transition-colors">
                      <td className="py-3.5 px-5 font-bold text-gray-900">{hist.date}</td>
                      <td className="py-3.5 px-5 font-medium text-gray-900">{hist.dietType}</td>
                      <td className="py-3.5 px-5 font-semibold text-gray-700">{hist.assignedBy}</td>
                      <td className="py-3.5 px-5">
                        <span className="bg-green-50 text-green-700 border border-green-150 text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                          {hist.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        <button 
                          onClick={() => Swal.fire({
                            title: `Record Details: ${hist.date}`,
                            html: `<div class="text-left text-xs"><p><strong>Diet Type:</strong> ${hist.dietType}</p><p><strong>Clinician:</strong> ${hist.assignedBy}</p><p><strong>Status:</strong> ${hist.status}</p></div>`,
                            icon: 'info',
                            confirmButtonColor: '#061E8A'
                          })}
                          className="w-7 h-7 rounded-lg border border-gray-150 flex items-center justify-center text-gray-400 hover:text-[#061E8A] hover:bg-gray-50 transition-colors outline-none cursor-pointer"
                        >
                          <Eye size={13.5} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>

      </div>

      {/* BOTTOM NUTRITIONAL EXCELLENCE BANNER */}
      <div className="rounded-[1.25rem] h-[195px] relative overflow-hidden border border-gray-250/20 shadow-sm flex items-center justify-between p-8">
        {/* Background image & gradient overlay */}
        <div 
          className="absolute inset-0 bg-cover bg-center" 
          style={{ backgroundImage: `url(${nutritionalExcellenceImg})` }} 
        />
        <div className="absolute inset-0 bg-gradient-to-r from-gray-950 via-gray-950/80 to-transparent" />

        {/* Left side text info */}
        <div className="relative z-10 text-white max-w-[500px] flex flex-col gap-3.5">
          <div>
            <h2 className="text-[20px] font-extrabold tracking-tight">Nutritional Excellence</h2>
            <p className="text-[13px] text-white/75 font-medium leading-relaxed mt-1.5">
              "Food is the most powerful medicine when managed with precision and care."
            </p>
          </div>

          <div className="flex items-center gap-4">
            <span className="bg-[#EAF6FF]/10 text-white border border-[#EAF6FF]/20 text-[10px] font-extrabold px-3 py-1 rounded-full tracking-wider uppercase inline-flex items-center gap-1.5 shadow-sm select-none">
              <TrendingUp size={12} className="text-[#3182CE]" />
              Metabolic Focus
            </span>
            <span className="bg-[#EAF6FF]/10 text-white border border-[#EAF6FF]/20 text-[10px] font-extrabold px-3 py-1 rounded-full tracking-wider uppercase inline-flex items-center gap-1.5 shadow-sm select-none">
              <Award size={12} className="text-amber-500" />
              Evidence Based
            </span>
          </div>
        </div>
      </div>

      {/* FOOTER BAR (Discard Changes, Save All Settings) */}
      <div className="border-t border-gray-200 bg-white p-5 px-6 flex justify-end items-center gap-3 rounded-xl shadow-xs mt-3">
        <button 
          onClick={() => {
            setDietType(patient.dietType);
            setStartDate(patient.startDate);
            setEndDate(patient.endDate);
            setSpecialInstructions(patient.specialInstructions);
            Swal.fire({
              toast: true,
              position: 'top-end',
              showConfirmButton: false,
              timer: 2000,
              icon: 'info',
              title: 'Changes Discarded'
            });
          }}
          className="px-6 py-2.5 border border-gray-250 bg-white hover:bg-gray-50 text-gray-700 font-bold text-[13.5px] rounded-lg transition-colors shadow-xs cursor-pointer outline-none"
        >
          Discard Changes
        </button>
        
        <button 
          onClick={() => {
            Swal.fire({
              title: 'Settings Saved',
              text: 'All dietary changes and settings updated successfully.',
              icon: 'success',
              confirmButtonColor: '#061E8A'
            }).then(() => {
              navigate('/doctor/dietary');
            });
          }}
          className="px-6 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-lg text-[13.5px] font-bold transition-colors shadow-sm cursor-pointer outline-none"
        >
          Save All Settings
        </button>
      </div>

    </div>
  );
};

export default PatientDietaryDetail;
