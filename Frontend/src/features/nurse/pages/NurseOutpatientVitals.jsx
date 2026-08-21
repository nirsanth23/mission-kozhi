import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import NurseLayout from "../component/layout/NurseLayout";
import NursePageHeader from "../components/common/NursePageHeader";
import { 
  Activity, Thermometer, Ruler, Weight, 
  Heart, Save, CheckCircle, ArrowLeft, Stethoscope 
} from "lucide-react";
import { useNurseProfile } from "../context/NurseProfileContext";
import { customSwal } from "../../../utils/customSwal";
import nurseService from "../../../services/nurseService";

export default function NurseOutpatientVitals() {
  const { id: patientId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useNurseProfile();
  
  const patientInfo = location.state?.patientInfo || {};
  const [isSaving, setIsSaving] = useState(false);
  
  const [vitals, setVitals] = useState({
    temperature: "",
    height: "",
    weight: "",
    bloodPressure: "",
    heartRate: "",
    notes: ""
  });


  const [isReadOnly, setIsReadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVitals = async () => {
      try {
        const res = await nurseService.get(`/vitals/patient/${patientId}`);
        if (res.data && res.data.length > 0) {
          // get most recent vitals
          const latest = res.data.sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt))[0];
          setVitals({
            temperature: latest.temperature || "",
            height: latest.height || "",
            weight: latest.weight || "",
            bloodPressure: latest.bloodPressure || "",
            heartRate: latest.heartRate || "",
            notes: latest.notes || ""
          });
          setIsReadOnly(true);
        }
      } catch (err) {
        console.error("Failed to fetch vitals", err);
      } finally {
        setLoading(false);
      }
    };
    fetchVitals();
  }, [patientId]);

  const handleSaveVitals = async () => {
    setIsSaving(true);
    try {
      const payload = {
        patientId,
        nurseId: profile?.nurseId,
        status: "Triage Recorded",
        temperature: vitals.temperature,
        height: vitals.height,
        weight: vitals.weight,
        bloodPressure: vitals.bloodPressure,
        heartRate: vitals.heartRate,
        notes: vitals.notes
      };
      
      await nurseService.post("/vitals", payload);
      
      customSwal.fire({
        title: 'Vitals Saved',
        text: 'Outpatient vitals recorded successfully.',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false
      });
      
      navigate("/nurse");
    } catch (error) {
      console.error("Save error:", error);
      customSwal.fire({ title: 'Error', text: "Failed to save vitals", icon: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

    return (
    <NurseLayout>
      <div className="max-w-4xl mx-auto flex flex-col gap-6 pb-10">
        
        {/* HEADER */}
        <NursePageHeader 
          title="Outpatient Triage & Vitals"
          subtitle={`Recording for ${patientInfo.patientName || patientId}`}
          action={
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition"
            >
              <ArrowLeft size={18} /> Back to Queue
            </button>
          }
        />

        
        {loading ? (
          <div className="flex justify-center p-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#061E8A]"></div></div>
        ) : (
<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* VITALS FORM */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center gap-3">
              <Activity size={20} className="text-[#061E8A]" />
              <h2 className="font-bold text-slate-800">Basic Vitals</h2>
            </div>
            
            <div className="p-6 flex-1 flex flex-col gap-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                    <Thermometer size={14} className="text-rose-500" /> Temperature (°F)
                  </label>
                  <input readOnly={isReadOnly} 
                    type="text" 
                    value={vitals.temperature}
                    onChange={(e) => setVitals({...vitals, temperature: e.target.value})}
                    placeholder="e.g. 98.6"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#061E8A] transition-all font-medium text-slate-700"
                  />
                </div>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                    <Heart size={14} className="text-red-500" /> Pulse (bpm)
                  </label>
                  <input readOnly={isReadOnly} 
                    type="text" 
                    value={vitals.heartRate}
                    onChange={(e) => setVitals({...vitals, heartRate: e.target.value})}
                    placeholder="e.g. 72"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#061E8A] transition-all font-medium text-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                    <Ruler size={14} className="text-indigo-500" /> Height (cm)
                  </label>
                  <input readOnly={isReadOnly} 
                    type="text" 
                    value={vitals.height}
                    onChange={(e) => setVitals({...vitals, height: e.target.value})}
                    placeholder="e.g. 165"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#061E8A] transition-all font-medium text-slate-700"
                  />
                </div>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                    <Weight size={14} className="text-teal-500" /> Weight (kg)
                  </label>
                  <input readOnly={isReadOnly} 
                    type="text" 
                    value={vitals.weight}
                    onChange={(e) => setVitals({...vitals, weight: e.target.value})}
                    placeholder="e.g. 65"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#061E8A] transition-all font-medium text-slate-700"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                  <Activity size={14} className="text-orange-500" /> Blood Pressure
                </label>
                <input readOnly={isReadOnly} 
                  type="text" 
                  value={vitals.bloodPressure}
                  onChange={(e) => setVitals({...vitals, bloodPressure: e.target.value})}
                  placeholder="e.g. 120/80"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#061E8A] transition-all font-medium text-slate-700"
                />
              </div>
            </div>
            
            {!isReadOnly ? (
              <div className="p-4 border-t border-slate-100 bg-slate-50">
                <button
                  onClick={handleSaveVitals}
                  disabled={isSaving}
                  className="w-full bg-[#061E8A] hover:bg-[#04155f] text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2"
                >
                  <Save size={18} />
                  Save Triage Vitals
                </button>
              </div>
            ) : (
              <div className="p-4 border-t border-slate-100 bg-slate-50">
                <button
                  onClick={() => setIsReadOnly(false)}
                  className="w-full bg-slate-100 border border-slate-300 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-xl transition flex items-center justify-center gap-2"
                >
                  <Activity size={18} />
                  Update Vitals
                </button>
              </div>
            )}
          </div>

          {/* OPD COMPLETION & NOTES */}
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center gap-3">
                <Stethoscope size={20} className="text-slate-600" />
                <h2 className="font-bold text-slate-800">Chief Complaint / Notes</h2>
              </div>
              <div className="p-6">
                <textarea readOnly={isReadOnly}
                  value={vitals.notes}
                  onChange={(e) => setVitals({...vitals, notes: e.target.value})}
                  placeholder="Enter a brief note about the patient's condition before seeing the doctor..."
                  className="w-full min-h-[120px] bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-[#061E8A] transition-all font-medium text-slate-700 resize-none"
                />
              </div>
            </div>

                      </div>
          
        </div>
        )}
      </div>
    </NurseLayout>
  );
}