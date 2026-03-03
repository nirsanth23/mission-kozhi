import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import NurseLayout from "../../components/layout/NurseLayout";

export default function NurseEditAppointment() {
    const { id } = useParams();
    const navigate = useNavigate();

    // Mock data simulation - in a real app this would come from an API based on ID
    const [formData, setFormData] = useState({
        patientName: "Loading...",
        patientId: "",
        doctor: "",
        date: "",
        time: "",
        status: "Scheduled",
        notes: ""
    });

    useEffect(() => {
        // Simulate fetching data
        // For demo purposes, we just pre-fill with some generic data + ID
        setFormData({
            patientName: "Nirsanth", // Mocked name matching the dashboard example
            patientId: "HMS-18",
            doctor: "Dr. Perera",
            date: "2025-03-26",
            time: "09:00",
            status: "Scheduled",
            notes: "Routine checkup following previous treatment."
        });
    }, [id]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        // Simulate API call
        console.log("Saving appointment update:", formData);
        alert("✅ Appointment details updated successfully!");
        navigate("/nurse"); // Go back to dashboard
    };

    return (
        <NurseLayout title="Edit Appointment">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 max-w-2xl mx-auto">
                <h2 className="text-lg font-bold text-gray-800 mb-6 border-b pb-4">
                    Edit Appointment Details — <span className="text-labBlue">#{id}</span>
                </h2>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Read Only Fields */}
                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Patient Name</label>
                            <div className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-700 font-medium cursor-not-allowed">
                                {formData.patientName}
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Patient ID</label>
                            <div className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-700 font-medium cursor-not-allowed">
                                {formData.patientId}
                            </div>
                        </div>
                    </div>

                    {/* Editable Fields */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Assigned Doctor</label>
                        <select
                            name="doctor"
                            value={formData.doctor}
                            onChange={handleChange}
                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition"
                        >
                            <option>Dr. Perera</option>
                            <option>Dr. Sarah Johnson</option>
                            <option>Dr. Emily Chen</option>
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Date</label>
                            <input
                                type="date"
                                name="date"
                                value={formData.date}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Time</label>
                            <input
                                type="time"
                                name="time"
                                value={formData.time}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition"
                        >
                            <option value="Scheduled">Scheduled</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                            <option value="No Show">No Show</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Clinical Notes (Optional)</label>
                        <textarea
                            name="notes"
                            rows={4}
                            value={formData.notes}
                            onChange={handleChange}
                            placeholder="Add any pre-appointment notes here..."
                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition resize-none"
                        />
                    </div>

                    <div className="flex justify-end gap-4 pt-4">
                        <button
                            type="button"
                            onClick={() => navigate("/nurse")}
                            className="px-6 py-2.5 rounded-xl border border-gray-400 bg-white text-black font-semibold hover:bg-gray-50 transition"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-8 py-2.5 rounded-xl bg-labBlue text-white font-bold shadow-md hover:bg-labBlueHover active:scale-95 transition"
                        >
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>
        </NurseLayout>
    );
}
