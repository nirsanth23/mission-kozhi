import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useNurseProfile } from "../context/NurseProfileContext";
import NurseLayout from "../component/layout/NurseLayout";
import nurseService from "../../../services/nurseService";
import axios from "axios";
import toast from "react-hot-toast";
import { UserPlus, Save, AlertTriangle, RefreshCw, BedDouble } from "lucide-react";

export default function WardInchargeInpatientRegistration() {
  const navigate = useNavigate();
  const { profile, assignmentType, hasReliableContext } = useNurseProfile();

  const [loadingBeds, setLoadingBeds] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [availableBeds, setAvailableBeds] = useState([]);
  const [doctors, setDoctors] = useState([]);

  // Form State
  const [formData, setFormData] = useState({
    nic: "",
    name: "",
    age: "",
    gender: "Male",
    mobileNumber: "",
    reason: "",
    bedId: "",
    doctorName: "",
    notes: ""
  });

  const getNurseId = () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    return session?.username || '';
  };

  useEffect(() => {
    // Role validation
    if (assignmentType !== "WARD_INCHARGE_NURSE") {
      toast.error("Access Denied. Only Ward In-charge nurses can admit patients.");
      navigate("/nurse/beds", { replace: true });
      return;
    }

    fetchAvailableBeds();
    fetchDoctors();
  }, [assignmentType, navigate]);

  const fetchAvailableBeds = async () => {
    setLoadingBeds(true);
    try {
      const nurseId = getNurseId();
      const response = await nurseService.get(`/ward-incharge/available-beds?nurseId=${nurseId}`);
      setAvailableBeds(response.data || []);
      
      // Auto-select first bed if available and bedId not set
      if (response.data && response.data.length > 0 && !formData.bedId) {
        setFormData(prev => ({ ...prev, bedId: String(response.data[0].id) }));
      }
    } catch (e) {
      console.error("Failed to fetch beds:", e);
      // Backend returns 403 if they are not in-charge today
      if (e.response?.status === 403) {
         toast.error(e.response.data || "Access Denied.");
         navigate("/nurse/beds");
      } else {
         toast.error("Failed to load available beds.");
      }
    } finally {
      setLoadingBeds(false);
    }
  };

  const fetchDoctors = async () => {
    try {
      const response = await axios.get("/api/doctors");
      setDoctors(response.data || []);
    } catch (e) {
      console.error("Failed to fetch doctors:", e);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.nic || !formData.name || !formData.bedId) {
      toast.error("Please fill in the required fields (NIC, Name, Bed).");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        nurseId: getNurseId()
      };

      const response = await nurseService.post("/ward-incharge/inpatient-registration", payload);
      toast.success(response.data.message || "Patient successfully admitted!");
      navigate("/nurse/beds");
    } catch (e) {
      console.error("Admission failed:", e);
      toast.error(e.response?.data || "Failed to admit patient.");
    } finally {
      setSubmitting(false);
    }
  };

  if (assignmentType !== "WARD_INCHARGE_NURSE") {
    return <NurseLayout><div className="p-8 text-center text-red-500 font-bold">Access Denied</div></NurseLayout>;
  }

  return (
    <NurseLayout>
      <div className="max-w-4xl mx-auto px-4 py-8 font-sans">
        {/* Header */}
        <div className="flex justify-between items-start mb-6 border-b border-gray-100 pb-4">
          <div>
            <h1 className="text-2xl font-black text-[#041B83] flex items-center gap-3">
              <UserPlus className="text-blue-600" size={28} />
              Ward Admission
            </h1>
            <p className="text-sm font-medium text-gray-500 mt-1">
              Admit a new inpatient directly to your assigned ward.
            </p>
          </div>
          <button 
            onClick={fetchAvailableBeds}
            className="flex items-center gap-2 bg-gray-50 hover:bg-gray-100 text-gray-600 px-4 py-2 rounded-lg font-bold border border-gray-200 transition-colors"
          >
            <RefreshCw size={16} /> Refresh Beds
          </button>
        </div>

        {/* Validation Error/Empty States */}
        {!loadingBeds && availableBeds.length === 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex flex-col items-center justify-center text-center mb-6">
            <AlertTriangle className="text-red-500 mb-2" size={32} />
            <h3 className="text-lg font-bold text-red-700">No Beds Available</h3>
            <p className="text-sm text-red-600 mt-1 max-w-md">
              There are currently no vacant beds in your assigned ward. You cannot admit a new patient until a bed is freed.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 lg:p-8">
          
          <h2 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4">Patient Demographics</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">NIC <span className="text-red-500">*</span></label>
              <input
                type="text"
                name="nic"
                value={formData.nic}
                onChange={handleChange}
                required
                placeholder="National Identity Card number"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Full Name <span className="text-red-500">*</span></label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                placeholder="e.g. John Doe"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Age</label>
                <input
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleChange}
                  placeholder="Yrs"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Contact Number</label>
              <input
                type="tel"
                name="mobileNumber"
                value={formData.mobileNumber}
                onChange={handleChange}
                placeholder="e.g. +1 234 567 8900"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all"
              />
            </div>
          </div>

          <hr className="border-gray-100 mb-6" />

          <h2 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4">Admission Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Diagnosis / Admission Reason</label>
              <input
                type="text"
                name="reason"
                value={formData.reason}
                onChange={handleChange}
                placeholder="e.g. Severe Dehydration, Suspected Appendicitis"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-2">
                <BedDouble size={14} className="text-gray-400" /> Assign Bed <span className="text-red-500">*</span>
              </label>
              <select
                name="bedId"
                value={formData.bedId}
                onChange={handleChange}
                required
                disabled={loadingBeds || availableBeds.length === 0}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all disabled:opacity-50"
              >
                <option value="" disabled>-- Select an Available Bed --</option>
                {availableBeds.map(bed => (
                  <option key={bed.id} value={bed.id}>
                    {bed.wardUnit} - Bed {bed.bedNumber}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Attending Doctor</label>
              <select
                name="doctorName"
                value={formData.doctorName}
                onChange={handleChange}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all"
              >
                <option value="">Doctor not assigned yet</option>
                {doctors.map(doc => (
                  <option key={doc.id} value={`Dr. ${doc.firstName} ${doc.lastName}`}>
                    Dr. {doc.firstName} {doc.lastName} ({doc.specialization})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Optional Notes</label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Any special requirements, dietary notes, or immediate alerts..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all resize-none h-24"
              ></textarea>
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-end gap-4 mt-8 pt-6 border-t border-gray-100">
            <button
              type="button"
              onClick={() => navigate("/nurse/beds")}
              className="px-6 py-2.5 rounded-xl font-bold text-gray-500 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || availableBeds.length === 0}
              className="flex items-center gap-2 px-8 py-2.5 rounded-xl font-bold bg-[#061E8A] text-white shadow-lg shadow-[#061E8A]/20 hover:bg-[#041B83] hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:hover:translate-y-0 disabled:shadow-none"
            >
              {submitting ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Save size={18} />
              )}
              Confirm Admission
            </button>
          </div>
        </form>
      </div>
    </NurseLayout>
  );
}
