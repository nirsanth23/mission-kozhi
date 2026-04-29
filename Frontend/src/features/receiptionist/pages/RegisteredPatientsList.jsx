import React, { useState, useEffect, useMemo } from "react";
import { Search, Pencil, Trash2, Eye, X, ChevronDown, Save, ChevronLeft, ChevronRight } from "lucide-react";
import Swal from "sweetalert2";

export default function RegisteredPatientsList() {
  const [patients, setPatients] = useState([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Modals state
  const [viewingPatient, setViewingPatient] = useState(null);
  const [editingPatient, setEditingPatient] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [showPageDropdown, setShowPageDropdown] = useState(false);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const response = await fetch("/api/patients/all");
      if (response.ok) {
        const data = await response.json();
        data.sort((a, b) => {
           const d1 = new Date(Array.isArray(a.createdAt) ? Date.UTC(...a.createdAt) : a.createdAt);
           const d2 = new Date(Array.isArray(b.createdAt) ? Date.UTC(...b.createdAt) : b.createdAt);
           return d2 - d1;
        });
        setPatients(data);
      }
    } catch (err) {
      console.error("Failed to fetch patients", err);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return patients.filter((p) => {
      return (
        !q ||
        [p.patientId, p.name, p.nic, p.mobileNumber, p.email].some((v) =>
          String(v || "").toLowerCase().includes(q)
        )
      );
    });
  }, [patients, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const onDelete = async (row) => {
    const result = await Swal.fire({
      title: "Delete Patient?",
      html: `
        <div style="text-align: left; font-size: 14px; line-height: 1.6;">
          <p><strong>ID:</strong> ${row.patientId}</p>
          <p><strong>Name:</strong> ${row.name}</p>
          <p><strong>NIC:</strong> ${row.nic}</p>
        </div>
      `,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#C40E0E",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Yes, delete it!",
      borderRadius: "15px",
    });

    if (result.isConfirmed) {
      try {
        const res = await fetch(`/api/patients/${row.nic}`, { method: "DELETE" });
        if (res.ok) {
          setPatients((prev) => prev.filter((p) => p.nic !== row.nic));
          Swal.fire({
            title: "Deleted!",
            text: "Patient record has been removed.",
            icon: "success",
            timer: 1500,
            showConfirmButton: false,
          });
        } else {
          Swal.fire("Error", "Could not delete. Patient might have existing records.", "error");
        }
      } catch (e) {
        Swal.fire("Error", "An unexpected error occurred.", "error");
      }
    }
  };

  const openView = (row) => {
    setViewingPatient(row);
  };

  const openEdit = (row) => {
    setEditingPatient(row);
    setEditForm({ ...row });
  };

  const handleEditChange = (e) => {
    setEditForm({ ...editForm, [e.target.name]: e.target.value });
  };

  const saveEdit = async () => {
    try {
      const res = await fetch(`/api/patients/${editingPatient.nic}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      if (res.ok) {
        const updated = await res.json();
        setPatients((prev) => prev.map((p) => (p.nic === updated.nic ? updated : p)));
        setEditingPatient(null);
        Swal.fire({
          title: "Updated",
          text: "Patient details successfully updated.",
          icon: "success",
          timer: 1500,
          showConfirmButton: false,
        });
      } else {
        Swal.fire("Error", "Failed to update patient.", "error");
      }
    } catch (e) {
      Swal.fire("Error", "Could not save changes.", "error");
    }
  };

  return (
    <div className="mt-2 text-gray-900 font-medium">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="relative w-[280px]">
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search patients..."
              className="w-full rounded-lg border-[0.5px] border-[#1D242E] bg-[#E3EBF3] px-3 py-2 pr-10 text-sm outline-none placeholder:text-gray-500 focus:border-gray-300"
            />
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          </div>
        </div>
        <div className="text-sm text-gray-500 font-semibold">
          Total Patients: {patients.length}
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-white shadow-[0_8px_20px_rgba(0,0,0,0.08)] pt-4">
        <div className="mx-4 rounded-2xl bg-[#F1F1F1] px-6 py-4 grid grid-cols-[100px_1fr_120px_1fr_120px_80px_120px] gap-4 text-sm font-semibold text-gray-800">
          <div>Patient ID</div>
          <div>Name</div>
          <div>NIC</div>
          <div>Email</div>
          <div>Mobile</div>
          <div>Gender</div>
          <div className="text-right">Actions</div>
        </div>

        <div className="px-4 pb-4">
          <div className="mt-2 space-y-2 max-h-[500px] overflow-y-auto pr-2">
          {pagedRows.map((r, idx) => (
            <div
              key={r.nic}
              className="grid grid-cols-[100px_1fr_120px_1fr_120px_80px_120px] gap-4 items-center px-4 py-3 text-sm text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="font-semibold text-gray-900">{r.patientId}</div>
              <div className="truncate pr-2">{r.name}</div>
              <div>{r.nic}</div>
              <div className="truncate pr-2 text-gray-500">{r.email || "-"}</div>
              <div>{r.mobileNumber}</div>
              <div>{r.gender}</div>
              <div className="flex items-center justify-end gap-5">
                <button
                  onClick={() => openView(r)}
                  className="text-[#363BAE] hover:opacity-80 transition-opacity"
                  title="View"
                >
                  <Eye size={18} />
                </button>
                <button
                  onClick={() => openEdit(r)}
                  className="text-[#E4A812] hover:opacity-80 transition-opacity"
                  title="Edit"
                >
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => onDelete(r)}
                  className="text-[#C40E0E] hover:opacity-80 transition-opacity"
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
          {pagedRows.length === 0 && (
            <div className="py-10 text-center text-sm text-gray-500 font-medium">
              No registered patients found.
            </div>
          )}
          </div>
        </div>
      </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
            title="Previous"
            disabled={safePage === 1}
          >
            <ChevronLeft className="h-4 w-4 text-gray-600" />
          </button>

          <div className="relative">
            <button
              className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
              onClick={() => setShowPageDropdown((prev) => !prev)}
            >
              Page {String(safePage).padStart(2, "0")}
              <ChevronDown className="h-4 w-4 text-gray-600" />
            </button>
            {showPageDropdown && (
              <div className="absolute right-0 bottom-full mb-1 w-28 rounded-md border border-gray-200 bg-white py-1 shadow-lg z-10 max-h-48 overflow-y-auto">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => {
                      setPage(p);
                      setShowPageDropdown(false);
                    }}
                    className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-100 cursor-pointer ${
                      safePage === p ? "bg-gray-50 font-semibold text-[#53B4E4]" : "text-gray-700"
                    }`}
                  >
                    Page {String(p).padStart(2, "0")}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
            title="Next"
            disabled={safePage === totalPages}
          >
            <ChevronRight className="h-4 w-4 text-gray-600" />
          </button>
        </div>

      {/* VIEW MODAL (Matches 2nd photo style) */}
      {viewingPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setViewingPatient(null)} />
          <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl relative z-10 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 shrink-0">
              <h2 className="text-xl font-bold text-gray-900">Patient Details: {viewingPatient.patientId}</h2>
              <button onClick={() => setViewingPatient(null)} className="text-gray-400 hover:text-red-500 transition-colors">
                <X size={24} />
              </button>
            </div>
            <div className="p-8 overflow-y-auto">
              <div className="space-y-8">
                {/* Row 1 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <DetailBlock label="Patient ID" value={viewingPatient.patientId} />
                  <DetailBlock label="Name" value={viewingPatient.name} />
                </div>
                {/* Row 2 */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                  <DetailBlock label="NIC" value={viewingPatient.nic} />
                  <DetailBlock label="Gender" value={viewingPatient.gender} />
                  <DetailBlock label="Age" value={viewingPatient.age} />
                </div>
                {/* Row 3 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <DetailBlock label="Email" value={viewingPatient.email} />
                  <DetailBlock label="Mobile Number" value={viewingPatient.mobileNumber} />
                </div>
                {/* Row 4 */}
                <div>
                  <DetailBlock label="Address" value={viewingPatient.address} />
                </div>
                
                <h3 className="text-lg font-bold text-[#53B4E4] pt-4 pb-2 border-b border-gray-100">Emergency Contact Information</h3>
                
                {/* Row 5 */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                  <DetailBlock label="Contact Name" value={viewingPatient.emergencyName} />
                  <DetailBlock label="Relationship" value={viewingPatient.emergencyRelationship} />
                  <DetailBlock label="Mobile Number" value={viewingPatient.emergencyContact} />
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end shrink-0">
              <button
                onClick={() => setViewingPatient(null)}
                className="px-6 py-2.5 bg-[#53B4E4] text-white rounded-lg font-semibold hover:opacity-90"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setEditingPatient(null)} />
          <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl relative z-10 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 shrink-0">
              <h2 className="text-xl font-bold text-gray-900">Edit Patient: {editingPatient.patientId}</h2>
              <button onClick={() => setEditingPatient(null)} className="text-gray-400 hover:text-red-500 transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-8 overflow-y-auto">
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <FormField label="Patient ID">
                    <input disabled value={editForm.patientId || ""} className="w-full h-12 rounded-md border border-gray-200 bg-[#F0F5F9] px-3 font-medium text-gray-500 cursor-not-allowed" />
                  </FormField>
                  <FormField label="Name">
                    <input name="name" value={editForm.name || ""} onChange={handleEditChange} className="w-full h-12 rounded-md border border-gray-200 bg-white px-3 focus:border-[#53B4E4] focus:ring-1 focus:ring-[#53B4E4] outline-none" />
                  </FormField>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                  <FormField label="NIC">
                    <input name="nic" disabled value={editForm.nic || ""} className="w-full h-12 rounded-md border border-gray-200 bg-[#F0F5F9] px-3 font-medium text-gray-500 cursor-not-allowed" />
                  </FormField>

                  <FormField label="Gender">
                    <div className="relative">
                      <select name="gender" value={editForm.gender || ""} onChange={handleEditChange} className="w-full h-12 rounded-md border border-gray-200 bg-white px-3 focus:border-[#53B4E4] focus:ring-1 focus:ring-[#53B4E4] outline-none appearance-none">
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                      <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                    </div>
                  </FormField>

                  <FormField label="Age">
                    <input name="age" value={editForm.age || ""} onChange={handleEditChange} className="w-full h-12 rounded-md border border-gray-200 bg-white px-3 focus:border-[#53B4E4] outline-none" />
                  </FormField>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <FormField label="Email">
                    <input name="email" value={editForm.email || ""} onChange={handleEditChange} className="w-full h-12 rounded-md border border-gray-200 bg-white px-3 focus:border-[#53B4E4] outline-none" />
                  </FormField>
                  <FormField label="Mobile Number">
                    <input name="mobileNumber" value={editForm.mobileNumber || ""} onChange={handleEditChange} className="w-full h-12 rounded-md border border-gray-200 bg-white px-3 focus:border-[#53B4E4] outline-none" />
                  </FormField>
                </div>

                <FormField label="Address">
                  <input name="address" value={editForm.address || ""} onChange={handleEditChange} className="w-full h-12 rounded-md border border-gray-200 bg-white px-3 focus:border-[#53B4E4] outline-none" />
                </FormField>

                <h3 className="text-lg font-bold text-[#53B4E4] pt-4 pb-2 border-b border-gray-100">Emergency Contact Information</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                  <FormField label="Contact Name">
                    <input name="emergencyName" value={editForm.emergencyName || ""} onChange={handleEditChange} className="w-full h-12 rounded-md border border-gray-200 bg-white px-3 focus:border-[#53B4E4] outline-none" />
                  </FormField>
                  <FormField label="Relationship">
                    <input name="emergencyRelationship" value={editForm.emergencyRelationship || ""} onChange={handleEditChange} className="w-full h-12 rounded-md border border-gray-200 bg-white px-3 focus:border-[#53B4E4] outline-none" />
                  </FormField>
                  <FormField label="Mobile Number">
                    <input name="emergencyContact" value={editForm.emergencyContact || ""} onChange={handleEditChange} className="w-full h-12 rounded-md border border-gray-200 bg-white px-3 focus:border-[#53B4E4] outline-none" />
                  </FormField>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-100 flex justify-end gap-3 shrink-0">
              <button onClick={() => setEditingPatient(null)} className="px-6 py-2.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 rounded-lg font-semibold transition-colors">
                Cancel
              </button>
              <button onClick={saveEdit} className="flex items-center gap-2 px-6 py-2.5 bg-[#53B4E4] text-white rounded-lg font-semibold hover:bg-[#4a9fd6] transition-colors shadow-sm">
                <Save size={18} />
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

function DetailBlock({ label, value }) {
  return (
    <div className="space-y-1">
      <p className="text-sm font-semibold text-[#000000]">{label}</p>
      <div className="w-full h-12 rounded-md border border-gray-100 bg-[#E3EBF3]/40 px-3 flex items-center text-[#000000] font-medium">
        {value || "-"}
      </div>
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-gray-700">{label}</label>
      {children}
    </div>
  );
}
