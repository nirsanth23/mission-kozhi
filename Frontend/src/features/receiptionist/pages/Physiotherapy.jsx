import React, { useState, useEffect } from "react";
import {
  Activity,
  Plus,
  Search,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Trash2,
  Pencil,
  Calendar,
  User,
  Stethoscope
} from "lucide-react";
import Swal from "sweetalert2";

const API_HOST = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

const Physiotherapy = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    patientName: "",
    therapistName: "",
    appointmentDate: "",
    appointmentTime: "",
    status: "Scheduled"
  });
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const response = await fetch(`${API_HOST}/api/physiotherapy/appointments`);
      if (response.ok) {
        const data = await response.json();
        setAppointments(data);
      }
    } catch (err) {
      console.error("Failed to fetch physiotherapy appointments:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const url = editingId
        ? `${API_HOST}/api/physiotherapy/appointments/${editingId}`
        : `${API_HOST}/api/physiotherapy/appointments`;

      const method = editingId ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        Swal.fire({
          title: editingId ? "Updated!" : "Scheduled!",
          text: editingId ? "Appointment updated successfully." : "Physiotherapy session scheduled successfully.",
          icon: "success",
          timer: 1500,
          showConfirmButton: false
        });
        setFormData({
          patientName: "",
          therapistName: "",
          appointmentDate: "",
          appointmentTime: "",
          status: "Scheduled"
        });
        setEditingId(null);
        fetchAppointments();
      } else {
        const errorData = await response.json().catch(() => ({}));
        Swal.fire("Error", errorData.message || "Failed to save appointment. Please check if the backend is running and the controllers are registered.", "error");
      }
    } catch (err) {
      console.error("Failed to submit appointment:", err);
      Swal.fire("Error", "Something went wrong. Please check your connection and try again.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (appointment) => {
    setEditingId(appointment.id);
    setFormData({
      patientName: appointment.patientName,
      therapistName: appointment.therapistName,
      appointmentDate: appointment.appointmentDate,
      appointmentTime: appointment.appointmentTime,
      status: appointment.status
    });
  };

  const deleteAppointment = async (id) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You want to cancel this appointment?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#EF4444",
      cancelButtonColor: "#94A3B8",
      confirmButtonText: "Yes, cancel it!"
    });

    if (result.isConfirmed) {
      try {
        const response = await fetch(`${API_HOST}/api/physiotherapy/appointments/${id}`, {
          method: "DELETE"
        });
        if (response.ok) {
          fetchAppointments();
          Swal.fire("Cancelled!", "The appointment has been cancelled.", "success");
        }
      } catch (err) {
        console.error("Failed to delete appointment:", err);
      }
    }
  };

  return (
    <div className="min-h-full bg-gray-50/50 p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Physiotherapy</h1>
          <p className="text-sm text-gray-500 mt-1">Manage physiotherapy sessions and appointments</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Form Container */}
        <div className="xl:col-span-1">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden sticky top-6">
            <div className="p-4 bg-gray-50 border-b border-gray-100">
              <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                <Plus size={16} className="text-[#53B4E4]" />
                {editingId ? "Update Session" : "Schedule New Session"}
              </h3>
            </div>
            <div className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1.5">
                    Patient Name <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      name="patientName"
                      value={formData.patientName}
                      onChange={handleInputChange}
                      required
                      placeholder="Enter patient name"
                      className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#53B4E4]/10 focus:border-[#53B4E4] transition-all font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1.5">
                    Therapist <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <Stethoscope size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      name="therapistName"
                      value={formData.therapistName}
                      onChange={handleInputChange}
                      required
                      placeholder="Enter therapist name"
                      className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#53B4E4]/10 focus:border-[#53B4E4] transition-all font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1.5">
                      Date <span className="text-red-500 ml-0.5">*</span>
                    </label>
                    <input
                      type="date"
                      name="appointmentDate"
                      value={formData.appointmentDate}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#53B4E4]/10 focus:border-[#53B4E4] transition-all font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1.5">
                      Time <span className="text-red-500 ml-0.5">*</span>
                    </label>
                    <input
                      type="time"
                      name="appointmentTime"
                      value={formData.appointmentTime}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#53B4E4]/10 focus:border-[#53B4E4] transition-all font-medium"
                    />
                  </div>
                </div>

                {editingId && (
                  <div>
                    <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Status</label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#53B4E4]/10 focus:border-[#53B4E4] transition-all font-medium"
                    >
                      <option value="Scheduled">Scheduled</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-[#53B4E4] text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#45a0cf] shadow-lg shadow-blue-100 transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="animate-spin" size={18} /> : <Plus size={18} />}
                  {editingId ? "UPDATE SESSION" : "SCHEDULE SESSION"}
                </button>

                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setFormData({
                        patientName: "",
                        therapistName: "",
                        appointmentDate: "",
                        appointmentTime: "",
                        status: "Scheduled"
                      });
                    }}
                    className="w-full py-2.5 text-xs font-bold text-gray-400 hover:text-gray-600 transition-all uppercase tracking-widest"
                  >
                    Cancel Edit
                  </button>
                )}
              </form>
            </div>
          </div>
        </div>

        {/* List Container */}
        <div className="xl:col-span-2">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-160px)] min-h-[600px]">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                Appointment List
                <span className="px-2 py-0.5 bg-blue-100 text-[#53B4E4] text-[10px] rounded-full uppercase tracking-wider">{appointments.length}</span>
              </h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                <input
                  placeholder="Search appointments..."
                  className="pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-[#53B4E4] transition-colors w-64"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="p-12 flex flex-col items-center justify-center gap-3">
                  <Loader2 className="animate-spin text-[#53B4E4]" size={32} />
                  <p className="text-sm text-gray-400">Loading appointments...</p>
                </div>
              ) : appointments.length === 0 ? (
                <div className="p-12 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 mb-4">
                    <Calendar size={32} />
                  </div>
                  <h4 className="font-bold text-gray-900">No appointments found</h4>
                  <p className="text-sm text-gray-500 mt-1">Schedule a session to see it here</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-gray-50 z-10">
                      <tr>
                        <th className="px-6 py-4 text-[11px] font-bold text-gray-600 uppercase tracking-wider border-b border-gray-100">Patient</th>
                        <th className="px-6 py-4 text-[11px] font-bold text-gray-600 uppercase tracking-wider border-b border-gray-100">Therapist</th>
                        <th className="px-6 py-4 text-[11px] font-bold text-gray-600 uppercase tracking-wider border-b border-gray-100">Schedule</th>
                        <th className="px-6 py-4 text-[11px] font-bold text-gray-600 uppercase tracking-wider border-b border-gray-100">Status</th>
                        <th className="px-6 py-4 text-[11px] font-bold text-gray-600 uppercase tracking-wider border-b border-gray-100 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {appointments.map((apt) => (
                        <tr key={apt.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-6 py-4">
                            <p className="font-semibold text-gray-900 text-sm">{apt.patientName}</p>
                          </td>
                          <td className="px-6 py-4 text-sm font-semibold text-gray-600">
                            {apt.therapistName}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col gap-1">
                              <span className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                                <Calendar size={12} className="text-[#53B4E4]" />
                                {apt.appointmentDate}
                              </span>
                              <span className="text-[11px] text-gray-500 flex items-center gap-1.5">
                                <Clock size={12} className="text-gray-400" />
                                {apt.appointmentTime}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex min-w-[86px] justify-center rounded-full px-3 py-1 text-[11px] font-medium ${apt.status === "Completed"
                                ? "bg-[#2EB67D] text-white"
                                : apt.status === "Cancelled"
                                  ? "bg-[#D73F3F] text-white"
                                  : "bg-[#E89929] text-white"
                              }`}>
                              {apt.status}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => startEdit(apt)}
                                className="p-1.5 text-amber-500 hover:bg-amber-50 rounded-lg transition-all"
                                title="Edit"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                onClick={() => deleteAppointment(apt.id)}
                                className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                title="Cancel"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Physiotherapy;
