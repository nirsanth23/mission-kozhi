import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ChevronLeft, 
  Download, 
  Share2, 
  CheckCircle2, 
  AlertCircle, 
  Calendar, 
  Droplet, 
  Sparkles, 
  TrendingDown, 
  TrendingUp, 
  Check 
} from 'lucide-react';
import Swal from '../utils/DoctorSwal';

// ─── Complete Mock Data Registry for 12 Requests (3 Pages of 4 Items) ───
const ALL_TEST_REQUESTS = [
  // Page 1
  {
    id: 'PAT-9921',
    name: 'Robert Henderson',
    image: 'https://randomuser.me/api/portraits/men/32.jpg',
    testName: 'Full Blood Count',
    dept: 'Hematology',
    ref: 'HMS-21',
    date: 'Oct 24, 2023',
    time: '09:42 AM',
    status: 'Urgent',
    statusClass: 'bg-[#FFF1F1] text-[#EF4444] border-[#FECACA]',
    action: 'Review'
  },
  {
    id: 'PAT-8812',
    name: 'Elena Rodriguez',
    image: 'https://randomuser.me/api/portraits/women/44.jpg',
    testName: 'MRI Lumbar Spine',
    dept: 'Radiology',
    ref: 'RAD-X1',
    date: 'Oct 24, 2023',
    time: '10:15 AM',
    status: 'Processing',
    statusClass: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]',
    action: 'Review'
  },
  {
    id: 'PAT-7651',
    name: 'Thomas Muller',
    image: 'https://randomuser.me/api/portraits/men/62.jpg',
    testName: 'Lipid Panel',
    dept: 'Biochemistry',
    ref: 'LFT-05',
    date: 'Oct 23, 2023',
    time: '04:30 PM',
    status: 'Pending',
    statusClass: 'bg-gray-50 text-gray-550 border-gray-250/50',
    action: 'Review'
  },
  {
    id: 'PAT-4432',
    name: 'Sarah Williams',
    initials: 'SW',
    avatarBg: 'bg-[#EAF6FF] text-[#061E8A]',
    testName: 'Chest X-Ray (PA/Lateral)',
    dept: 'Radiology',
    ref: 'RAD-X9',
    date: 'Oct 23, 2023',
    time: '02:12 PM',
    status: 'Completed',
    statusClass: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
    hasDot: true,
    action: 'Review'
  },
  // Page 2
  {
    id: 'PAT-3321',
    name: 'Johnathan Davis',
    image: 'https://randomuser.me/api/portraits/men/65.jpg',
    testName: 'Lipid Panel Screen',
    dept: 'Biochemistry',
    ref: 'LFT-05',
    date: 'Oct 22, 2023',
    time: '11:30 AM',
    status: 'Urgent',
    statusClass: 'bg-[#FFF1F1] text-[#EF4444] border-[#FECACA]',
    action: 'Review'
  },
  {
    id: 'PAT-2144',
    name: 'Emily Martinez',
    image: 'https://randomuser.me/api/portraits/women/22.jpg',
    testName: 'CT Chest Scan',
    dept: 'Radiology',
    ref: 'RAD-X5',
    date: 'Oct 22, 2023',
    time: '10:15 AM',
    status: 'Processing',
    statusClass: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]',
    action: 'Review'
  },
  {
    id: 'PAT-1109',
    name: 'Robert Brown',
    image: 'https://randomuser.me/api/portraits/men/25.jpg',
    testName: 'Thyroid Panel (TSH)',
    dept: 'Metabolic',
    ref: 'BLC-02',
    date: 'Oct 22, 2023',
    time: '08:30 AM',
    status: 'Completed',
    statusClass: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
    hasDot: true,
    action: 'Review'
  },
  {
    id: 'PAT-4081',
    name: 'Priya Sharma',
    image: 'https://randomuser.me/api/portraits/women/28.jpg',
    testName: 'Renal Function Test',
    dept: 'Biochemistry',
    ref: 'LFT-09',
    date: 'Oct 21, 2023',
    time: '05:00 PM',
    status: 'Completed',
    statusClass: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
    hasDot: true,
    action: 'Review'
  },
  // Page 3
  {
    id: 'PAT-5002',
    name: 'Ramesh Patel',
    image: 'https://randomuser.me/api/portraits/men/82.jpg',
    testName: 'Blood Culture & Sens.',
    dept: 'Microbiology',
    ref: 'MC-11',
    date: 'Oct 21, 2023',
    time: '03:45 PM',
    status: 'Pending',
    statusClass: 'bg-gray-50 text-gray-550 border-gray-250/50',
    action: 'Review'
  },
  {
    id: 'PAT-7781',
    name: 'Anna Volkov',
    image: 'https://randomuser.me/api/portraits/women/35.jpg',
    testName: 'Urinalysis Routine',
    dept: 'Hematology',
    ref: 'HMS-04',
    date: 'Oct 21, 2023',
    time: '11:00 AM',
    status: 'Pending',
    statusClass: 'bg-gray-50 text-gray-550 border-gray-250/50',
    action: 'Review'
  },
  {
    id: 'PAT-8890',
    name: 'Samuel Nelson',
    image: 'https://randomuser.me/api/portraits/men/84.jpg',
    testName: 'Coagulation Profile',
    dept: 'Hematology',
    ref: 'HMS-18',
    date: 'Oct 20, 2023',
    time: '02:15 PM',
    status: 'Completed',
    statusClass: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
    hasDot: true,
    action: 'Review'
  },
  {
    id: 'PAT-6543',
    name: 'Sarah Rodriguez',
    image: 'https://randomuser.me/api/portraits/women/86.jpg',
    testName: 'Abdominal Ultrasound',
    dept: 'Radiology',
    ref: 'RAD-X9',
    date: 'Oct 20, 2023',
    time: '10:00 AM',
    status: 'Completed',
    statusClass: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
    hasDot: true,
    action: 'Review'
  }
];

// Patient Profiles Lookup Map
const PATIENT_PROFILES = {
  'PAT-9921': { age: 68, gender: 'Male', bloodType: 'O+', dob: '04 Jul 1957', requestDate: 'Oct 24, 2023 - 09:15 AM', labId: 'LAB-DX-772910', specimen: 'Venous Blood' },
  'PAT-8812': { age: 32, gender: 'Female', bloodType: 'A-', dob: '18 Sep 1993', requestDate: 'Oct 24, 2023 - 10:15 AM', labId: 'LAB-DX-881242', specimen: 'Venous Blood' },
  'PAT-7651': { age: 62, gender: 'Male', bloodType: 'B+', dob: '12 Jan 1964', requestDate: 'Oct 23, 2023 - 04:30 PM', labId: 'LAB-DX-765123', specimen: 'Serum' },
  'PAT-4432': { age: 29, gender: 'Female', bloodType: 'AB+', dob: '30 Jun 1996', requestDate: 'Oct 23, 2023 - 02:12 PM', labId: 'LAB-DX-443290', specimen: 'Venous Blood' },
  'PAT-3321': { age: 65, gender: 'Male', bloodType: 'O+', dob: '22 Feb 1961', requestDate: 'Oct 22, 2023 - 11:30 AM', labId: 'LAB-DX-332198', specimen: 'Serum' },
  'PAT-2144': { age: 22, gender: 'Female', bloodType: 'O-', dob: '05 Dec 2003', requestDate: 'Oct 22, 2023 - 10:15 AM', labId: 'LAB-DX-214412', specimen: 'Venous Blood' },
  'PAT-1109': { age: 25, gender: 'Male', bloodType: 'A+', dob: '11 Nov 2000', requestDate: 'Oct 22, 2023 - 08:30 AM', labId: 'LAB-DX-110923', specimen: 'Venous Blood' },
  'PAT-4081': { age: 28, gender: 'Female', bloodType: 'B-', dob: '14 Aug 1997', requestDate: 'Oct 21, 2023 - 05:00 PM', labId: 'LAB-DX-408134', specimen: 'Serum' },
  'PAT-5002': { age: 82, gender: 'Male', bloodType: 'AB-', dob: '09 Oct 1943', requestDate: 'Oct 21, 2023 - 03:45 PM', labId: 'LAB-DX-500245', specimen: 'Whole Blood' },
  'PAT-7781': { age: 35, gender: 'Female', bloodType: 'O+', dob: '30 Jun 1990', requestDate: 'Oct 21, 2023 - 11:00 AM', labId: 'LAB-DX-778156', specimen: 'Urine' },
  'PAT-8890': { age: 84, gender: 'Male', bloodType: 'A-', dob: '15 May 1941', requestDate: 'Oct 20, 2023 - 02:15 PM', labId: 'LAB-DX-889067', specimen: 'Plasma' },
  'PAT-6543': { age: 86, gender: 'Female', bloodType: 'B+', dob: '22 Feb 1939', requestDate: 'Oct 20, 2023 - 10:00 AM', labId: 'LAB-DX-654378', specimen: 'Venous Blood' }
};

// Historical Records Dataset
const HISTORICAL_RECORDS = [
  {
    id: 1,
    type: 'ROUTINE',
    typeClass: 'bg-blue-50 text-blue-600 border-blue-100',
    date: 'Sep 12, 2023',
    title: 'Lipid Panel & Glucose',
    desc: 'Normal findings across all parameters. Glucose slightly elevated (102 mg/dL).'
  },
  {
    id: 2,
    type: 'SPECIALTY',
    typeClass: 'bg-purple-50 text-purple-600 border-purple-100',
    date: 'Jun 05, 2023',
    title: 'Thyroid Function (TSH/T4)',
    desc: 'TSH within optimal range. No further action required.'
  },
  {
    id: 3,
    type: 'FOLLOW-UP',
    typeClass: 'bg-amber-50 text-amber-600 border-amber-100',
    date: 'Jan 20, 2023',
    title: 'Comprehensive Metabolic Panel',
    desc: 'Elevated ALT/AST levels. Follow-up lifestyle advice provided.'
  }
];

// 12 Months Hb Trend Data
const HB_TREND_DATA = [
  { month: 'Jan 23', value: 14.2 },
  { month: 'Feb', value: 14.5 },
  { month: 'Mar', value: 14.8 },
  { month: 'Apr', value: 14.1 },
  { month: 'May', value: 14.6 },
  { month: 'Jun', value: 13.9 },
  { month: 'Jul', value: 14.3 },
  { month: 'Aug', value: 13.8 },
  { month: 'Sep', value: 14.0 },
  { month: 'Oct', value: 13.2 },
  { month: 'Nov', value: 12.8 },
  { month: 'Current', value: 11.2, isCurrent: true }
];

// Cholesterol Trend
const CHOL_TREND_DATA = [
  { month: 'Jan 23', value: 202 },
  { month: 'Feb', value: 210 },
  { month: 'Mar', value: 205 },
  { month: 'Apr', value: 215 },
  { month: 'May', value: 220 },
  { month: 'Jun', value: 218 },
  { month: 'Jul', value: 224 },
  { month: 'Aug', value: 228 },
  { month: 'Sep', value: 231 },
  { month: 'Oct', value: 233 },
  { month: 'Nov', value: 234 },
  { month: 'Current', value: 235, isCurrent: true }
];

// Diagnostic Category Map Builder
const getDiagnosisDetails = (category, testName) => {
  const c = category.toLowerCase();
  
  if (c === 'radiology') {
    return {
      alertText: `Structural integrity remains baseline, however, standard anomalies are highlighted in ${testName} analysis. Recommend diagnostic review.`,
      notesText: `"Findings indicate standard structural and positional parameters. No acute fracture or immediate traumatic tissue compression identified."`,
      biomarkers: [
        { param: 'Structural Integrity', val: 'Intact', ref: 'Intact / Normal', status: 'NORMAL', statusClass: 'bg-green-50 text-green-600 border-green-150', isRedVal: false, trend: 'flat' },
        { param: 'Soft Tissue Definition', val: 'Clear', ref: 'Clear / Intact', status: 'NORMAL', statusClass: 'bg-green-50 text-green-600 border-green-150', isRedVal: false, trend: 'flat' },
        { param: 'Fluid Accumulation', val: 'None Detected', ref: 'Negative', status: 'NORMAL', statusClass: 'bg-green-50 text-green-600 border-green-150', isRedVal: false, trend: 'flat' },
        { param: 'Anatomical Alignment', val: 'Mild Deviation', ref: 'Normal Alignment', status: 'HIGH', statusClass: 'bg-[#FFFBEB] text-[#D97706] border-amber-100', isRedVal: false, trend: 'down' }
      ],
      trendTitle: 'Stability Trend (12 Months)',
      trendData: HB_TREND_DATA, // fallback to FBC stability
      trendValLabel: 'Stability'
    };
  } else if (c === 'biochemistry') {
    return {
      alertText: 'Elevated LDL cholesterol and total cholesterol levels. High cardiovascular risk profile identified by lipid panel metrics.',
      notesText: `"Nutritional consultation and cardiovascular risk management plan advised. Recommend follow-up lipid screening in 8 weeks."`,
      biomarkers: [
        { param: 'Total Cholesterol', val: '235 mg/dL', ref: '< 200 mg/dL', status: 'HIGH', statusClass: 'bg-[#FFFBEB] text-[#D97706] border-amber-100', isRedVal: false, trend: 'up' },
        { param: 'HDL Cholesterol', val: '42 mg/dL', ref: '> 50 mg/dL', status: 'LOW FLAG', statusClass: 'bg-red-50 text-red-650 border border-red-100', isRedVal: true, trend: 'down' },
        { param: 'LDL Cholesterol', val: '158 mg/dL', ref: '< 100 mg/dL', status: 'HIGH', statusClass: 'bg-[#FFFBEB] text-[#D97706] border-amber-100', isRedVal: false, trend: 'up' },
        { param: 'Triglycerides', val: '175 mg/dL', ref: '< 150 mg/dL', status: 'HIGH', statusClass: 'bg-[#FFFBEB] text-[#D97706] border-amber-100', isRedVal: false, trend: 'up' }
      ],
      trendTitle: 'Cholesterol Trend (12 Months)',
      trendData: CHOL_TREND_DATA,
      trendValLabel: 'Chol'
    };
  } else if (c === 'metabolic') {
    return {
      alertText: 'TSH levels are mildly elevated, indicating potential subclinical hypothyroidism. Free T3 and T4 levels remain within normal limits.',
      notesText: `"Consider autoantibody checking (TPO) if fatigue symptoms persist. Recommend repeat metabolic panel screening in 3 months."`,
      biomarkers: [
        { param: 'TSH', val: '5.4 µIU/mL', ref: '0.4 - 4.5 µIU/mL', status: 'HIGH', statusClass: 'bg-[#FFFBEB] text-[#D97706] border-amber-100', isRedVal: false, trend: 'up' },
        { param: 'Free T4', val: '0.9 ng/dL', ref: '0.8 - 1.8 ng/dL', status: 'NORMAL', statusClass: 'bg-green-50 text-green-600 border-green-150', isRedVal: false, trend: 'down' },
        { param: 'Free T3', val: '2.4 pg/mL', ref: '2.3 - 4.2 pg/mL', status: 'NORMAL', statusClass: 'bg-green-50 text-green-600 border-green-150', isRedVal: false, trend: 'flat' }
      ],
      trendTitle: 'TSH Trend (12 Months)',
      trendData: HB_TREND_DATA,
      trendValLabel: 'TSH'
    };
  } else if (c === 'microbiology') {
    return {
      alertText: 'Gram positive cocci isolated from blood culture bottle 1 of 2. Identification confirms Staphylococcus aureus growth.',
      notesText: `"Critical microbiology alert dispatched to nursing unit. Initiate targeted antimicrobial stewardship protocol immediately."`,
      biomarkers: [
        { param: 'Gram Stain', val: 'Positive Cocci', ref: 'Negative', status: 'HIGH', statusClass: 'bg-[#FFFBEB] text-[#D97706] border-amber-100', isRedVal: false, trend: 'up' },
        { param: 'Culture Growth', val: 'S. aureus', ref: 'No Growth', status: 'LOW FLAG', statusClass: 'bg-red-50 text-red-650 border border-red-100', isRedVal: true, trend: 'up' },
        { param: 'Antibiotic Sensitivity', val: 'Methicillin Sensitive', ref: 'Sensitive', status: 'NORMAL', statusClass: 'bg-green-50 text-green-600 border-green-150', isRedVal: false, trend: 'flat' }
      ],
      trendTitle: 'Stability Trend (12 Months)',
      trendData: HB_TREND_DATA,
      trendValLabel: 'Stability'
    };
  } else {
    // Default FBC Hematology
    return {
      alertText: 'Hemoglobin levels are 12% below the baseline average for this patient demographic. Combined with elevated u BC count, this may suggest acute inflammatory response or internal blood loss.',
      notesText: `"Morphology shows mild microcytosis. Platelet clump observation noted by automated scanner; slide review recommended for precise count verification. Previous history of iron deficiency noted in patient record."`,
      biomarkers: [
        { param: 'Hemoglobin (Hb)', val: '11.2 g/dL', ref: '13.5 - 17.5 g/dL', status: 'LOW FLAG', statusClass: 'bg-red-50 text-red-650 border border-red-100', isRedVal: true, trend: 'down' },
        { param: 'u BC Count', val: '11.8 ×10³/µL', ref: '4.5 - 11.0 ×10³/µL', status: 'HIGH', statusClass: 'bg-[#FFFBEB] text-[#D97706] border-amber-100', isRedVal: false, trend: 'up' },
        { param: 'Platelet Count', val: '245 ×10³/µL', ref: '150 - 450 ×10³/µL', status: 'NORMAL', statusClass: 'bg-green-50 text-green-600 border-green-150', isRedVal: false, trend: 'flat' },
        { param: 'MCV', val: '82 fL', ref: '80 - 100 fL', status: 'NORMAL', statusClass: 'bg-green-50 text-green-600 border-green-150', isRedVal: false, trend: 'down' },
        { param: 'Hematocrit', val: '34.1%', ref: '41% - 50%', status: 'LOW', statusClass: 'bg-red-50 text-red-650 border border-red-100', isRedVal: true, trend: 'down' }
      ],
      trendTitle: 'Hb Trend (12 Months)',
      trendData: HB_TREND_DATA,
      trendValLabel: 'Current'
    };
  }
};

const ReportDetails = () => {
  const navigate = useNavigate();
  const { reportId } = useParams();
  const [signedOff, setSignedOff] = useState(false);

  // Dynamic Lookup
  const req = ALL_TEST_REQUESTS.find(r => r.id === reportId) || ALL_TEST_REQUESTS[0];
  const profile = PATIENT_PROFILES[req.id] || PATIENT_PROFILES['PAT-9921'];
  
  // Diagnosis details based on patient category
  const diag = getDiagnosisDetails(req.dept, req.testName);

  const handleSignOff = () => {
    if (signedOff) {
      Swal.fire({
        title: 'Report Signed Off',
        text: 'This report has already been signed off by you.',
        icon: 'info',
        confirmButtonColor: '#061E8A'
      });
      return;
    }

    Swal.fire({
      title: 'Sign-off Report?',
      text: `Are you sure you want to sign-off this diagnostic report for ${req.name}? This will finalize clinical findings in the patient profile.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Yes, Sign-off',
      cancelButtonText: 'Cancel'
    }).then((result) => {
      if (result.isConfirmed) {
        setSignedOff(true);
        Swal.fire({
          title: 'Success',
          text: 'Report signed off successfully.',
          icon: 'success',
          confirmButtonColor: '#061E8A'
        });
      }
    });
  };

  const handleDownloadPDF = () => {
    Swal.fire({
      title: 'Generating PDF...',
      text: `Creating diagnostic report PDF for ${req.name}.`,
      icon: 'info',
      timer: 1500,
      showConfirmButton: false,
      didOpen: () => { Swal.showLoading(); }
    }).then(() => {
      Swal.fire({
        title: 'Success',
        text: 'Report PDF downloaded successfully.',
        icon: 'success',
        confirmButtonColor: '#061E8A'
      });
    });
  };

  const handleShare = () => {
    Swal.fire({
      title: 'Share Report',
      text: 'Secure sharing link has been copied to your clipboard.',
      icon: 'success',
      confirmButtonColor: '#061E8A'
    });
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      
      {/* ================= HEADER BLOCK ================= */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/doctor/reports')}
          className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-555 hover:text-[#061E8A] hover:bg-gray-50 cursor-pointer outline-none shrink-0"
        >
          <ChevronLeft size={16} />
        </button>
        <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
          Report Details
        </h1>
      </div>

      {/* ================= PATIENT IDENTITY CARD ================= */}
      <div className="bg-white rounded-[1.25rem] border border-gray-200 p-5 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            {req.image ? (
              <img 
                src={req.image} 
                alt={req.name} 
                className="w-16 h-16 rounded-full object-cover border border-gray-150"
              />
            ) : (
              <div className={`w-16 h-16 rounded-full flex items-center justify-center font-bold text-[22px] border border-gray-150 ${req.avatarBg || 'bg-gray-100 text-[#061E8A]'}`}>
                {req.initials || req.name.split(' ').map(n=>n[0]).join('')}
              </div>
            )}
            <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-white" />
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="text-[20px] font-extrabold text-gray-900 tracking-tight leading-none">
                {req.name}
              </h2>
              <span className="bg-[#EFF6FF] text-[#061E8A] border border-[#DBEAFE] text-[10px] font-bold px-2 py-0.5 rounded">
                #{req.id}
              </span>
            </div>
            
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-500 text-[13px] font-semibold mt-2.5">
              <span className="flex items-center gap-1">
                <Calendar size={14} className="text-gray-400" />
                {profile.age} Years
              </span>
              <span className="h-3 w-px bg-gray-200" />
              <span>{profile.gender}</span>
              <span className="h-3 w-px bg-gray-200" />
              <span className="flex items-center gap-1">
                <Droplet size={14} className="text-red-500 fill-red-500" />
                Blood Type: {profile.bloodType}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-stretch md:self-auto justify-end">
          <button 
            onClick={handleDownloadPDF}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-[13px] font-bold text-gray-700 shadow-sm hover:bg-gray-55 transition-colors cursor-pointer outline-none"
          >
            <Download size={15} className="text-gray-500" />
            Download PDF
          </button>
          
          <button 
            onClick={handleShare}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-[13px] font-bold text-gray-700 shadow-sm hover:bg-gray-55 transition-colors cursor-pointer outline-none"
          >
            <Share2 size={15} className="text-gray-500" />
            Share
          </button>

          <button 
            onClick={handleSignOff}
            className={`flex items-center gap-1.5 px-4.5 py-2.5 rounded-lg text-[13px] font-bold transition-all shadow-md cursor-pointer outline-none
              ${signedOff 
                ? 'bg-green-600 hover:bg-green-700 text-white' 
                : 'bg-[#061E8A] hover:bg-[#0A2BA8] text-white'}`}
          >
            {signedOff ? (
              <>
                <CheckCircle2 size={15} />
                Signed-off
              </>
            ) : (
              <>
                <div className="w-4 h-4 rounded-full border-2 border-white flex items-center justify-center">
                  <Check size={10} className="stroke-[3]" />
                </div>
                Sign-off Report
              </>
            )}
          </button>
        </div>
      </div>

      {/* ================= MAIN COLUMN GRID ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: DIAGNOSTIC DETAILS (col-span-8) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* Card 1: Report Meta */}
          <div className="bg-white rounded-[1.25rem] border border-gray-200 p-6 shadow-sm flex flex-col gap-5">
            <div className="flex justify-between items-center">
              <h3 className="text-[17px] font-extrabold text-gray-900 tracking-tight">
                {req.testName}
              </h3>
              <span className={`text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase border
                ${req.status.toLowerCase() === 'urgent' 
                  ? 'bg-red-50 text-red-600 border-red-100' 
                  : req.status.toLowerCase() === 'completed'
                    ? 'bg-green-50 text-green-600 border-green-150'
                    : req.status.toLowerCase() === 'processing'
                      ? 'bg-blue-50 text-blue-600 border-blue-150'
                      : 'bg-gray-50 text-gray-500 border-gray-200'}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full 
                  ${req.status.toLowerCase() === 'urgent' 
                    ? 'bg-red-500' 
                    : req.status.toLowerCase() === 'completed'
                      ? 'bg-green-500'
                      : req.status.toLowerCase() === 'processing'
                        ? 'bg-blue-500'
                        : 'bg-gray-400'}`} 
                />
                {req.status}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-1">
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Request Date</span>
                <span className="text-[13.5px] font-bold text-gray-800 mt-1 block">{profile.requestDate}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Laboratory ID</span>
                <span className="text-[13.5px] font-bold text-gray-800 mt-1 block">{profile.labId}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Specimen Type</span>
                <span className="text-[13.5px] font-bold text-gray-800 mt-1 block">{profile.specimen}</span>
              </div>
            </div>
          </div>

          {/* Card 2: Clinical Findings */}
          <div className="bg-white rounded-[1.25rem] border border-gray-200 p-6 shadow-sm flex flex-col gap-5">
            <div className="flex justify-between items-center">
              <h3 className="text-[17px] font-extrabold text-gray-900 tracking-tight">
                Clinical Findings
              </h3>
              <span className="bg-[#EAF6FF] text-[#061E8A] border border-[#EAF6FF] text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase">
                <Sparkles size={11} className="text-[#061E8A] fill-current" />
                AI Insights Enabled
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {/* Critical Alert / Info Alert */}
              <div className={`border-l-4 rounded-r-xl p-4 flex gap-3 items-start
                ${req.status.toLowerCase() === 'urgent' 
                  ? 'bg-[#FFF1F1]/50 border-[#EF4444]' 
                  : 'bg-[#EFF6FF]/20 border-[#061E8A]'}`}
              >
                <AlertCircle size={18} className={`shrink-0 mt-0.5 
                  ${req.status.toLowerCase() === 'urgent' ? 'text-[#EF4444]' : 'text-[#061E8A]'}`} 
                />
                <div className="flex flex-col">
                  <span className={`text-[13.5px] font-extrabold 
                    ${req.status.toLowerCase() === 'urgent' ? 'text-[#EF4444]' : 'text-[#061E8A]'}`}
                  >
                    {req.status.toLowerCase() === 'urgent' ? 'Critical Anomaly Detected' : 'Diagnostic Summary'}
                  </span>
                  <p className="text-[13px] text-gray-600 font-medium leading-relaxed mt-1">
                    {diag.alertText}
                  </p>
                </div>
              </div>

              {/* Automated Notes */}
              <div className="bg-[#EFF6FF]/20 border border-[#EFF6FF]/60 rounded-xl p-4">
                <span className="text-[12.5px] font-bold text-[#061E8A] uppercase tracking-wider block">
                  Automated Pathology Notes
                </span>
                <p className="text-[13px] text-gray-500 font-medium italic leading-relaxed mt-1.5">
                  {diag.notesText}
                </p>
              </div>
            </div>
          </div>

          {/* Card 3: Biomarkers Details Table */}
          <div className="bg-white rounded-[1.25rem] border border-gray-200 shadow-sm overflow-hidden flex flex-col">
            <div className="bg-[#061E8A] text-white p-4.5 px-6 font-bold text-[15.5px] tracking-tight">
              Biomarker Details
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-gray-400 border-b border-gray-150 text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-3.5 px-6 font-semibold">Parameter</th>
                    <th className="py-3.5 px-6 font-semibold">Measured Value</th>
                    <th className="py-3.5 px-6 font-semibold">Reference Range</th>
                    <th className="py-3.5 px-6 font-semibold text-center">Status</th>
                    <th className="py-3.5 px-6 font-semibold text-center">Trend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-[13px]">
                  {diag.biomarkers.map((b, index) => (
                    <tr key={index} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-4 px-6 font-bold text-gray-900">{b.param}</td>
                      <td className={`py-4 px-6 font-extrabold ${b.isRedVal ? 'text-red-600' : 'text-gray-900'}`}>{b.val}</td>
                      <td className="py-4 px-6 text-gray-500 font-medium">{b.ref}</td>
                      <td className="py-4 px-6 text-center">
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded border uppercase tracking-wide ${b.statusClass}`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        {b.trend === 'up' && <TrendingUp size={16} className="text-[#D97706] mx-auto" />}
                        {b.trend === 'down' && <TrendingDown size={16} className="text-red-500 mx-auto" />}
                        {b.trend === 'flat' && <div className="w-4 h-0.5 bg-green-500 mx-auto rounded" />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: HISTORICAL & TRENDS (col-span-4) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Card 1: Historical Records */}
          <div className="bg-white rounded-[1.25rem] border border-gray-200 p-5 shadow-sm flex flex-col gap-4">
            <h3 className="text-[17px] font-extrabold text-gray-900 tracking-tight leading-tight">
              Historical Records
            </h3>

            <div className="flex flex-col gap-4">
              {HISTORICAL_RECORDS.map((rec) => (
                <div 
                  key={rec.id}
                  className="border border-gray-150 rounded-xl p-4 flex flex-col gap-2.5 hover:shadow-xs transition-shadow bg-[#FCFCFD]/50"
                >
                  <div className="flex justify-between items-center">
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded border uppercase tracking-wider ${rec.typeClass}`}>
                      {rec.type}
                    </span>
                    <span className="text-[11px] text-gray-400 font-bold">
                      {rec.date}
                    </span>
                  </div>

                  <h4 className="font-extrabold text-[13.5px] text-gray-900 leading-tight">
                    {rec.title}
                  </h4>
                  
                  <p className="text-[12.5px] text-gray-400 font-medium leading-relaxed">
                    {rec.desc}
                  </p>

                  <button 
                    onClick={() => Swal.fire('Report Viewer', `Opening historical report: ${rec.title}`, 'info')}
                    className="text-[#061E8A] hover:underline font-bold text-[12px] text-left cursor-pointer outline-none mt-1"
                  >
                    View report &rarr;
                  </button>
                </div>
              ))}
            </div>

            <button 
              onClick={() => Swal.fire('Historical Library', `Redirecting to full patient records directory for ${req.name} (14 total files)...`, 'info')}
              className="w-full py-2.5 mt-2 rounded-xl border border-dashed border-gray-300 text-gray-400 hover:text-gray-600 hover:border-gray-450 hover:bg-gray-50/50 font-bold text-[13px] transition-all cursor-pointer outline-none flex items-center justify-center gap-1.5"
            >
              See All 14 Historical Reports
            </button>
          </div>

          {/* Card 2: Hb / Biomarker Trend */}
          <div className="bg-white rounded-[1.25rem] border border-gray-200 p-5 shadow-sm flex flex-col gap-4">
            <h3 className="text-[17px] font-extrabold text-gray-900 tracking-tight leading-tight">
              {diag.trendTitle}
            </h3>

            {/* Premium CSS Bar Chart */}
            <div className="relative border-b border-gray-150 pb-2 mt-8 pt-4">
              
              {/* Horizontal Grid lines */}
              <div className="absolute inset-x-0 top-0 h-[80%] flex flex-col justify-between pointer-events-none">
                <div className="border-b border-dashed border-gray-100 w-full" />
                <div className="border-b border-dashed border-gray-100 w-full" />
                <div className="border-b border-dashed border-gray-100 w-full" />
              </div>

              {/* Bars container */}
              <div className="flex items-end justify-between h-32 px-1 relative z-10">
                {diag.trendData.map((item, idx) => {
                  // Calculate height based on range
                  const isBiochem = req.dept.toLowerCase() === 'biochemistry';
                  const minVal = isBiochem ? 180 : 9;
                  const maxRange = isBiochem ? 70 : 7;
                  const heightPercent = `${((item.value - minVal) / maxRange) * 100}%`;
                  return (
                    <div 
                      key={idx}
                      className="flex flex-col items-center flex-1 h-full justify-end relative group"
                    >
                      {/* Tooltip for Current Bar */}
                      {item.isCurrent && (
                        <div className="absolute bottom-full mb-2 bg-gray-900 text-white text-[10px] px-2 py-0.75 rounded shadow-sm whitespace-nowrap font-bold flex flex-col items-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                          <span>{diag.trendValLabel}: {item.value}</span>
                          <div className="w-1.5 h-1.5 bg-gray-900 rotate-45 -mb-1 mt-0.5" />
                        </div>
                      )}

                      {/* General Hover Tooltip */}
                      {!item.isCurrent && (
                        <div className="absolute bottom-full mb-2 bg-gray-900 text-white text-[9px] px-1.5 py-0.5 rounded shadow-sm whitespace-nowrap font-semibold opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                          {item.value}
                        </div>
                      )}

                      {/* Bar */}
                      <div 
                        style={{ height: heightPercent }}
                        className={`w-[55%] rounded-t-xs transition-all duration-300 max-h-full
                          ${item.isCurrent 
                            ? 'bg-[#EF4444]' 
                            : 'bg-[#061E8A]/10 hover:bg-[#061E8A]/25'}`}
                      />
                    </div>
                  );
                })}
              </div>

            </div>

            {/* Labels */}
            <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 uppercase tracking-wider px-1">
              <span>Jan 23</span>
              <span>Current</span>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
};

export default ReportDetails;
