import React from "react";
import { ChevronLeft, ChevronRight, Calendar, ChevronDown, Check, Layout } from "lucide-react";

const DutyScheduleHeader = ({ 
  selectedStaff, 
  availableStaffTypes, 
  setSelectedStaff, 
  openDropdown, 
  setOpenDropdown,
  mainCategory,
  openMainCategoryDropdown,
  setOpenMainCategoryDropdown,
  setMainCategory,
  weekRangeLabel,
  setWeekOffset,
  saveStatus,
  isNurseDoctorOPD,
  doctorGroups,
  selectedDoctor,
  setSelectedDoctor,
  isDoctorDropdownOpen,
  setIsDoctorDropdownOpen,
  doctorDropdownRef
}) => {
  return (
    <div className="flex flex-col gap-6 mb-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <button
              onClick={() => setOpenDropdown(!openDropdown)}
              className="flex items-center gap-3 bg-white border border-slate-200 px-5 py-3 rounded-2xl hover:border-blue-400 transition-all shadow-sm group"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Layout size={20} />
              </div>
              <div className="text-left">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Staff Category</p>
                <p className="text-sm font-bold text-slate-700">{selectedStaff || "Select Category"}</p>
              </div>
              <ChevronDown size={18} className={`text-slate-400 transition-transform ${openDropdown ? 'rotate-180' : ''}`} />
            </button>
            {openDropdown && (
              <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-slate-100 rounded-3xl shadow-2xl z-50 p-2 animate-in slide-in-from-top-2 duration-200">
                {availableStaffTypes.map(type => (
                  <button
                    key={type}
                    onClick={() => { setSelectedStaff(type); setOpenDropdown(false); }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                      selectedStaff === type ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {type}
                    {selectedStaff === type && <Check size={16} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="h-10 w-px bg-slate-200"></div>

          <div className="relative">
            <button
              onClick={() => setOpenMainCategoryDropdown(!openMainCategoryDropdown)}
              className="flex items-center gap-3 bg-white border border-slate-200 px-5 py-3 rounded-2xl hover:border-blue-400 transition-all shadow-sm"
            >
              <div className="text-left">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Care Setting</p>
                <p className="text-sm font-bold text-slate-700">{mainCategory}</p>
              </div>
              <ChevronDown size={18} className="text-slate-400" />
            </button>
            {openMainCategoryDropdown && (
              <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-slate-100 rounded-3xl shadow-2xl z-50 p-2">
                {["Inpatient (IPD)", "Outpatient (OPD)"].map(cat => (
                  <button
                    key={cat}
                    onClick={() => { setMainCategory(cat); setOpenMainCategoryDropdown(false); }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold ${
                      mainCategory === cat ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center bg-white border border-slate-200 p-1.5 rounded-2xl shadow-sm">
            <button onClick={() => setWeekOffset(prev => prev - 1)} className="p-2 hover:bg-slate-50 rounded-xl text-slate-600 transition-colors">
              <ChevronLeft size={20} />
            </button>
            <div className="px-4 flex items-center gap-2">
              <Calendar size={18} className="text-blue-500" />
              <span className="text-sm font-bold text-slate-700 whitespace-nowrap">{weekRangeLabel}</span>
            </div>
            <button onClick={() => setWeekOffset(prev => prev + 1)} className="p-2 hover:bg-slate-50 rounded-xl text-slate-600 transition-colors">
              <ChevronRight size={20} />
            </button>
          </div>
          
          {saveStatus === 'saving' && <div className="text-[10px] font-bold text-blue-500 uppercase animate-pulse">Syncing...</div>}
          {saveStatus === 'saved' && <div className="text-[10px] font-bold text-green-500 uppercase">Synced</div>}
        </div>
      </div>

      {isNurseDoctorOPD && (
        <div className="flex items-center gap-4 bg-blue-50/50 p-4 rounded-[32px] border border-blue-100/50">
          <span className="text-xs font-bold text-blue-600 uppercase tracking-widest px-4">Focus Doctor:</span>
          <div className="relative flex-1" ref={doctorDropdownRef}>
            <button
              onClick={() => setIsDoctorDropdownOpen(!isDoctorDropdownOpen)}
              className="w-full flex items-center justify-between bg-white border border-blue-200 px-6 py-3 rounded-2xl shadow-sm hover:border-blue-400 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white text-xs font-bold">
                  {selectedDoctor.name?.charAt(0) || "D"}
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold text-slate-800">{selectedDoctor.name || "Select Doctor"}</p>
                  <p className="text-[10px] font-bold text-blue-500 uppercase tracking-tight">{selectedDoctor.specialization}</p>
                </div>
              </div>
              <ChevronDown size={20} className="text-blue-400" />
            </button>

            {isDoctorDropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-100 rounded-[32px] shadow-2xl z-[60] p-4 max-h-[400px] overflow-y-auto custom-scrollbar">
                {doctorGroups.map((group, idx) => (
                  <div key={idx} className="mb-4 last:mb-0">
                    <p className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">{group.title}</p>
                    <div className="grid grid-cols-2 gap-2 mt-1">
                      {group.doctors.map(doc => (
                        <button
                          key={doc}
                          onClick={() => {
                            setSelectedDoctor({ name: doc, specialization: group.title });
                            setIsDoctorDropdownOpen(false);
                          }}
                          className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                            selectedDoctor.name === doc ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' : 'text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <div className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] ${
                            selectedDoctor.name === doc ? 'bg-white/20' : 'bg-slate-100'
                          }`}>
                            {doc.charAt(0)}
                          </div>
                          {doc}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DutyScheduleHeader;
