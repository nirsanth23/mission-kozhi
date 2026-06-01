import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { CheckCircle2, ChevronRight, PencilLine, Plus, X } from 'lucide-react';
import { Link } from 'react-router-dom';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const emptyDepartment = {
  id: null,
  name: '',
  type: '',
  description: '',
  active: true,
};

function DepartmentLabSettings() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
  const [newDepartment, setNewDepartment] = useState(emptyDepartment);
  const isEditing = newDepartment.id !== null;

  const fetchDepartments = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await axios.get(`${API_BASE_URL}/api/admin/settings/departments`);
      setDepartments(Array.isArray(response.data) ? response.data : []);
    } catch {
      setError('Could not load departments. Please check backend connection.');
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const openCreateModal = () => {
    setMessage('');
    setError('');
    setNewDepartment(emptyDepartment);
    setShowAddModal(true);
  };

  const openEditModal = (department) => {
    setMessage('');
    setError('');
    setNewDepartment({
      id: department.id,
      name: department.name || '',
      type: department.type || '',
      description: department.description || '',
      active: department.status === 'active',
    });
    setShowAddModal(true);
  };

  const closeModal = () => {
    if (saving) {
      return;
    }
    setShowAddModal(false);
    setNewDepartment(emptyDepartment);
  };

  const saveDepartment = async () => {
    if (!newDepartment.name.trim() || !newDepartment.type.trim() || !newDepartment.description.trim()) {
      setError('Please fill all department fields before saving.');
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    const payload = {
      name: newDepartment.name.trim(),
      type: newDepartment.type.trim(),
      description: newDepartment.description.trim(),
      status: newDepartment.active ? 'active' : 'inactive',
    };

    try {
      if (isEditing) {
        await axios.put(`${API_BASE_URL}/api/admin/settings/departments/${newDepartment.id}`, payload);
        setMessage('Department updated successfully.');
      } else {
        await axios.post(`${API_BASE_URL}/api/admin/settings/departments`, payload);
        setMessage('Department added successfully.');
      }

      setShowAddModal(false);
      setNewDepartment(emptyDepartment);
      await fetchDepartments();
    } catch {
      setError('Could not save department. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const enableDepartment = async (id) => {
    setError('');
    setMessage('');
    try {
      await axios.patch(`${API_BASE_URL}/api/admin/settings/departments/${id}/status`, { status: 'active' });
      setMessage('Department enabled successfully.');
      await fetchDepartments();
    } catch {
      setError('Could not enable department. Please try again.');
    }
  };

  const deleteDepartment = async () => {
    if (!isEditing || !newDepartment.id || saving) {
      return;
    }

    setShowDeleteConfirm(true);
  };

  const confirmDeleteDepartment = async () => {
    if (!isEditing || !newDepartment.id) {
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    try {
      await axios.delete(`${API_BASE_URL}/api/admin/settings/departments/${newDepartment.id}`);
      setShowDeleteConfirm(false);
      setShowAddModal(false);
      setNewDepartment(emptyDepartment);
      setMessage('Department deleted successfully.');
      setShowDeleteSuccess(true);
      await fetchDepartments();
    } catch {
      setError('Could not delete department. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const cancelDeleteDepartment = () => {
    if (saving) {
      return;
    }
    setShowDeleteConfirm(false);
  };

  return (
    <section className="flex h-full w-full flex-col gap-4 overflow-hidden">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5 text-[17px] font-semibold text-[#9097a1]">
          <Link to="/admin/settings" className="transition hover:text-[#57b6e6]">Settings</Link>
          <ChevronRight size={16} />
          <h1 className="font-bold text-[#111318]">Manage Departments</h1>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#57b6e6] px-5 py-2.5 text-[14px] font-semibold text-white"
        >
          <Plus size={16} />
          Add Department
        </button>
      </header>

      <section className="min-h-0 flex-1 rounded-[18px] border border-[#dce3ea] bg-white p-3 shadow-[0_8px_24px_rgba(24,39,75,0.08)]">
        <div className="h-full overflow-hidden rounded-[14px] border border-[#e2e8ef] bg-white">
          <table className="w-full table-fixed text-left text-[16px]">
            <thead>
              <tr className="bg-[#f5f6f8] text-[#242938]">
                <th className="w-[22%] px-5 py-3 font-semibold">Department Name</th>
                <th className="w-[16%] px-5 py-3 font-semibold">Type</th>
                <th className="w-[33%] px-5 py-3 font-semibold">Description</th>
                <th className="w-[14%] px-5 py-3 font-semibold">Status</th>
                <th className="w-[15%] px-5 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr className="border-t border-[#edf0f4] text-[#2d3440]">
                  <td className="px-5 py-5" colSpan={5}>Loading departments...</td>
                </tr>
              )}

              {!loading && departments.length === 0 && (
                <tr className="border-t border-[#edf0f4] text-[#2d3440]">
                  <td className="px-5 py-5" colSpan={5}>No departments yet.</td>
                </tr>
              )}

              {departments.map((row) => {
                const active = row.status === 'active';

                return (
                  <tr key={row.id} className="border-t border-[#edf0f4] text-[#2d3440]">
                    <td className="px-5 py-5">{row.name}</td>
                    <td className="px-5 py-5 text-[#4b5563]">{row.type}</td>
                    <td className="px-5 py-5 text-[#4b5563]">{row.description}</td>
                    <td className="px-5 py-5">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-[15px] font-semibold ${
                          active ? 'bg-[#2fb071] text-white' : 'bg-[#d73b3f] text-white'
                        }`}
                      >
                        {active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-5">
                      <button
                        type="button"
                        onClick={() => (active ? openEditModal(row) : enableDepartment(row.id))}
                        className={`inline-flex items-center gap-1.5 text-[16px] font-medium ${
                          active ? 'text-[#57b6e6]' : 'text-[#2fb071]'
                        }`}
                      >
                        {active ? <PencilLine size={15} /> : <CheckCircle2 size={15} />}
                        {active ? 'Edit' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {error && <p className="text-[14px] font-medium text-red-600">{error}</p>}
      {message && <p className="text-[14px] font-medium text-green-700">{message}</p>}

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 px-4">
          <div className="w-full max-w-[410px] rounded-[10px] border border-[#d8dbe0] bg-white shadow-[0_12px_30px_rgba(15,23,42,0.25)]">
            <div className="flex items-center justify-between border-b border-[#dde3ea] px-5 py-4">
              <h2 className="text-[36px] font-semibold text-[#111318]">{isEditing ? 'Edit Department' : 'Add Department'}</h2>
              <button
                type="button"
                onClick={closeModal}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#98a2b3] text-[#374151]"
                aria-label="Close add department modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 px-5 py-4">
              <label className="block">
                <span className="mb-1.5 block text-[16px] font-semibold text-[#1f2937]">Department Name</span>
                <input
                  value={newDepartment.name}
                  onChange={(e) => setNewDepartment((prev) => ({ ...prev, name: e.target.value }))}
                  className="h-12 w-full rounded-md border border-[#b7c3cf] bg-[#e8eef5] px-3 text-[15px] outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[16px] font-semibold text-[#1f2937]">Department Type</span>
                <input
                  value={newDepartment.type}
                  onChange={(e) => setNewDepartment((prev) => ({ ...prev, type: e.target.value }))}
                  className="h-12 w-full rounded-md border border-[#b7c3cf] bg-[#e8eef5] px-3 text-[15px] outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[16px] font-semibold text-[#1f2937]">Description</span>
                <textarea
                  value={newDepartment.description}
                  onChange={(e) => setNewDepartment((prev) => ({ ...prev, description: e.target.value }))}
                  className="h-24 w-full resize-none rounded-md border border-[#b7c3cf] bg-[#e8eef5] px-3 py-2 text-[15px] outline-none"
                />
              </label>

              <div className="flex items-center justify-between border-b border-[#dde3ea] pb-4">
                <span className="text-[16px] font-semibold text-[#1f2937]">Status</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setNewDepartment((prev) => ({ ...prev, active: !prev.active }))}
                    className={`relative inline-flex h-7 w-12 items-center rounded-md border transition ${
                      newDepartment.active ? 'border-[#57b6e6] bg-[#57b6e6]' : 'border-[#cbd5e1] bg-[#cbd5e1]'
                    }`}
                    aria-label="Toggle status"
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-sm bg-white transition ${
                        newDepartment.active ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <span className="text-[16px] font-semibold text-[#1f2937]">{newDepartment.active ? 'Active' : 'Inactive'}</span>
                </div>
              </div>

              <div className={`grid gap-3 ${isEditing ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {isEditing && (
                  <button
                    type="button"
                    onClick={deleteDepartment}
                    disabled={saving}
                    className="h-11 rounded-[10px] bg-[#d73b3f] text-[16px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    Delete
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeModal}
                  className="h-11 rounded-[10px] border border-[#d0d7e1] bg-white text-[16px] font-semibold text-[#1f2937]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveDepartment}
                  disabled={saving}
                  className="h-11 rounded-[10px] bg-[#57b6e6] text-[16px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-900/30 px-4 backdrop-blur-[1px]">
          <div className="flex w-[450px] max-w-full flex-col items-center justify-center rounded-[2rem] bg-white px-8 py-12 text-center shadow-2xl">
            <h3 className="mb-2 text-[32px] font-extrabold tracking-tight text-[#D84B4B]">Delete?</h3>
            <p className="mb-8 text-center text-[15px] leading-tight text-gray-500">
              Delete this department from
              <br />
              hospital settings?
            </p>
            <div className="grid w-full max-w-[320px] grid-cols-2 gap-4">
              <button
                type="button"
                onClick={cancelDeleteDepartment}
                disabled={saving}
                className="rounded-xl border border-[#c0c6ce] bg-white px-4 py-3 text-[15px] font-bold text-[#535a69] shadow-sm outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-70"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteDepartment}
                disabled={saving}
                className="rounded-xl bg-[#D84B4B] px-4 py-3 text-[15px] font-bold text-white shadow-sm outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-70"
              >
                {saving ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteSuccess && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-900/30 px-4 backdrop-blur-[1px]">
          <div className="flex w-[450px] max-w-full flex-col items-center justify-center rounded-[2rem] bg-white px-8 py-12 text-center shadow-2xl">
            <h3 className="mb-2 text-[32px] font-extrabold tracking-tight text-[#00C853]">Success!</h3>
            <p className="mb-8 text-center text-[15px] leading-tight text-gray-500">
              Department deleted
              <br />
              successfully
            </p>
            <button
              type="button"
              onClick={() => setShowDeleteSuccess(false)}
              className="w-[200px] rounded-xl bg-[#53B4E4] py-3 text-[15px] font-bold text-white shadow-sm outline-none transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default DepartmentLabSettings;
