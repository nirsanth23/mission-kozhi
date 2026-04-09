import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ChevronDown, Calendar, Clock } from "lucide-react";

const normalizePatientId = (value) => {
  const raw = String(value || "").trim().toUpperCase();
  if (!raw) return "";
  const match = raw.replace(/\s+/g, "").match(/^HMS-?(\d+)$/);
  if (!match) return raw;
  return `HMS${match[1].padStart(2, "0")}`;
};

export default function NewAppointment() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};

  const [form, setForm] = useState({
    patientId: state.prefillId || "",
    doctorName: "",
    patientName: state.prefillName || "",
    appointmentDate: "",
    appointmentTime: "", // stored as HH:MM
    note: "",
    status: "Scheduled",
    bookingVia: "",
    appointmentNo: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "patientId") {
      setForm((p) => ({ ...p, [name]: normalizePatientId(value) }));
      return;
    }
    setForm((p) => ({ ...p, [name]: value }));
  };

  const handlePatientIdBlur = async () => {
    if (!form.patientId) return;
    try {
      const response = await fetch(`http://localhost:8080/api/patients/${form.patientId}`);
      if (response.ok) {
        const patientData = await response.json();
        setForm((prev) => ({ ...prev, patientName: patientData.name }));
      }
    } catch (err) {
      console.error("Failed to fetch patient details:", err);
    }
  };

  const handleCancel = () => {
    navigate("/receptionist/appointments");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.patientId ||
      !form.doctorName ||
      !form.patientName ||
      !form.appointmentDate ||
      !form.appointmentTime ||
      !form.status ||
      !form.bookingVia ||
      !form.appointmentNo
    ) {
      alert("Please fill all required fields.");
      return;
    }

    const normalizedPatientId = normalizePatientId(form.patientId);

    try {
      const response = await fetch("http://localhost:8080/api/appointments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: normalizedPatientId,
          doctorName: form.doctorName,
          patientName: form.patientName,
          appointmentDate: form.appointmentDate,
          appointmentTime: form.appointmentTime,
          note: form.note,
          status: form.status,
          bookingVia: form.bookingVia,
          appointmentNo: Number(form.appointmentNo),
          arrived: form.bookingVia === "Walk-in"
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save appointment in database");
      }

      // ========================================
      // Create General Fee Entry in localStorage
      // ========================================
      const DOCTOR_FEES = {
        "Dr. Thirumaran": 1500,
        "Dr. Geetha": 1000,
        "Dr. Vijay": 2000,
        "Dr. Nirmal": 1200,
      };

      const HOSPITAL_FEE = 500;
      const doctorFee = DOCTOR_FEES[form.doctorName] || 1500; 
      const totalAmount = doctorFee + HOSPITAL_FEE;

      let nextNumber = 100;
      try {
        const feesResponse = await fetch("http://localhost:8080/api/generalfee");
        if (feesResponse.ok) {
          const feesData = await feesResponse.json();
          nextNumber = feesData.length + 1;
        }
      } catch (e) {
        console.error("Failed to fetch general fee count");
      }
      
      const invoiceId = `INV${String(nextNumber).padStart(2, "0")}`;

      const paymentStatus = form.bookingVia === "Walk-in" ? "Paid" : "Pending";

      const DOCTOR_DEPARTMENTS = {
        "Dr. Thirumaran": "General OPD",
        "Dr. Geetha": "Neurology",
        "Dr. Vijay": "Cardiology",
        "Dr. Nirmal": "Cardiology",
      };
      
      const department = DOCTOR_DEPARTMENTS[form.doctorName] || "General OPD";

      const feeRow = {
        invoiceId,
        patientId: normalizedPatientId,
        patientName: form.patientName,
        doctorName: form.doctorName,
        department,
        date: form.appointmentDate,
        totalAmount,
        status: paymentStatus,
      };

      try {
        await fetch("http://localhost:8080/api/generalfee", {
           method: "POST",
           headers: { "Content-Type": "application/json" },
           body: JSON.stringify(feeRow),
        });
      } catch (err) {
        console.error("Failed to save general fee row:", err);
      }

      navigate("/receptionist/appointments");
    } catch (error) {
      console.error(error);
      alert("Error: Could not connect to the backend server.");
    }
  };


  const showTimeDot = (time) => {
    if (!time) return "";
    return time.replace(":", ".");
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      <div className="px-8 py-6">
        {/* Breadcrumb / Title */}
        <div className="mb-5">
          <p className="text-lg font-semibold text-gray-900">
            <span className="text-gray-500 text-2xl font-bold">
              List Appointments
            </span>{" "}
            <span className="text-gray-400 text-3xl">›</span>{" "}
            <span className="text-2xl font-bold">Patient Appointment</span>
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <form onSubmit={handleSubmit}>
            {/* Row 1 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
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
                  placeholder="HMS01"
                  required
                  className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              {/* Doctor Name */}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Doctor Name <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <select
                    name="doctorName"
                    value={form.doctorName}
                    onChange={handleChange}
                    required
                    className="no-native-select w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-10 outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    <option value="" disabled hidden>
                      Select doctor
                    </option>

                    <option value="Dr. Thirumaran">Dr. Thirumaran</option>
                    <option value="Dr. Geetha">Dr. Geetha</option>
                    <option value="Dr. Vijay">Dr. Vijay</option>
                  </select>

                  <ChevronDown
                    size={18}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                  />
                </div>
              </div>
            </div>

            {/* Row 2 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mt-6">
              {/* Patient Name */}
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Patient Name <span className="text-red-500">*</span>
                </label>
                <input
                  name="patientName"
                  value={form.patientName}
                  onChange={handleChange}
                  required
                  className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              {/* Appointment Date */}
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Appointment Date <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <input
                    type="date"
                    id="appointmentDate"
                    name="appointmentDate"
                    value={form.appointmentDate}
                    onChange={handleChange}
                    required
                    className="no-native-picker w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-12 outline-none focus:ring-2 focus:ring-blue-200"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById("appointmentDate")?.showPicker?.()
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#53B4E4] hover:opacity-80 cursor-pointer"
                    title="Pick date"
                  >
                    <Calendar size={20} />
                  </button>
                </div>
              </div>

              {/* Appointment Time */}
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Appointment Time <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <input
                    type="time"
                    id="appointmentTime"
                    name="appointmentTime"
                    value={form.appointmentTime}
                    onChange={handleChange}
                    lang="en-GB"
                    step="60"
                    required
                    className="no-native-picker w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-12 outline-none focus:ring-2 focus:ring-blue-200"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById("appointmentTime")?.showPicker?.()
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#53B4E4] hover:opacity-80 cursor-pointer"
                    title="Pick time"
                  >
                    <Clock size={20} />
                  </button>
                </div>

                {/* Dot format preview (09.00 / 16.00) */}
                {form.appointmentTime && (
                  <p className="mt-1 text-xs text-gray-500">
                    Selected: {showTimeDot(form.appointmentTime)}
                  </p>
                )}
              </div>
            </div>

            {/* Note */}
            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Note (Optional)
              </label>
              <textarea
                name="note"
                value={form.note}
                onChange={handleChange}
                rows={4}
                className="w-full rounded-md border border-gray-200 bg-[#E3EBF3] px-3 py-3 outline-none focus:ring-2 focus:ring-blue-200 resize-none"
              />
            </div>

            {/* Bottom row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mt-6">
              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    required
                    className="no-native-select w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-10 outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    <option value="" disabled hidden>
                      Select status
                    </option>

                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>

                  <ChevronDown
                    size={18}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                  />
                </div>
              </div>

              {/* Booked Via */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Booked Via <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <select
                    name="bookingVia"
                    value={form.bookingVia}
                    onChange={handleChange}
                    required
                    className="no-native-select w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-10 outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    <option value="" disabled hidden>
                      Select booking mode
                    </option>

                    <option value="Walk-in">Walk-in</option>
                    <option value="Phone Call">Phone Call</option>
                  </select>

                  <ChevronDown
                    size={18}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                  />
                </div>
              </div>

              {/* Appointment No */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Appointment No <span className="text-red-500">*</span>
                </label>
                <input
                  name="appointmentNo"
                  value={form.appointmentNo}
                  onChange={handleChange}
                  required
                  className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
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
                Create Appointment
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
