import React, { useState } from "react";
import { 
  Filter, 
  Download, 
  AlertTriangle, 
  ArrowRight,
  Droplet,
  Activity,
  FlaskConical,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea
} from "recharts";
import Swal from "sweetalert2";

export default function LabResultsView({ patient }) {
  const [activeCategory, setActiveCategory] = useState("All Tests");

  // Chart Data Mock
  const glucoseData = [
    { month: "JAN", value: 85 },
    { month: "FEB", value: 92 },
    { month: "MAR", value: 124 },
    { month: "APR", value: 95 },
    { month: "MAY", value: 88 },
    { month: "JUN", value: 91 }
  ];

  // Custom Dot for Peak Value in Chart
  const CustomDot = (props) => {
    const { cx, cy, payload } = props;
    if (payload.value === 124) {
      return (
        <svg x={cx - 10} y={cy - 10} width={20} height={20} fill="#f59e0b" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" fill="#f59e0b" />
          <circle cx="12" cy="12" r="4" fill="white" />
        </svg>
      );
    }
    return (
      <circle cx={cx} cy={cy} r={4} fill="#002094" stroke="white" strokeWidth={2} />
    );
  };

  const handleDownload = (reportName) => {
    Swal.fire({
      title: "Downloading...",
      text: `Your report for ${reportName} is being generated.`,
      icon: "success",
      confirmButtonColor: "#002094",
      timer: 2000,
      showConfirmButton: false
    });
  };

  const handleRequestReview = () => {
    Swal.fire({
      title: "Request Sent",
      text: "Your primary physician has been notified to review your recent lab results.",
      icon: "success",
      confirmButtonColor: "#002094",
    });
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in-up">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[#002094] font-bold text-sm mb-2 inline-block">My Appointments</span>
          <h1 className="text-4xl font-extrabold text-[#002094] mb-2 tracking-tight">Lab Results</h1>
          <p className="text-slate-500 font-medium text-sm max-w-2xl">
            Access and review all diagnostic test data. Indicators highlight clinical deviations and historical trends for personalized care management.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="px-5 py-2.5 bg-slate-200/70 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-xl flex items-center gap-2 transition-colors cursor-pointer">
            <Filter size={18} />
            <span>Filter Results</span>
          </button>
          <button 
            onClick={() => handleDownload('All History')}
            className="px-5 py-2.5 bg-[#001773] hover:bg-[#00115c] text-white font-bold text-sm rounded-xl flex items-center gap-2 transition-colors shadow-md cursor-pointer"
          >
            <Download size={18} />
            <span>Export History</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Column (Main Content) */}
        <div className="xl:col-span-2 flex flex-col gap-6">
          
          {/* Chart Section */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-xl font-extrabold text-[#002094]">Glucose Levels (Fasting)</h3>
                <p className="text-xs text-slate-500 font-semibold mt-1">Last 6 months trend analysis</p>
              </div>
              <span className="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded-lg uppercase tracking-wider">
                Last 6 Months
              </span>
            </div>

            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={glucoseData} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b', fontWeight: 'bold' }} dy={10} />
                  <YAxis hide domain={[60, 140]} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    itemStyle={{ fontWeight: 'bold', color: '#002094' }}
                  />
                  
                  {/* Reference Areas/Lines for normal/abnormal bounds */}
                  <ReferenceLine y={99} stroke="#e2e8f0" strokeDasharray="3 3" />
                  <ReferenceLine y={125} stroke="#e2e8f0" strokeDasharray="3 3" />
                  
                  {/* Warning Label annotation */}
                  <ReferenceArea x1="FEB" x2="APR" y1={118} y2={132} fill="white" fillOpacity={1} stroke="#f59e0b" strokeOpacity={0.2} strokeWidth={1} radius={8} />
                  
                  <Line 
                    type="monotone" 
                    dataKey="value" 
                    stroke="#e2e8f0" 
                    strokeWidth={3}
                    dot={<CustomDot />}
                    activeDot={{ r: 6, fill: "#002094" }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
              
              {/* Custom Warning Label Overlay */}
              <div className="absolute top-[40%] left-[45%] transform -translate-x-1/2 -translate-y-1/2 pointer-events-none">
                 <div className="bg-white border border-amber-100 shadow-md rounded-lg px-3 py-1.5 flex items-center gap-2">
                    <AlertTriangle size={14} className="text-amber-500" />
                    <span className="text-xs font-bold text-amber-600">Peak: 124 mg/dL (Abnormal)</span>
                 </div>
              </div>
            </div>

            <div className="flex items-center justify-between mt-6 px-2 border-t border-slate-100 pt-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#002094]"></div>
                <span className="text-xs text-slate-500 font-semibold">Normal Range (70-99 mg/dL)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-amber-600"></div>
                <span className="text-xs text-slate-500 font-semibold">Pre-diabetic Range (100-125 mg/dL)</span>
              </div>
            </div>
          </div>

          {/* Recent Lab Reports */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-xl font-extrabold text-slate-800">Recent Lab Reports</h2>
              <span className="px-2.5 py-1 bg-slate-200 text-slate-600 text-[10px] font-extrabold rounded-full tracking-wider">
                3 Reports
              </span>
            </div>

            <div className="space-y-4">
              {/* Report 1: CMP */}
              <div className="bg-white rounded-2xl p-6 border-l-[6px] border-l-[#002094] border border-y-slate-100 border-r-slate-100 shadow-sm relative group">
                <div className="flex justify-between items-start mb-6">
                  <div className="flex gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-[#002094] flex-shrink-0">
                      <Droplet size={24} />
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-slate-800 leading-tight">Comprehensive Metabolic Panel (CMP)</h4>
                      <p className="text-xs text-slate-500 font-medium mt-1">Ordered by Dr. Julian Vance &bull; Oct 24, 2023</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-full">Normal</span>
                    <button onClick={() => handleDownload('CMP')} className="text-slate-400 hover:text-[#002094] transition-colors">
                      <Download size={20} />
                    </button>
                  </div>
                </div>
                
                <div className="bg-slate-50 rounded-xl p-4 grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Creatinine</p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">0.92 mg/dL</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Sodium</p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">141 mmol/L</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Potassium</p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">4.2 mmol/L</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Calcium</p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">9.4 mg/dL</p>
                  </div>
                </div>
                <p className="text-xs text-slate-500 font-medium">Interpretation: All markers within clinical threshold. No immediate follow-up required.</p>
              </div>

              {/* Report 2: Lipid Panel */}
              <div className="bg-white rounded-2xl p-6 border-l-[6px] border-l-amber-600 border border-y-slate-100 border-r-slate-100 shadow-sm relative group">
                <div className="flex justify-between items-start mb-6">
                  <div className="flex gap-4">
                    <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 flex-shrink-0">
                      <AlertTriangle size={24} />
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-slate-800 leading-tight">Lipid Panel with Reflective LDL</h4>
                      <p className="text-xs text-slate-500 font-medium mt-1">Ordered by Dr. Sarah Chen &bull; Oct 12, 2023</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 bg-amber-50 text-amber-700 text-xs font-bold rounded-full">Abnormal</span>
                    <button onClick={() => handleDownload('Lipid Panel')} className="text-slate-400 hover:text-[#002094] transition-colors">
                      <Download size={20} />
                    </button>
                  </div>
                </div>
                
                <div className="bg-amber-50/50 rounded-xl p-4 grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Cholesterol</p>
                    <p className="text-sm font-bold text-amber-700 mt-0.5 flex items-center gap-1">218 mg/dL <ArrowRight size={12} className="-rotate-90" /></p>
                  </div>
                  <div>
                    <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">LDL (Bad)</p>
                    <p className="text-sm font-bold text-amber-700 mt-0.5 flex items-center gap-1">142 mg/dL <ArrowRight size={12} className="-rotate-90" /></p>
                  </div>
                  <div>
                    <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">HDL (Good)</p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">48 mg/dL</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Triglycerides</p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">155 mg/dL</p>
                  </div>
                </div>
                <p className="text-xs text-amber-700 font-bold">Interpretation: Elevated LDL and Total Cholesterol levels. Schedule a dietary consultation within 14 days.</p>
              </div>

              {/* Report 3: Urinalysis */}
              <div className="bg-white rounded-2xl p-6 border-l-[6px] border-l-slate-400 border border-y-slate-100 border-r-slate-100 shadow-sm relative group">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex gap-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 flex-shrink-0">
                      <FlaskConical size={24} />
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-slate-800 leading-tight">Urinalysis, Routine</h4>
                      <p className="text-xs text-slate-500 font-medium mt-1">Ordered by Clinic Lab Dept &bull; Sep 30, 2023</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-full">Normal</span>
                    <button onClick={() => handleDownload('Urinalysis')} className="text-slate-400 hover:text-[#002094] transition-colors">
                      <Download size={20} />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-500 font-medium">Interpretation: All markers within expected range. No action required.</p>
              </div>

            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          
          {/* Patient Profile Card */}
          <div className="bg-[#1e2a78] text-white rounded-3xl p-6 shadow-md relative overflow-hidden">
            {/* Background design */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>
            
            <p className="text-[10px] font-extrabold text-white/60 tracking-widest uppercase mb-4">Patient Profile</p>
            
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-2xl border-2 border-white/20 p-1 bg-white/5 flex-shrink-0">
                <img 
                  src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150" 
                  alt="James Miller" 
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div>
                <h3 className="text-xl font-extrabold">James Miller</h3>
                <p className="text-xs text-white/70 mt-1 font-semibold">Age: 42 | Type A+</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#121c56] border border-white/10 rounded-xl p-3">
                <p className="text-[9px] font-bold text-white/50 uppercase tracking-widest mb-1">Height</p>
                <p className="text-sm font-extrabold text-white">182 cm</p>
              </div>
              <div className="bg-[#121c56] border border-white/10 rounded-xl p-3">
                <p className="text-[9px] font-bold text-white/50 uppercase tracking-widest mb-1">Weight</p>
                <p className="text-sm font-extrabold text-white">88.4 kg</p>
              </div>
            </div>
          </div>

          {/* Categories Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Droplet size={18} className="text-[#002094]" />
              <h3 className="font-extrabold text-slate-800 text-sm tracking-wide">Categories</h3>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {['All Tests', 'Blood Work', 'Urinalysis', 'Lipid Panel', 'Glucose', 'Hormone'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeCategory === cat 
                      ? "bg-[#002094] text-white shadow-md" 
                      : "bg-slate-50 text-slate-500 hover:bg-slate-100 border border-slate-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Understanding Your Results */}
          <div className="bg-orange-50 rounded-3xl p-6 border border-orange-100 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle size={20} className="text-orange-700" />
              <h3 className="font-extrabold text-orange-900 text-sm tracking-wide">Understanding Your Results</h3>
            </div>
            <p className="text-xs text-orange-800/80 font-medium mb-4 leading-relaxed">
              Lab results can be affected by factors like fasting, hydration, and medication. Always consult with your primary physician before making significant lifestyle changes based on these data points.
            </p>
            <button 
              onClick={handleRequestReview}
              className="text-orange-700 hover:text-orange-900 text-xs font-extrabold flex items-center gap-1 transition-colors cursor-pointer group"
            >
              Request doctor review <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
