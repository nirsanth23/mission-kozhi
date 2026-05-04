import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { MessageSquare, UserCheck, UserX, Send, Plus } from "lucide-react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseDoctorCoordination() {
  const [messages, setMessages] = useState([]);
  const [transferApprovals, setTransferApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("messages");
  const [newMessage, setNewMessage] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState("");

  useEffect(() => {
    fetchCoordinationData();
  }, []);

  // WHY: Fetches both clinical messages and transfer requests simultaneously using Promise.all for better performance.
  const fetchCoordinationData = async () => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      const [messagesResponse, transfersResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/nurse/coordination/messages`, { headers }),
        axios.get(`${API_BASE_URL}/api/nurse/coordination/transfers`, { headers })
      ]);

      setMessages(messagesResponse.data);
      setTransferApprovals(transfersResponse.data);
    } catch (error) {
      console.error("Error fetching coordination data:", error);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedDoctor) return;

    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      await axios.post(`${API_BASE_URL}/api/nurse/coordination/messages`, {
        doctorId: selectedDoctor,
        message: newMessage
      }, { headers });

      setNewMessage("");
      setSelectedDoctor("");
      fetchCoordinationData(); // Refresh messages
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  // WHY: This allows nurses to confirm or deny patient transfers requested by doctors, ensuring ward availability before moving.
  const updateTransferStatus = async (id, status) => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      await axios.put(`${API_BASE_URL}/api/nurse/coordination/transfers/${id}/status`, { status }, { headers });
      fetchCoordinationData(); // Refresh transfers
    } catch (error) {
      console.error("Error updating transfer status:", error);
    }
  };

  const getTransferStatusIcon = (status) => {
    switch (status) {
      case "APPROVED":
        return <UserCheck className="w-5 h-5 text-green-500" />;
      case "REJECTED":
        return <UserX className="w-5 h-5 text-red-500" />;
      default:
        return <MessageSquare className="w-5 h-5 text-yellow-500" />;
    }
  };

  const getTransferStatusColor = (status) => {
    switch (status) {
      case "APPROVED":
        return "bg-green-100 text-green-800";
      case "REJECTED":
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
          <h1 className="text-2xl font-bold text-gray-900">Doctor Coordination</h1>
          <Link
            to="/nurse/coordination/transfer"
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Request Transfer
          </Link>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab("messages")}
            className={`px-4 py-2 rounded-lg ${
              activeTab === "messages"
                ? "bg-blue-600 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Messages ({messages.length})
          </button>
          <button
            onClick={() => setActiveTab("transfers")}
            className={`px-4 py-2 rounded-lg ${
              activeTab === "transfers"
                ? "bg-blue-600 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Transfer Approvals ({transferApprovals.length})
          </button>
        </div>

        {/* Messages Tab */}
        {activeTab === "messages" && (
          <div className="space-y-6">
            {/* Send New Message */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Send Message to Doctor</h3>
              <div className="space-y-4">
                <select
                  value={selectedDoctor}
                  onChange={(e) => setSelectedDoctor(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Doctor</option>
                  {/* This would be populated from API */}
                  <option value="1">Dr. Smith</option>
                  <option value="2">Dr. Johnson</option>
                  <option value="3">Dr. Williams</option>
                </select>
                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                />
                <button
                  onClick={sendMessage}
                  disabled={!newMessage.trim() || !selectedDoctor}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  Send Message
                </button>
              </div>
            </div>

            {/* Messages List */}
            <div className="space-y-4">
              {messages.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No messages found.
                </div>
              ) : (
                messages.map((message) => (
                  <div key={message.id} className="bg-white rounded-lg shadow-md p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {message.senderType === "NURSE" ? "To Dr." : "From Dr."} {message.doctorName}
                        </h3>
                        <p className="text-gray-600">
                          {new Date(message.sentAt).toLocaleString()}
                        </p>
                        <div className="mt-3 p-3 bg-gray-50 rounded">
                          <p className="text-gray-700">{message.message}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          message.senderType === "NURSE" ? "bg-blue-100 text-blue-800" : "bg-green-100 text-green-800"
                        }`}>
                          {message.senderType === "NURSE" ? "Sent" : "Received"}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Transfer Approvals Tab */}
        {activeTab === "transfers" && (
          <div className="space-y-4">
            {transferApprovals.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No transfer requests found.
              </div>
            ) : (
              transferApprovals.map((transfer) => (
                <div key={transfer.id} className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      {getTransferStatusIcon(transfer.status)}
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          Patient Transfer Request
                        </h3>
                        <p className="text-gray-600">Patient: {transfer.patientName}</p>
                        <p className="text-gray-600">From: {transfer.fromWard}</p>
                        <p className="text-gray-600">To: {transfer.toWard}</p>
                        <p className="text-gray-600">Reason: {transfer.reason}</p>
                        <p className="text-gray-600">
                          Requested: {new Date(transfer.requestedAt).toLocaleString()}
                        </p>
                        {transfer.approvedAt && (
                          <p className="text-gray-600">
                            Approved: {new Date(transfer.approvedAt).toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getTransferStatusColor(transfer.status)}`}>
                        {transfer.status}
                      </span>
                      {transfer.status === "PENDING" && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => updateTransferStatus(transfer.id, "APPROVED")}
                            className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => updateTransferStatus(transfer.id, "REJECTED")}
                            className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  {transfer.notes && (
                    <div className="mt-4 p-3 bg-gray-50 rounded">
                      <p className="text-sm text-gray-700">{transfer.notes}</p>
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
