import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FlaskConical, CheckCircle, Clock, AlertCircle, Plus, Eye } from "lucide-react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseLabIntegration() {
  const [labRequests, setLabRequests] = useState([]);
  const [labResults, setLabResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("requests");

  useEffect(() => {
    fetchLabData();
  }, []);

  const fetchLabData = async () => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      const [requestsResponse, resultsResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/nurse/lab/requests`, { headers }),
        axios.get(`${API_BASE_URL}/api/nurse/lab/results`, { headers })
      ]);

      setLabRequests(requestsResponse.data);
      setLabResults(resultsResponse.data);
    } catch (error) {
      console.error("Error fetching lab data:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateRequestStatus = async (id, status) => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      await axios.put(`${API_BASE_URL}/api/nurse/lab/requests/${id}/status`, { status }, { headers });
      fetchLabData(); // Refresh the data
    } catch (error) {
      console.error("Error updating request status:", error);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "COMPLETED":
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case "PENDING":
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case "APPROVED":
        return <CheckCircle className="w-5 h-5 text-blue-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "COMPLETED":
        return "bg-green-100 text-green-800";
      case "PENDING":
        return "bg-yellow-100 text-yellow-800";
      case "APPROVED":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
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
          <h1 className="text-2xl font-bold text-gray-900">Lab Integration</h1>
          <Link
            to="/nurse/lab/request"
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Request Lab Test
          </Link>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab("requests")}
            className={`px-4 py-2 rounded-lg ${
              activeTab === "requests"
                ? "bg-blue-600 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Lab Requests ({labRequests.length})
          </button>
          <button
            onClick={() => setActiveTab("results")}
            className={`px-4 py-2 rounded-lg ${
              activeTab === "results"
                ? "bg-blue-600 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Lab Results ({labResults.length})
          </button>
        </div>

        {/* Lab Requests Tab */}
        {activeTab === "requests" && (
          <div className="space-y-4">
            {labRequests.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No lab requests found.
              </div>
            ) : (
              labRequests.map((request) => (
                <div key={request.id} className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      {getStatusIcon(request.status)}
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {request.testName}
                        </h3>
                        <p className="text-gray-600">Patient: {request.patientName}</p>
                        <p className="text-gray-600">Priority: {request.priority}</p>
                        <p className="text-gray-600">
                          Requested: {new Date(request.requestedAt).toLocaleString()}
                        </p>
                        {request.approvedAt && (
                          <p className="text-gray-600">
                            Approved: {new Date(request.approvedAt).toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(request.status)}`}>
                        {request.status}
                      </span>
                      {request.status === "PENDING" && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => updateRequestStatus(request.id, "APPROVED")}
                            className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => updateRequestStatus(request.id, "REJECTED")}
                            className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  {request.notes && (
                    <div className="mt-4 p-3 bg-gray-50 rounded">
                      <p className="text-sm text-gray-700">{request.notes}</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Lab Results Tab */}
        {activeTab === "results" && (
          <div className="space-y-4">
            {labResults.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No lab results found.
              </div>
            ) : (
              labResults.map((result) => (
                <div key={result.id} className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      {getStatusIcon(result.status)}
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {result.testName}
                        </h3>
                        <p className="text-gray-600">Patient: {result.patientName}</p>
                        <p className="text-gray-600">Result: {result.resultValue} {result.unit}</p>
                        <p className="text-gray-600">Reference Range: {result.referenceRange}</p>
                        <p className="text-gray-600">
                          Completed: {new Date(result.completedAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(result.status)}`}>
                        {result.status}
                      </span>
                      <button className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        View Details
                      </button>
                    </div>
                  </div>
                  {result.interpretation && (
                    <div className="mt-4 p-3 bg-gray-50 rounded">
                      <p className="text-sm text-gray-700"><strong>Interpretation:</strong> {result.interpretation}</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </NurseLayout>
  );
}