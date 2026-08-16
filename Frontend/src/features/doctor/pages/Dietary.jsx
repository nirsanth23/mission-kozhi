import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, 
  FileText, 
  Download, 
  Printer, 
  X, 
  Calendar,
  SlidersHorizontal,
  MoreVertical,
  History,
  ArrowRight
} from 'lucide-react';
import Swal from '../utils/DoctorSwal';
import dietaryKitchenImg from '../../../assets/dietary_guidelines.png';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { getDoctorRoster } from '../api/inpatientApi';
import { getDoctorDietPlans, saveDietPlan } from '../api/dietaryApi';

const Dietary = () => {
  const navigate = useNavigate();

  // Kitchen Overview Metrics State
  const [metrics, setMetrics] = useState({
    totalDiets: 0,
    diabetic: 0,
    highRisk: 0,
    standard: 0
  });

  // Recent Plan History State
  const [plans, setPlans] = useState([]);
  const [activePatients, setActivePatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState(null);

  // Form Inputs State
  const [patientName, setPatientName] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [dietType, setDietType] = useState('Low-Sodium');
  const [duration, setDuration] = useState('7');
  const [effectiveDate, setEffectiveDate] = useState(() => {
    const today = new Date();
    return today.toLocaleDateString('en-US'); // MM/DD/YYYY default
  });
  const [instructions, setInstructions] = useState('');
  const [allergies, setAllergies] = useState(['Peanuts', 'Shellfish']);

  const loadData = async () => {
    try {
      setLoading(true);
      const profile = await getDoctorProfile();
      setDoctor(profile);
      const doctorCode = profile?.doctorCode || `D${String(profile?.id || '001').padStart(3, '0')}`;
      
      // Get roster active patients
      const roster = await getDoctorRoster(doctorCode);
      setActivePatients(roster?.active || []);
      
      // Get assigned diet plans
      const dietPlans = await getDoctorDietPlans(doctorCode);
      setPlans(dietPlans || []);
      
      // Calculate metrics based on real loaded plans
      let diabeticCount = 0;
      let highRiskCount = 0;
      let standardCount = 0;
      (dietPlans || []).forEach(plan => {
        const isDiabetic = plan.dietType === 'Diabetic (Standard)';
        const isHighRisk = plan.allergies?.split(',').length >= 3 || plan.dietType === 'Clear Liquid' || plan.status === 'High Priority';
        if (isDiabetic) diabeticCount++;
        else if (isHighRisk) highRiskCount++;
        else standardCount++;
      });
      setMetrics({
        totalDiets: dietPlans.length,
        diabetic: diabeticCount,
        highRisk: highRiskCount,
        standard: standardCount
      });
    } catch (err) {
      console.error('Failed to load dietary data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Remove Allergy Tag Handler
  const handleRemoveAllergy = (allergyToRemove) => {
    setAllergies(prev => prev.filter(a => a !== allergyToRemove));
  };

  // Add Allergy Tag Handler
  const handleAddAllergy = () => {
    Swal.fire({
      title: 'Add Allergy / Intolerance',
      input: 'text',
      inputPlaceholder: 'e.g. Gluten, Dairy, Soy',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      cancelButtonColor: '#718096',
      confirmButtonText: 'Add'
    }).then((result) => {
      if (result.isConfirmed && result.value.trim()) {
        const value = result.value.trim();
        if (allergies.includes(value)) {
          Swal.fire({
            title: 'Already Added',
            text: 'This allergy tag is already present in the list.',
            icon: 'info',
            confirmButtonColor: '#061E8A'
          });
          return;
        }
        setAllergies(prev => [...prev, value]);
      }
    });
  };

  // Form Submission Handler
  const handleAssignPlan = async (e) => {
    e.preventDefault();

    if (!patientName) {
      Swal.fire({
        title: 'Select Patient',
        text: 'Please select a patient before assigning a diet plan.',
        icon: 'warning',
        confirmButtonColor: '#061E8A'
      });
      return;
    }

    const durationDays = parseInt(duration);
    if (isNaN(durationDays) || durationDays <= 0) {
      Swal.fire({
        title: 'Invalid Duration',
        text: 'Duration must be a positive number of days.',
        icon: 'warning',
        confirmButtonColor: '#061E8A'
      });
      return;
    }

    const matchedPatient = activePatients.find(p => p.patientName === patientName);
    const patientIdVal = matchedPatient ? matchedPatient.patientId : selectedPatientId;

    try {
      const payload = {
        patientId: patientIdVal,
        patientName: patientName,
        dietType: dietType,
        duration: `${durationDays} Days`,
        effectiveDate: effectiveDate,
        instructions: instructions.trim() || `Specialized ${dietType} diet plan assigned`,
        allergies: allergies.join(', ')
      };

      await saveDietPlan(payload);

      Swal.fire({
        title: 'Diet Plan Assigned',
        text: `${dietType} plan successfully assigned to ${patientName}.`,
        icon: 'success',
        confirmButtonColor: '#061E8A'
      });

      // Reset Form fields
      setPatientName('');
      setSelectedPatientId('');
      setDietType('Low-Sodium');
      setDuration('7');
      setInstructions('');
      setAllergies(['Peanuts', 'Shellfish']);

      // Reload list and metrics
      loadData();
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: 'Assignment Failed',
        text: 'Could not assign diet plan. Please try again.',
        icon: 'error',
        confirmButtonColor: '#0A2BA8'
      });
    }
  };

  // View Details Handler (Navigates to detailed patient dietary view)
  const handleViewDetails = (plan) => {
    const cleanId = plan.patientId.replace('ID: ', '');
    navigate(`/doctor/dietary/${cleanId}`);
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-10">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">Dietary Management</h1>
          <p className="text-gray-400 mt-1 text-[13.5px] font-semibold">
            Assign and manage specialized meal plans for clinical care.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button 
            onClick={() => Swal.fire({
              title: 'Export PDF',
              text: 'Generating and downloading dietary list PDF report...',
              icon: 'info',
              confirmButtonColor: '#061E8A'
            })}
            className="flex items-center gap-1.5 px-6 py-2.5 border border-gray-250 bg-white hover:bg-gray-50 text-gray-750 font-bold text-[13.5px] rounded-lg transition-colors shadow-sm cursor-pointer outline-none shrink-0"
          >
            <Download size={14} />
            Export PDF
          </button>
          
          <button 
            onClick={() => Swal.fire({
              title: 'Print Menu',
              text: 'Opening print dialog for kitchen menu items...',
              icon: 'success',
              confirmButtonColor: '#061E8A'
            })}
            className="flex items-center gap-1.5 px-6 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-lg text-[13.5px] font-bold transition-colors shadow-sm cursor-pointer outline-none shrink-0"
          >
            <Printer size={14} />
            Print Menu
          </button>
        </div>
      </div>

      {/* TOP ROW: NEW DIET PLAN FORM & KITCHEN OVERVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* NEW DIET PLAN FORM CONTAINER (2/3 width) */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col gap-5">
          <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
            <span className="text-[#061E8A] shrink-0">
              <FileText size={20} />
            </span>
            <h2 className="text-base font-bold text-gray-900 tracking-tight">New Diet Plan</h2>
          </div>

          <form onSubmit={handleAssignPlan} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Patient Name Dropdown */}
              <div>
                <label className="text-[10px] uppercase font-bold tracking-widest text-gray-400 block mb-1.5">
                  Patient Name
                </label>
                <select 
                  value={patientName}
                  onChange={(e) => {
                    const selectedName = e.target.value;
                    setPatientName(selectedName);
                    const matched = activePatients.find(p => p.patientName === selectedName);
                    setSelectedPatientId(matched ? matched.patientId : '');
                  }}
                  className="w-full h-[40px] rounded-xl border border-gray-200 px-3.5 text-[13px] text-gray-800 outline-none focus:ring-1 focus:ring-[#061E8A]/30 focus:border-[#061E8A]/30 cursor-pointer font-medium"
                >
                  <option value="">Search for patient...</option>
                  {activePatients.map(p => (
                    <option key={p.id} value={p.patientName}>
                      {p.patientName} (ID: {p.patientId} • {p.ward})
                    </option>
                  ))}
                </select>
              </div>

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
                  <option value="Low-Sodium">Low-Sodium</option>
                  <option value="Diabetic (Standard)">Diabetic (Standard)</option>
                  <option value="Clear Liquid">Clear Liquid</option>
                  <option value="Soft Diet">Soft Diet</option>
                  <option value="Low-Cholesterol">Low-Cholesterol</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Duration (Days) */}
              <div>
                <label className="text-[10px] uppercase font-bold tracking-widest text-gray-400 block mb-1.5">
                  Duration (Days)
                </label>
                <input 
                  type="number" 
                  min="1"
                  max="90"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full h-[40px] rounded-xl border border-gray-200 px-4 text-[13px] text-gray-800 outline-none focus:ring-1 focus:ring-[#061E8A]/30 focus:border-[#061E8A]/30 font-medium"
                />
              </div>

              {/* Effective Date */}
              <div>
                <label className="text-[10px] uppercase font-bold tracking-widest text-gray-400 block mb-1.5">
                  Effective Date
                </label>
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="mm/dd/yyyy"
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                    className="w-full h-[40px] rounded-xl border border-gray-200 pl-4 pr-10 text-[13px] text-gray-800 outline-none focus:ring-1 focus:ring-[#061E8A]/30 focus:border-[#061E8A]/30 font-medium"
                  />
                  <Calendar size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Meal Instructions */}
            <div>
              <label className="text-[10px] uppercase font-bold tracking-widest text-gray-400 block mb-1.5">
                Meal Instructions
              </label>
              <textarea 
                rows="3"
                placeholder="e.g., No grapefruit, serve warm, small portions 5x daily..."
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full rounded-xl border border-gray-200 p-4 text-[13px] text-gray-800 placeholder-gray-400 outline-none focus:ring-1 focus:ring-[#061E8A]/30 focus:border-[#061E8A]/30 font-medium resize-none"
              />
            </div>

            {/* Allergies & Intolerances */}
            <div className="bg-[#EFF6FF]/40 rounded-xl p-4.5 border border-[#DBEAFE]/60 flex flex-col gap-2.5">
              <span className="text-[11px] font-bold text-[#061E8A] uppercase tracking-wider block">
                ⚠️ Allergies & Intolerances
              </span>
              <div className="flex flex-wrap gap-2 items-center">
                {allergies.map(allergy => (
                  <span 
                    key={allergy} 
                    className="bg-[#FFEBEB] border border-[#FED7D7] text-[#BA1A1A] font-bold text-[11px] px-2.5 py-1 rounded-full flex items-center gap-1.5 select-none shadow-xs"
                  >
                    {allergy}
                    <X 
                      size={12} 
                      onClick={() => handleRemoveAllergy(allergy)}
                      className="cursor-pointer hover:bg-[#FFD1D1] rounded-full p-0.5"
                    />
                  </span>
                ))}
                
                {/* Add Allergy Button */}
                <button 
                  type="button"
                  onClick={handleAddAllergy}
                  className="border border-dashed border-[#061E8A]/40 text-[#061E8A] hover:bg-[#061E8A]/5 font-bold text-[11px] px-3 py-1 rounded-full transition-colors cursor-pointer outline-none"
                >
                  + Add Allergy
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-55/60">
              <button 
                type="submit" 
                className="px-6 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-lg text-[13.5px] font-bold transition-colors shadow-md cursor-pointer outline-none"
              >
                Assign Plan
              </button>
              
              <button 
                type="button" 
                onClick={() => {
                  setPatientName('');
                  setDietType('Low-Sodium');
                  setDuration('7');
                  setInstructions('');
                  setAllergies(['Peanuts', 'Shellfish']);
                }}
                className="text-gray-400 hover:text-gray-600 font-bold text-[13.5px] cursor-pointer outline-none"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>

        {/* KITCHEN OVERVIEW & PHOTO CARD CONTAINER (1/3 width) */}
        <div className="lg:col-span-1 flex flex-col gap-6 justify-between">
          
          {/* Kitchen Overview Card */}
          <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between flex-1 min-h-[260px]">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3 mb-4">
              <h2 className="text-base font-extrabold text-gray-900 tracking-tight">Kitchen Overview</h2>
              <span className="bg-red-50 border border-red-100 text-[10px] text-[#BA1A1A] font-bold px-2 py-0.5 rounded-full flex items-center gap-1.5 uppercase tracking-wider shadow-xs shrink-0 select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-[#BA1A1A] animate-ping" />
                Live
              </span>
            </div>

            {/* Grid stats */}
            <div className="grid grid-cols-2 gap-4 flex-1">
              {/* Total Diets */}
              <div className="bg-[#F8FAFC] border border-gray-150 rounded-xl p-3.5 flex flex-col justify-between">
                <span className="text-[24px] font-black text-[#061E8A] leading-none">{metrics.totalDiets}</span>
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-gray-400 mt-2">Total Diets</span>
              </div>

              {/* Diabetic */}
              <div className="bg-[#F8FAFC] border border-gray-150 rounded-xl p-3.5 flex flex-col justify-between">
                <span className="text-[24px] font-black text-[#061E8A] leading-none">{metrics.diabetic}</span>
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-gray-400 mt-2">Diabetic</span>
              </div>

              {/* High Risk */}
              <div className="bg-[#FFF5F5] border border-[#FCA5A5] border-dashed rounded-xl p-3.5 flex flex-col justify-between">
                <span className="text-[24px] font-black text-[#BA1A1A] leading-none">{String(metrics.highRisk).padStart(2, '0')}</span>
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-gray-400 mt-2">High Risk</span>
              </div>

              {/* Standard */}
              <div className="bg-[#F8FAFC] border border-gray-150 rounded-xl p-3.5 flex flex-col justify-between">
                <span className="text-[24px] font-black text-[#061E8A] leading-none">{metrics.standard}</span>
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-gray-400 mt-2">Standard</span>
              </div>
            </div>

            {/* Prep Progress */}
            <div className="mt-4 pt-3 border-t border-gray-100">
              <div className="flex justify-between items-center text-[11px] font-bold text-gray-500 mb-1.5">
                <span>Preparation Progress</span>
                <span className="text-[#061E8A]">75%</span>
              </div>
              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                <div className="bg-[#061E8A] h-full rounded-full" style={{ width: '75%' }} />
              </div>
            </div>
          </div>

          {/* Photo Guidelines Card */}
          <div className="rounded-2xl h-[135px] relative overflow-hidden border border-gray-250/20 shadow-sm flex flex-col justify-end p-5">
            {/* Background image & gradient overlay */}
            <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${dietaryKitchenImg})` }} />
            <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-900/40 to-transparent" />

            {/* Content */}
            <div className="relative z-10 text-white">
              <p className="text-[12px] font-bold text-white/90 leading-snug italic">
                "Nutrition is the foundation of recovery." - Clinical Quality Guidelines 2024
              </p>
            </div>
          </div>

        </div>

      </div>

      {/* BOTTOM ROW: RECENT PLAN HISTORY TABLE */}
      <div className="bg-white rounded-[1.25rem] border border-gray-200 shadow-sm overflow-hidden flex flex-col p-6">
        
        {/* Table Title and Actions */}
        <div className="flex justify-between items-center mb-5">
          <div className="flex items-center gap-2.5">
            <span className="text-gray-500 shrink-0">
              <History size={20} className="text-gray-700" />
            </span>
            <h2 className="text-base font-bold text-gray-900 tracking-tight">Recent Plan History</h2>
          </div>

          <div className="flex items-center gap-2">
            <button className="h-[36px] w-[36px] flex items-center justify-center border border-gray-200 rounded-lg text-gray-400 bg-white hover:bg-gray-50 transition-colors shadow-xs shrink-0 cursor-pointer outline-none">
              <SlidersHorizontal size={15} />
            </button>
            <button className="h-[36px] w-[36px] flex items-center justify-center border border-gray-200 rounded-lg text-gray-400 bg-white hover:bg-gray-50 transition-colors shadow-xs shrink-0 cursor-pointer outline-none">
              <MoreVertical size={15} />
            </button>
          </div>
        </div>

        {/* History Table */}
        <div className="overflow-x-auto border border-gray-150 rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                <th className="py-4 px-6 font-semibold">Patient Details</th>
                <th className="py-4 px-6 font-semibold">Diet Type</th>
                <th className="py-4 px-6 font-semibold">Status</th>
                <th className="py-4 px-6 font-semibold">Instructions Snippet</th>
                <th className="py-4 px-6 font-semibold">Duration</th>
                <th className="py-4 px-6 font-semibold">Actions</th>
              </tr>
            </thead>
            
            <tbody className="divide-y divide-gray-100">
              {plans.length > 0 ? (
                plans.map((plan) => {
                  const initials = plan.patientName ? plan.patientName.split(' ').map(n => n[0]).join('').toUpperCase() : '??';
                  const isHighRisk = plan.allergies?.split(',').length >= 3 || plan.dietType === 'Clear Liquid' || plan.status === 'High Priority';
                  const statusClass = isHighRisk 
                    ? 'bg-[#FFF5F5] text-[#E53E3E] border-[#FED7D7]' 
                    : 'bg-[#EFF6FF] text-[#3182CE] border-[#BEE3F8]';
                  const matchedPatient = activePatients.find(p => p.patientId === plan.patientId);
                  const ward = matchedPatient ? matchedPatient.ward : 'Admitted';

                  return (
                    <tr 
                      key={plan.id} 
                      className="text-[13px] text-gray-600 hover:bg-gray-50/40 transition-colors"
                    >
                      {/* Patient Details */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-[12px] shrink-0 shadow-xs border border-gray-100 bg-[#EAF6FF] text-[#061E8A]">
                            {initials}
                          </div>
                          <div>
                            <div className="font-extrabold text-gray-950 text-[13.5px] tracking-tight">{plan.patientName}</div>
                            <div className="text-[11px] text-gray-400 font-bold mt-0.5">ID: #{plan.patientId} • {ward}</div>
                          </div>
                        </div>
                      </td>

                      {/* Diet Type */}
                      <td className="py-4 px-6 font-bold text-gray-900">{plan.dietType}</td>

                      {/* Status Badge */}
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-1 text-[10px] font-extrabold rounded-full tracking-wide inline-flex items-center uppercase ${statusClass}`}>
                          {plan.status || 'Active'}
                        </span>
                      </td>

                      {/* Instructions Snippet */}
                      <td className="py-4 px-6 font-medium text-gray-700 max-w-[240px] truncate">
                        {plan.instructions}
                      </td>

                      {/* Duration */}
                      <td className="py-4 px-6 font-bold text-gray-900">{plan.duration}</td>

                      {/* Actions Link */}
                      <td className="py-4 px-6">
                        <button 
                          onClick={() => handleViewDetails(plan)}
                          className="text-[#061E8A] hover:text-[#0A2BA8] font-black text-[12.5px] hover:underline cursor-pointer outline-none bg-transparent border-none"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="text-center py-12 text-gray-400 italic">
                    No assigned diet plans found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </div>

    </div>
  );
};

export default Dietary;
