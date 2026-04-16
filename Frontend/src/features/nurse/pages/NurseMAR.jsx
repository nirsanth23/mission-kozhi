import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Pill, Clock, CheckCircle, AlertCircle, Plus } from "lucide-react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseMAR() {
  const [medications, setMedications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all"); // all, pending, completed, overdue

  useEffect(() => {
    fetchMedications();
  }, []);

  const fetchMedications = async () => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      const response = await axios.get(`${API_BASE_URL}/api/nurse/mar/medications`, { headers });
      setMedications(response.data);
    } catch (error) {
      console.error("Error fetching medications:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateMedicationStatus = async (id, status) => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      await axios.put(`${API_BASE_URL}/api/nurse/mar/medications/${id}/status`, { status }, { headers });
      fetchMedications(); // Refresh the list
    } catch (error) {
      console.error("Error updating medication status:", error);
    }
  };

  const filteredMedications = medications.filter(med => {
    if (filter === "all") return true;
    if (filter === "pending") return med.status === "SCHEDULED";
    if (filter === "completed") return med.status === "ADMINISTERED";
    if (filter === "overdue") return med.status === "OVERDUE";
    return true;
  });

  const getStatusIcon = (status) => {
    switch (status) {
      case "ADMINISTERED":
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case "OVERDUE":
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-yellow-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "ADMINISTERED":
        return "bg-green-100 text-green-800";
      case "OVERDUE":
        return "bg-red-100 text-red-800";
      default:
        return "bg-yellow-100 text-yellow-800";
    }
  };

  if (loading) {
    return (
      <NurseLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </NurseLayout>
    );
  }

  return (
    <NurseLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Medication Administration Record (MAR)</h1>
          <Link
            to="/nurse/mar/add"
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Medication
          </Link>
        </div>

        {/* Filter Buttons */}
        <div className="flex gap-2 mb-6">
          {["all", "pending", "completed", "overdue"].map((filterType) => (
            <button
              key={filterType}
              onClick={() => setFilter(filterType)}
              className={`px-4 py-2 rounded-lg capitalize ${
                filter === filterType
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {filterType}
            </button>
          ))}
        </div>

        {/* Medications List */}
        <div className="space-y-4">
          {filteredMedications.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No medications found for the selected filter.
            </div>
          ) : (
            filteredMedications.map((med) => (
              <div key={med.id} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    {getStatusIcon(med.status)}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {med.medicationName}
                      </h3>
                      <p className="text-gray-600">Patient: {med.patientName}</p>
                      <p className="text-gray-600">Dosage: {med.dosage}</p>
                      <p className="text-gray-600">Route: {med.route}</p>
                      <p className="text-gray-600">
                        Scheduled: {new Date(med.scheduledTime).toLocaleString()}
                      </p>
                      {med.administeredTime && (
                        <p className="text-gray-600">
                          Administered: {new Date(med.administeredTime).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(med.status)}`}>
                      {med.status}
                    </span>
                    {med.status === "SCHEDULED" && (
                      <button
                        onClick={() => updateMedicationStatus(med.id, "ADMINISTERED")}
                        className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                      >
                        Mark as Administered
                      </button>
                    )}
                  </div>
                </div>
                {med.notes && (
                  <div className="mt-4 p-3 bg-gray-50 rounded">
                    <p className="text-sm text-gray-700">{med.notes}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </NurseLayout>
  );
}