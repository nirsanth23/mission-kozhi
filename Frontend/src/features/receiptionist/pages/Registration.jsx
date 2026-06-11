import React, { useMemo, useState, useEffect } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import { ChevronDown, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import RegisteredPatientsList from "./RegisteredPatientsList";

export default function Registration() {
  // This page allows the receptionist to register new patients or see the full list of patients.
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("register");

  const [form, setForm] = useState({
    patientId: "Loading...",
    name: "",
    nic: "",
    email: "",
    mobile: "",
    address: "",
    gender: "",
    age: "",
    allergies: "",
    emergency: "",
    emergencyName: "",
    emergencyRelationship: "",
  });

  // Automatically get the next available Patient ID from the backend when the page opens.
  const fetchNextId = async () => {
    try {
      const res = await fetch("/api/patients/next-id", {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setForm((p) => ({ ...p, patientId: data.patientId }));
      }
    } catch (err) {
      console.error("Failed to fetch next ID", err);
    }
  };

  useEffect(() => {
    fetchNextId();
  }, []);

  // show success popup
  const [successOpen, setSuccessOpen] = useState(false);
  const [lastRegistered, setLastRegistered] = useState(null);

  // show validation errors (red border + message)
  const [errors, setErrors] = useState({});

  // existing patient modal
  const [existingPatient, setExistingPatient] = useState(null);
  const [existingModalOpen, setExistingModalOpen] = useState(false);

  const REQUIRED_FIELDS = useMemo(
    () => [
      "name",
      "nic",
      "mobile",
      "address",
      "gender",
      "age",
      "emergency",
      "emergencyName",
      "emergencyRelationship",
    ],
    []
  );

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((p) => ({ ...p, [name]: value }));

    // remove error while typing
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const copy = { ...prev };
      delete copy[name];
      return copy;
    });
  };

  const handleCancel = () => {
    setForm((p) => ({
      ...p,
      name: "",
      nic: "",
      email: "",
      mobile: "",
      address: "",
      gender: "",
      age: "",
      allergies: "",
      emergency: "",
      emergencyName: "",
      emergencyRelationship: "",
    }));
    setErrors({});
    setSuccessOpen(false);
  };

  // Check if all necessary fields are filled and if formats (like email/mobile) are correct.
  const validate = () => {
    const next = {};
    for (const key of REQUIRED_FIELDS) {
      const v = String(form[key] ?? "").trim();
      if (!v) next[key] = "Required";
    }

    // specific validation checks
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Enter a valid email";
    }


    if (form.mobile && !/^\d{10}$/.test(form.mobile.trim())) {
      next.mobile = "Must be exactly 10 digits";
    }

    if (form.nic && !/^(\d{12}|\d{9}[Vv])$/.test(form.nic.trim())) {
      next.nic = "Must be 12 digits or 9 digits ending in 'V'";
    }

    if (form.emergency && !/^\d{10}$/.test(form.emergency.trim())) {
      next.emergency = "Must be exactly 10 digits";
    }

    if (form.age && !/^\d+$/.test(String(form.age).trim())) {
      next.age = "Age must be a number";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  // Handle the registration form submission.
  const handleSubmit = async (e) => {
    e.preventDefault();

    const ok = validate();
    if (!ok) return;

    try {
      const payload = {
        patientId: form.patientId,
        name: form.name,
        nic: form.nic,
        email: form.email,
        mobileNumber: form.mobile,
        address: form.address,
        gender: form.gender,
        age: parseInt(form.age, 10),
        allergies: form.allergies,
        emergencyContact: form.emergency,
        emergencyName: form.emergencyName,
        emergencyRelationship: form.emergencyRelationship
      };

      const response = await fetch("/api/patients/register", {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setLastRegistered({ id: form.patientId, name: form.name });
        setSuccessOpen(true);
        // Instant clear and refresh behind the popup
        setForm((p) => ({
          ...p,
          name: "",
          nic: "",
          email: "",
          mobile: "",
          address: "",
          gender: "",
          age: "",
          allergies: "",
          emergency: "",
          emergencyName: "",
          emergencyRelationship: "",
        }));
        setErrors({});
        fetchNextId();
      } else if (response.status === 409) {
        const existingData = await response.json();
        setExistingPatient(existingData);
        setExistingModalOpen(true);
      } else {
        alert("Registration failed. Please check the data or if the NIC already exists.");
      }
    } catch (error) {
      console.error("Error registering patient:", error);
      alert("An error occurred. Check if the backend server is running.");
    }
  };

  // Redirect to the appointment page and pre-fill the patient details.
  const goCreateAppointment = () => {
    setSuccessOpen(false);

    // change this route to your real create-appointment route
    navigate("/receptionist/appointments/new", {
      state: {
        prefillId: lastRegistered?.id || "",
        prefillName: lastRegistered?.name || ""
      }
    });
  };

  const inputBase =
    "w-full h-12 rounded-md border bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200";

  const inputBorder = (key) =>
    errors[key] ? "border-red-400 focus:ring-red-200" : "border-gray-200";

  return (
    <div className="h-full bg-[#F9F9F9]">
      <div className="px-8 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-[#000000]">
            {activeTab === "register" ? "Patient Registration" : "Registered Patients"}
          </h1>
          <div className="flex bg-white rounded-xl p-1 shadow-sm border border-gray-100">
            <button
              onClick={() => setActiveTab("register")}
              className={`px-5 py-2 text-sm font-bold rounded-lg transition-all ${activeTab === "register"
                ? "bg-[#53B4E4] text-white shadow-md cursor-default"
                : "text-gray-500 hover:bg-gray-50 cursor-pointer"
                }`}
            >
              New Registration
            </button>
            <button
              onClick={() => setActiveTab("list")}
              className={`px-5 py-2 text-sm font-bold rounded-lg transition-all ${activeTab === "list"
                ? "bg-[#53B4E4] text-white shadow-md cursor-default"
                : "text-gray-500 hover:bg-gray-50 cursor-pointer"
                }`}
            >
              Patient List
            </button>
          </div>
        </div>

        {activeTab === "list" ? (
          <RegisteredPatientsList />
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 shadow-md relative">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Row 1: Patient ID & Name */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
                <div className="md:col-span-4">
                  <Field label="Patient ID" required>
                    <input
                      name="patientId"
                      value={form.patientId}
                      readOnly
                      className={`${inputBase} border-gray-200 text-gray-500 cursor-not-allowed`}
                    />
                  </Field>
                </div>

                <div className="md:col-span-8">
                  <Field label="Name" error={errors.name} required>
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      className={`${inputBase} ${inputBorder("name")}`}
                    />
                  </Field>
                </div>
              </div>

              {/* Row 2: NIC, Gender, Age */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
                <div className="md:col-span-4">
                  <Field label="NIC" error={errors.nic} required>
                    <input
                      name="nic"
                      value={form.nic}
                      onChange={handleChange}
                      className={`${inputBase} ${inputBorder("nic")}`}
                    />
                  </Field>
                </div>

                <div className="md:col-span-4">
                  <Field label="Gender" error={errors.gender} required>
                    <div className="relative">
                      <select
                        name="gender"
                        value={form.gender}
                        onChange={handleChange}
                        className={`${inputBase} pr-10 ${inputBorder("gender")} appearance-none`}
                      >
                        <option value="" disabled hidden>
                          Select gender
                        </option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                      <ChevronDown
                        size={18}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                      />
                    </div>
                  </Field>
                </div>

                <div className="md:col-span-4">
                  <Field label="Age" error={errors.age} required>
                    <input
                      name="age"
                      value={form.age}
                      onChange={handleChange}
                      className={`${inputBase} ${inputBorder("age")}`}
                    />
                  </Field>
                </div>
              </div>

              {/* Row 3: Email, Mobile Number */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <Field label="Email" error={errors.email}>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    className={`${inputBase} ${inputBorder("email")}`}
                  />
                </Field>

                <Field label="Mobile Number" error={errors.mobile} required>
                  <input
                    name="mobile"
                    value={form.mobile}
                    onChange={handleChange}
                    className={`${inputBase} ${inputBorder("mobile")}`}
                  />
                </Field>
              </div>

              {/* Row 4: Address full width */}
              <Field label="Address" error={errors.address} required>
                <input
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  className={`${inputBase} ${inputBorder("address")}`}
                />
              </Field>

              <Field label="Allergies" error={errors.allergies}>
                <input
                  name="allergies"
                  value={form.allergies}
                  onChange={handleChange}
                  placeholder="e.g. Penicillin, Aspirin"
                  className={`${inputBase} ${inputBorder("allergies")}`}
                />
              </Field>

              {/* Emergency Contact Section */}
              <div className="pt-6 border-t border-gray-100">
                <h2 className="text-lg font-bold text-[#53B4E4] mb-4">Emergency Contact Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                  <Field label="Contact Name" error={errors.emergencyName} required>
                    <input
                      name="emergencyName"
                      value={form.emergencyName}
                      onChange={handleChange}
                      className={`${inputBase} ${inputBorder("emergencyName")}`}
                    />
                  </Field>

                  <Field label="Relationship" error={errors.emergencyRelationship} required>
                    <input
                      name="emergencyRelationship"
                      value={form.emergencyRelationship}
                      onChange={handleChange}
                      className={`${inputBase} ${inputBorder("emergencyRelationship")}`}
                    />
                  </Field>

                  <Field label="Mobile Number" error={errors.emergency} required>
                    <input
                      name="emergency"
                      value={form.emergency}
                      onChange={handleChange}
                      className={`${inputBase} ${inputBorder("emergency")}`}
                    />
                  </Field>
                </div>
              </div>

              {/* Buttons bottom-right */}
              <div className="flex items-center justify-end gap-4 pt-6">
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
                  Register
                </button>
              </div>
            </form>

            {/* Success Modal */}
            {successOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center">
                {/* overlay */}
                <div
                  className="absolute inset-0 bg-black/25"
                  onClick={() => {
                    setSuccessOpen(false);
                    fetchNextId();
                    handleCancel();
                  }}
                />

                {/* modal box */}
                <div className="relative z-10 w-[92%] max-w-[600px] h-[250px] rounded-xl bg-white shadow-xl border border-gray-200 px-10 py-8">
                  {/* close button */}
                  <button
                    onClick={() => {
                      setSuccessOpen(false);
                      fetchNextId();
                      handleCancel();
                    }}
                    className="absolute right-4 top-4 text-gray-500 hover:text-[#C40E0E] cursor-pointer"
                    aria-label="Close"
                  >
                    <X size={18} />
                  </button>

                  <div className="flex flex-col items-center gap-5">
                    <p className="text-green-600 font-semibold text-lg text-center">
                      Patient registration successfully completed
                    </p>

                    {/* green check (simple) */}
                    <div className="w-16 h-16 rounded-full bg-green-500 flex items-center justify-center">
                      <svg
                        width="30"
                        height="30"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M20 6L9 17L4 12"
                          stroke="white"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>

                    <div className="w-full flex justify-end mt-7 pr-1">
                      <button
                        onClick={goCreateAppointment}
                        className="h-9 px-5 rounded-lg bg-[#53B4E4] text-white font-semibold hover:opacity-90 cursor-pointer"
                      >
                        Create Appointment
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Existing Patient Modal */}
            {existingModalOpen && existingPatient && (
              <div className="fixed inset-0 z-50 flex items-center justify-center">
                <div
                  className="absolute inset-0 bg-black/25"
                  onClick={() => setExistingModalOpen(false)}
                />
                <div className="relative z-10 w-[95%] max-w-[700px] rounded-xl bg-white shadow-xl border border-gray-200 px-10 py-8">
                  <button
                    onClick={() => setExistingModalOpen(false)}
                    className="absolute right-4 top-4 text-gray-500 hover:text-red-600 cursor-pointer"
                  >
                    <X size={20} />
                  </button>

                  <p className="text-red-500 font-medium text-center mb-8 px-4">
                    This NIC number is already registered. Here are the details of the existing patient/user associated with this NIC
                  </p>

                  <div className="space-y-4 px-4">
                    <DetailRow label="NIC" value={existingPatient.nic} />
                    <DetailRow label="Name" value={existingPatient.name} />
                    <DetailRow label="Email" value={existingPatient.email} />
                    <DetailRow label="Address" value={existingPatient.address} />
                    <DetailRow label="Allergies" value={existingPatient.allergies} />
                    <DetailRow label="Mobile Number" value={existingPatient.mobileNumber} />
                    <DetailRow label="Gender" value={existingPatient.gender} />
                    <DetailRow label="Age" value={existingPatient.age} />
                    <DetailRow label="Emergency Contact" value={existingPatient.emergencyName ? `${existingPatient.emergencyName} (${existingPatient.emergencyRelationship}) - ${existingPatient.emergencyContact}` : existingPatient.emergencyContact} />
                  </div>

                  <div className="flex justify-end mt-8">
                    <button
                      onClick={() => setExistingModalOpen(false)}
                      className="h-9 px-6 rounded-lg bg-[#53B4E4] text-white font-semibold hover:opacity-90 transition"
                    >
                      View Report
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children, error, required }) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex gap-4 items-center">
      <span className="w-32 text-sm font-semibold text-[#000000]">{label}</span>
      <span className="text-sm font-semibold text-[#000000]">:</span>
      <div className="flex-1 bg-[#E3EBF3] px-3 py-2 rounded text-gray-800 text-sm h-10 flex items-center">
        {value || "-"}
      </div>
    </div>
  );
}

