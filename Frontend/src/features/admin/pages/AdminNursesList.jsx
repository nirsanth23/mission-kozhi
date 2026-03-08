import React, { useState, useEffect } from "react";
import { Pencil, Trash2, Plus, X } from "lucide-react";
import { getAllNurses, createNurse, updateNurse, deleteNurse } from "../../../services/adminService";

const fallbackNurses = [
  { id: 1, name: "Nirsanth", empId: "HMS-GM-18", department: "General Medicine", phoneNumber: "0761673051", status: "Available" },
  { id: 2, name: "Nirsanth", empId: "HMS-GM-18", department: "General Medicine", phoneNumber: "0761673051", status: "Unavailable" },
  { id: 3, name: "Nirsanth", empId: "HMS-GM-18", department: "General Medicine", phoneNumber: "0761673051", status: "Available" },
  { id: 4, name: "Nirsanth", empId: "HMS-GM-18", department: "General Medicine", phoneNumber: "0761673051", status: "Available" },
  { id: 5, name: "Nirsanth", empId: "HMS-GM-18", department: "General Medicine", phoneNumber: "0761673051", status: "Available" },
  { id: 6, name: "Nirsanth", empId: "HMS-GM-18", department: "General Medicine", phoneNumber: "0761673051", status: "Available" },
  { id: 7, name: "Nirsanth", empId: "HMS-GM-18", department: "General Medicine", phoneNumber: "0761673051", status: "Available" },
];

const AdminNursesList = () => {
  const [nurses, setNurses] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingNurse, setEditingNurse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [usingApi, setUsingApi] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    empId: "",
    department: "",
    phoneNumber: "",
    status: "Available",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;

  // Fetch nurses from API or fallback to static data
  const fetchNurses = async () => {
    try {
      const response = await getAllNurses();
      setNurses(response.data);
      setUsingApi(true);
    } catch (error) {
      console.log("Backend not available, using static data");
      setNurses(fallbackNurses);
      setUsingApi(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNurses();
  }, []);

  const totalPages = Math.ceil(nurses.length / itemsPerPage);
  const paginatedNurses = nurses.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAdd = () => {
    setFormData({ name: "", empId: "", department: "", phoneNumber: "", status: "Available" });
    setEditingNurse(null);
    setShowAddModal(true);
  };

  const handleEdit = (nurse) => {
    setFormData({
      name: nurse.name,
      empId: nurse.empId,
      department: nurse.department,
      phoneNumber: nurse.phoneNumber,
      status: nurse.status,
    });
    setEditingNurse(nurse.id);
    setShowAddModal(true);
  };

  const handleDelete = async (id) => {
    if (usingApi) {
      try {
        await deleteNurse(id);
        fetchNurses();
      } catch (error) {
        console.error("Delete failed:", error);
      }
    } else {
      setNurses(nurses.filter((n) => n.id !== id));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (usingApi) {
      try {
        if (editingNurse) {
          await updateNurse(editingNurse, formData);
        } else {
          await createNurse(formData);
        }
        fetchNurses();
      } catch (error) {
        console.error("Save failed:", error);
      }
    } else {
      if (editingNurse) {
        setNurses(
          nurses.map((n) =>
            n.id === editingNurse ? { ...n, ...formData } : n
          )
        );
      } else {
        const newNurse = { id: Date.now(), ...formData };
        setNurses([...nurses, newNurse]);
      }
    }
    setShowAddModal(false);
    setEditingNurse(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-[14px] text-gray-500">Loading nurses...</div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <div>
          <h1 className="text-[24px] font-bold text-gray-900">List Of Nurses</h1>
          <p className="text-[14px] text-gray-500">
            There is the latest update for the last 7 days. check now
          </p>
        </div>
        <button
          onClick={handleAdd}
          className="flex items-center gap-2 bg-[#4FC3F7] hover:bg-[#39B0E6] text-white px-5 py-2.5 rounded-[10px] text-[14px] font-medium transition-colors"
        >
          <Plus size={16} />
          Add Nurse
        </button>
      </div>

      {/* API Status Banner */}
      {!usingApi && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-[10px] px-4 py-2 mb-3 text-[12px] text-yellow-700">
          ⚠️ Backend not connected — showing demo data. Start the Spring Boot server to enable live data.
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mt-2">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-[18px] font-semibold text-gray-900">Nurses</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-6 py-3 text-[14px] font-semibold text-gray-700">Name</th>
                <th className="text-left px-6 py-3 text-[14px] font-semibold text-gray-700">ID</th>
                <th className="text-left px-6 py-3 text-[14px] font-semibold text-gray-700">Department</th>
                <th className="text-left px-6 py-3 text-[14px] font-semibold text-gray-700">Phone Number</th>
                <th className="text-left px-6 py-3 text-[14px] font-semibold text-gray-700">Availability Status</th>
                <th className="text-center px-6 py-3 text-[14px] font-semibold text-gray-700"></th>
              </tr>
            </thead>
            <tbody>
              {paginatedNurses.map((nurse) => (
                <tr
                  key={nurse.id}
                  className="border-b border-gray-50 hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4 text-[14px] text-gray-800">{nurse.name}</td>
                  <td className="px-6 py-4 text-[14px] text-gray-600">{nurse.empId}</td>
                  <td className="px-6 py-4 text-[14px] text-gray-600">{nurse.department}</td>
                  <td className="px-6 py-4 text-[14px] text-gray-600">{nurse.phoneNumber}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-block px-4 py-1.5 rounded-full text-[12px] font-medium text-white
                        ${nurse.status === "Available" ? "bg-[#4FC3F7]" : "bg-[#EF5350]"}`}
                    >
                      {nurse.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-3">
                      <button
                        onClick={() => handleEdit(nurse)}
                        className="text-[#FFA726] hover:text-[#F57C00] transition-colors"
                        title="Edit"
                      >
                        <Pencil size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(nurse.id)}
                        className="text-[#EF5350] hover:text-[#D32F2F] transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-end px-6 py-4 border-t border-gray-100 gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 text-[14px] text-gray-500 hover:text-gray-800 disabled:opacity-40 transition-colors"
            >
              &lt;
            </button>
            <span className="text-[14px] text-gray-600">
              Page {String(currentPage).padStart(2, "0")} 
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 text-[14px] text-gray-500 hover:text-gray-800 disabled:opacity-40 transition-colors"
            >
              &gt;
            </button>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-[18px] font-semibold text-gray-900">
                {editingNurse ? "Edit Nurse" : "Add New Nurse"}
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] focus:border-transparent"
                  placeholder="Enter nurse name"
                />
              </div>
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">ID</label>
                <input
                  type="text"
                  name="empId"
                  value={formData.empId}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] focus:border-transparent"
                  placeholder="e.g., HMS-GM-18"
                />
              </div>
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Department</label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] focus:border-transparent"
                  placeholder="e.g., General Medicine"
                />
              </div>
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] focus:border-transparent"
                  placeholder="e.g., 0761673051"
                />
              </div>
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Availability</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] focus:border-transparent"
                >
                  <option value="Available">Available</option>
                  <option value="Unavailable">Unavailable</option>
                </select>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-[10px] text-[14px] font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-[#4FC3F7] text-white rounded-[10px] text-[14px] font-medium hover:bg-[#39B0E6] transition-colors"
                >
                  {editingNurse ? "Save Changes" : "Add Nurse"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminNursesList;
