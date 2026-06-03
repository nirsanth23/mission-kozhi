import React, { useState, useEffect } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import { useNavigate } from "react-router-dom";
import { ChevronDown, Calendar } from "lucide-react";

const normalizePatientId = (value) => {
  const raw = String(value || "").trim().toUpperCase();
  if (!raw) return "HMS";
  // If user typed only numbers, prepend HMS
  if (/^\d+$/.test(raw)) return `HMS${raw}`;
  
  const match = raw.replace(/\s+/g, "").match(/^HMS-?(\d+)$/);
  if (!match) return raw;
  // Use the number as-is to match backend's non-padded sequential ID
  return `HMS${match[1]}`;
};

export default function NewInpatient() {
  // This page is used to admit a patient into a specific ward and assign a doctor.
  const navigate = useNavigate();

  const [form, setForm] = useState({
    patientId: "HMS",
    patientName: "",
    ward: "",
    room: "",
    doctorName: "",
    admissionDate: "",
    dischargeDate: "",
    diagnosis: "",
  });
  const [patientError, setPatientError] = useState("");

  const [doctors, setDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showDocs, setShowDocs] = useState(false);

  const [wards, setWards] = useState([]);
  const [beds, setBeds] = useState([]);
  const [loadingWards, setLoadingWards] = useState(true);

  useEffect(() => {
    const fetchWards = async () => {
      try {
        const response = await fetch("/api/admin/wards", {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          setWards(data);
        }
      } catch (err) {
        console.error("Failed to fetch wards:", err);
      } finally {
        setLoadingWards(false);
      }
    };
    fetchWards();
  }, []);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const response = await fetch("/api/doctors", {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          setDoctors(data);
        }
      } catch (err) {
        console.error("Failed to fetch doctors:", err);
      }
    };
    fetchDoctors();
  }, []);

  const filteredDoctors = doctors.filter((d) =>
    d.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectDoctor = (doc) => {
    setForm((p) => ({ ...p, doctorName: doc.name }));
    setSearchTerm("");
    setShowDocs(false);
  };

  // Automatically find available beds when a ward is selected.
  useEffect(() => {
    const fetchBeds = async () => {
      if (!form.ward) {
        setBeds([]);
        return;
      }
      try {
        // Fetch all beds and filter by wardUnit (which corresponds to ward name)
        const response = await fetch("/api/admin/beds", {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          // Filter beds by ward unit and only show Available ones
          const filteredBeds = data.filter(bed => bed.wardUnit === form.ward && bed.status === "Available");
          setBeds(filteredBeds);
        }
      } catch (err) {
        console.error("Failed to fetch beds:", err);
      }
    };
    fetchBeds();
  }, [form.ward]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "patientId") {
      setForm((p) => ({ ...p, [name]: normalizePatientId(value) }));
      return;
    }
    setForm((p) => ({ ...p, [name]: value }));
  };

  // Automatically find the patient's name when you type their ID.
  const handlePatientIdBlur = async () => {
    if (!form.patientId || form.patientId === "HMS") {
      setPatientError("");
      return;
    }
    setPatientError("");
    try {
      const response = await fetch(`/api/patients/${form.patientId}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const patientData = await response.json();
        setForm((prev) => ({ ...prev, patientName: patientData.name }));
        setPatientError("");
      } else {
        setPatientError("Patient not found. Please check ID.");
        setForm((prev) => ({ ...prev, patientName: "" }));
      }
    } catch (err) {
      console.error("Failed to fetch patient details:", err);
      setPatientError("Could not verify patient. Check connection.");
    }
  };

  const handleCancel = () => {
    navigate("/receptionist/inpatient");
  };

  // Save the new admission and update the bed status to 'Occupied'.
  const handleSubmit = async (e) => {
    e.preventDefault();

    // dischargeDate is optional
    if (
      !form.patientId ||
      !form.patientName ||
      !form.ward ||
      !form.room ||
      !form.doctorName ||
      !form.admissionDate ||
      !form.diagnosis
    ) {
      alert("Please fill all required fields and ensure the Patient ID is valid.");
      return;
    }

    if (patientError) {
      alert("Please fix existing errors before submitting.");
      return;
    }

    const newRow = {
      patientId: form.patientId,
      patientName: form.patientName,
      diagnosis: form.diagnosis,
      ward: form.ward,
      room: form.room,
      doctorName: form.doctorName,
      admissionDate: form.admissionDate,
      dischargeDate: form.dischargeDate || null,
    };

    try {
      const response = await fetch("/api/inpatient", {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newRow),
      });

      if (!response.ok) {
        throw new Error("Failed to add inpatient");
      }
      
      navigate("/receptionist/inpatient", { state: { refresh: Date.now() } });
    } catch (error) {
      console.error("Error saving inpatient:", error);
      alert("Failed to save inpatient data.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      <div className="px-8 py-6">
        {/* Breadcrumb / Title */}
        <div className="mb-5">
          <p className="text-lg font-semibold text-gray-900">
            <span 
              className="text-gray-500 text-2xl font-bold hover:text-[#53B4E4] cursor-pointer transition-colors"
              onClick={() => navigate("/receptionist/inpatient")}
            >
              List Inpatients
            </span>{" "}
            <span className="text-gray-400 text-3xl">›</span>{" "}
            <span className="text-2xl font-bold">New Inpatient</span>
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <form onSubmit={handleSubmit}>
            {/* Row 1 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
              {/* Patient ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Patient ID <span className="text-red-500">*</span>
                </label>
                <input
                  name="patientId"
                  value={form.patientId}
                  onChange={handleChange}
                  onBlur={handlePatientIdBlur}
                  placeholder="HMS18090"
                  className={`w-full h-12 rounded-md border ${patientError ? 'border-red-400 focus:ring-red-100' : 'border-gray-200'} bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200`}
                />
                {patientError && (
                  <p className="text-xs text-red-500 mt-1 font-medium">{patientError}</p>
                )}
              </div>

              {/* Patient Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Patient Name <span className="text-red-500">*</span>
                </label>
                <input
                  name="patientName"
                  value={form.patientName}
                  onChange={handleChange}
                  className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              {/* Assigned Doctor */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Assigned Doctor <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search doctor"
                    value={searchTerm || form.doctorName}
                    onFocus={() => {
                      if (searchTerm) setShowDocs(true);
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchTerm(val);
                      setShowDocs(val.length > 0);
                      if (form.doctorName) setForm(p => ({ ...p, doctorName: "" }));
                    }}
                    onBlur={() => {
                      setTimeout(() => setShowDocs(false), 200);
                    }}
                    className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200"
                  />

                  {showDocs && searchTerm && (
                    <div className="absolute z-20 mt-1 w-full max-h-60 overflow-y-auto rounded-md border border-gray-100 bg-white shadow-xl">
                      {filteredDoctors.length > 0 ? (
                        filteredDoctors.map((doc) => (
                          <div
                            key={doc.id}
                            onMouseDown={() => selectDoctor(doc)}
                            className="cursor-pointer px-4 py-3 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors border-b border-gray-50 last:border-0"
                          >
                            <div className="font-semibold">{doc.name}</div>
                            <div className="text-xs text-gray-500">{doc.specialization || "General OPD"}</div>
                          </div>
                        ))
                      ) : (
                        <div className="px-4 py-3 text-sm text-gray-500 italic">
                          No doctors found
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Row 2 */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mt-6">
              {/* Ward */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ward <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <select
                    name="ward"
                    value={form.ward}
                    onChange={handleChange}
                    className="no-native-select w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-10 outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    <option value="" disabled hidden>
                      {loadingWards ? "Loading wards..." : "Select ward"}
                    </option>
                    {wards.map((w) => (
                      <option key={w.id} value={w.name}>
                        {w.name}
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={18}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                  />
                </div>
              </div>

              {/* Room */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Room <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <select
                    name="room"
                    value={form.room}
                    onChange={handleChange}
                    className="no-native-select w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-10 outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    <option value="" disabled hidden>
                      {!form.ward ? "Select ward first" : "Select room/bed"}
                    </option>
                    {beds.map((b) => (
                      <option key={b.id} value={String(b.bedNumber)}>
                        Bed {b.bedNumber}
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={18}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                  />
                </div>
              </div>

              {/* Admission Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admission Date <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="admissionDate"
                    type="date"
                    name="admissionDate"
                    value={form.admissionDate}
                    onChange={handleChange}
                    className="no-native-picker w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-12 outline-none focus:ring-2 focus:ring-blue-200"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById("admissionDate")?.showPicker?.()
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#53B4E4] hover:opacity-80 cursor-pointer"
                    title="Pick date"
                  >
                    <Calendar size={20} />
                  </button>
                </div>
              </div>

              {/* Discharge Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Discharge Date
                </label>
                <div className="relative">
                  <input
                    id="dischargeDate"
                    type="date"
                    name="dischargeDate"
                    value={form.dischargeDate}
                    onChange={handleChange}
                    className="no-native-picker w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-12 outline-none focus:ring-2 focus:ring-blue-200"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById("dischargeDate")?.showPicker?.()
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#53B4E4] hover:opacity-80 cursor-pointer"
                    title="Pick date"
                  >
                    <Calendar size={20} />
                  </button>
                </div>
              </div>
            </div>

            {/* Diagnosis */}
            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Diagnosis <span className="text-red-500">*</span>
              </label>
              <textarea
                name="diagnosis"
                value={form.diagnosis}
                onChange={handleChange}
                rows={5}
                className="w-full rounded-md border border-gray-200 bg-[#E3EBF3] px-3 py-3 outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>

            {/* Buttons */}
            <div className="mt-10 flex items-center justify-end gap-4">
              <button
                type="button"
                onClick={handleCancel}
                className="h-9 px-5 rounded-lg border border-gray-400 text-[#000000] font-semibold hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="h-9 px-6 rounded-lg bg-[#53B4E4] text-white font-semibold hover:opacity-90 cursor-pointer"
              >
                <span className="text-xl font-semibold relative top-[2px]">
                  +{" "}
                </span>
                Add Inpatient
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
