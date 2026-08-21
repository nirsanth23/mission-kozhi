import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  Eye,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  SquarePen,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const permissionCatalog = {
  'Patient Management': ['View Patients', 'Create Patient', 'Edit Patient', 'Discharge Patient'],
  'Appointment Management': ['View Appointments', 'Schedule Appointment', 'Edit Appointment', 'Cancel Appointment'],
  'Lab Management': ['View Lab Orders', 'Create Lab Order', 'Update Lab Results', 'Approve Reports'],
  Pharmacy: ['View Prescriptions', 'Dispense Medication', 'Manage Inventory'],
  'Staff Management': ['View Staff', 'Add Staff', 'Edit Staff', 'Assign Shifts'],
  Billing: ['View Bills', 'Generate Invoice', 'Approve Payments', 'Refund Payments'],
  'System Settings': ['Access Settings', 'Manage Roles', 'Backup Data', 'Audit Logs'],
};

const createPermissionState = () => (
  Object.fromEntries(
    Object.entries(permissionCatalog).map(([category, items]) => [
      category,
      Object.fromEntries(items.map((item) => [item, false])),
    ])
  )
);

const normalizePermissionsState = (permissions) => {
  const base = createPermissionState();

  if (!permissions) {
    return base;
  }

  Object.entries(permissionCatalog).forEach(([category, items]) => {
    items.forEach((item) => {
      base[category][item] = Boolean(permissions?.[category]?.[item]);
    });
  });

  return base;
};

const createEmptyRoleForm = () => ({
  id: null,
  name: '',
  description: '',
  status: 'Active',
  usersAssigned: 0,
  permissions: createPermissionState(),
});

const buildPermissionSummary = (permissions) => {
  const enabledGroups = Object.entries(permissions)
    .map(([category, values]) => ({
      category,
      count: Object.values(values).filter(Boolean).length,
    }))
    .filter((group) => group.count > 0);

  if (!enabledGroups.length) {
    return 'No permissions selected';
  }

  return enabledGroups
    .slice(0, 3)
    .map((group) => `${group.category.replace(' Management', '')} (${group.count})`)
    .join(', ');
};

function RoleManagement() {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortValue, setSortValue] = useState('name-asc');
  const [selectedRole, setSelectedRole] = useState(null);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [roleForm, setRoleForm] = useState(createEmptyRoleForm());
  const [saveError, setSaveError] = useState('');
  const [pageError, setPageError] = useState('');
  const [pageMessage, setPageMessage] = useState('');

  const fetchRoles = async () => {
    setLoading(true);
    setPageError('');

    try {
      const response = await axios.get(`${API_BASE_URL}/api/admin/settings/roles`);
      const normalizedRoles = Array.isArray(response.data)
        ? response.data.map((role) => ({
            id: role.id,
            name: role.name || '',
            description: role.description || '',
            usersAssigned: Number(role.usersAssigned || 0),
            status: role.status === 'Inactive' ? 'Inactive' : 'Active',
            permissions: normalizePermissionsState(role.permissions),
          }))
        : [];

      setRoles(normalizedRoles);
    } catch {
      setRoles([]);
      setPageError('Could not load role management data. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  const filteredRoles = roles
    .filter((role) => {
      const matchesSearch = [role.name, role.description, buildPermissionSummary(role.permissions)]
        .join(' ')
        .toLowerCase()
        .includes(searchTerm.trim().toLowerCase());

      const matchesStatus = statusFilter === 'All' || role.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((first, second) => {
      switch (sortValue) {
        case 'name-desc':
          return second.name.localeCompare(first.name);
        case 'users-desc':
          return second.usersAssigned - first.usersAssigned;
        case 'users-asc':
          return first.usersAssigned - second.usersAssigned;
        case 'status':
          return first.status.localeCompare(second.status) || first.name.localeCompare(second.name);
        case 'name-asc':
        default:
          return first.name.localeCompare(second.name);
      }
    });

  const openCreateRoleModal = () => {
    setPageMessage('');
    setSaveError('');
    setRoleForm(createEmptyRoleForm());
    setShowRoleModal(true);
  };

  const openEditRoleModal = (role) => {
    setPageMessage('');
    setSaveError('');
    setRoleForm({
      id: role.id,
      name: role.name,
      description: role.description,
      status: role.status,
      usersAssigned: role.usersAssigned,
      permissions: JSON.parse(JSON.stringify(role.permissions)),
    });
    setShowRoleModal(true);
  };

  const openPermissionsModal = (role) => {
    setSelectedRole(role);
    setShowPermissionsModal(true);
  };

  const openDeleteModal = (role) => {
    setSelectedRole(role);
    setShowDeleteModal(true);
  };

  const closeRoleModal = () => {
    if (submitting) {
      return;
    }
    setShowRoleModal(false);
    setRoleForm(createEmptyRoleForm());
    setSaveError('');
  };

  const toggleRoleFormPermission = (category, permission) => {
    setRoleForm((current) => ({
      ...current,
      permissions: {
        ...current.permissions,
        [category]: {
          ...current.permissions[category],
          [permission]: !current.permissions[category][permission],
        },
      },
    }));
  };

  const saveRole = async () => {
    if (!roleForm.name.trim() || !roleForm.description.trim()) {
      setSaveError('Role name and description are required.');
      return;
    }

    setSubmitting(true);
    setSaveError('');
    setPageError('');
    setPageMessage('');

    const payload = {
      name: roleForm.name.trim(),
      description: roleForm.description.trim(),
      usersAssigned: roleForm.usersAssigned,
      status: roleForm.status,
      permissions: roleForm.permissions,
    };

    try {
      if (roleForm.id) {
        await axios.put(`${API_BASE_URL}/api/admin/settings/roles/${roleForm.id}`, payload);
        setPageMessage('Role updated successfully.');
      } else {
        await axios.post(`${API_BASE_URL}/api/admin/settings/roles`, payload);
        setPageMessage('Role created successfully.');
      }

      setShowRoleModal(false);
      setRoleForm(createEmptyRoleForm());
      await fetchRoles();
    } catch (apiError) {
      const backendMessage = apiError?.response?.data?.message;
      setSaveError(backendMessage || 'Could not save role. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteRole = async () => {
    if (!selectedRole) {
      return;
    }

    setSubmitting(true);
    setPageError('');
    setPageMessage('');

    try {
      await axios.delete(`${API_BASE_URL}/api/admin/settings/roles/${selectedRole.id}`);
      setShowDeleteModal(false);
      setSelectedRole(null);
      setPageMessage('Role deleted successfully.');
      await fetchRoles();
    } catch {
      setPageError('Could not delete role. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="flex h-full w-full flex-col gap-4 overflow-hidden">
      {/* Aligned Breadcrumbs and Create Button */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between mb-2">
        <div>
          <div className="flex items-center gap-2 text-[13px] font-semibold text-gray-400">
            <span>User & Role Management</span>
            <ChevronRight size={12} className="text-gray-300" />
            <span className="text-gray-600">Role Management</span>
          </div>
          <h1 className="text-2xl font-bold text-[#061E8A] mt-1">Role Management</h1>
          <p className="mt-1 text-[13px] text-gray-500">Manage user roles and their permissions in the system</p>
        </div>

        <button
          type="button"
          onClick={openCreateRoleModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#061E8A] hover:bg-[#04155f] px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        >
          <Plus size={14} />
          <span>Create Role</span>
        </button>
      </header>

      <section className="min-h-0 flex flex-1 flex-col rounded-2xl border border-[#dce3ea] bg-white p-5 shadow-sm">
        {/* Filters */}
        <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-1 flex-col gap-3 md:flex-row">
            <label className="relative min-w-0 flex-1">
              <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8d96a3]" />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search roles..."
                className="h-10 w-full rounded-xl border border-[#dbe4ee] bg-[#f8fbfe] pl-10 pr-4 text-xs text-[#1d2632] outline-none transition focus:bg-white focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/5"
              />
            </label>

            <label className="flex h-10 min-w-[160px] items-center gap-2 rounded-xl border border-[#dbe4ee] bg-[#f8fbfe] px-4 text-xs text-[#516071] focus-within:bg-white focus-within:border-[#061E8A]">
              <SlidersHorizontal size={16} className="text-[#061E8A]" />
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="w-full bg-transparent outline-none cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </label>

            <label className="flex h-10 min-w-[190px] items-center gap-2 rounded-xl border border-[#dbe4ee] bg-[#f8fbfe] px-4 text-xs text-[#516071] focus-within:bg-white focus-within:border-[#061E8A]">
              <ShieldCheck size={16} className="text-[#061E8A]" />
              <select
                value={sortValue}
                onChange={(event) => setSortValue(event.target.value)}
                className="w-full bg-transparent outline-none cursor-pointer"
              >
                <option value="name-asc">Sort: Name A-Z</option>
                <option value="name-desc">Sort: Name Z-A</option>
                <option value="users-desc">Sort: Most Users</option>
                <option value="users-asc">Sort: Least Users</option>
                <option value="status">Sort: Status</option>
              </select>
            </label>
          </div>
        </div>

        {pageError && <p className="mb-4 text-xs font-bold text-red-500">{pageError}</p>}
        {pageMessage && <p className="mb-4 text-xs font-bold text-emerald-600">{pageMessage}</p>}

        <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-[#e2e8ef]">
          <div className="h-full overflow-x-auto overflow-y-auto">
            <table className="min-w-full text-left text-xs text-[#1f2937]">
              <thead>
                <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                  <th className="px-5 py-3">Role Name</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Users Assigned</th>
                  <th className="px-5 py-3">Permissions Summary</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {loading && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-gray-400 font-medium bg-white">
                      Loading roles...
                    </td>
                  </tr>
                )}

                {!loading && filteredRoles.map((role) => (
                  <tr key={role.id} className="hover:bg-slate-50 transition-colors bg-white align-top">
                    <td className="px-5 py-4 font-bold text-slate-800">
                      <p className="text-slate-800 font-bold mt-1">{role.name}</p>
                    </td>
                    <td className="max-w-[280px] px-5 py-4 text-gray-500 font-medium">
                      <p className="mt-1 leading-relaxed">{role.description}</p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50/50 border border-blue-100 px-2.5 py-1 text-[11px] font-bold text-[#061E8A] mt-0.5">
                        <Users size={12} />
                        {role.usersAssigned} users
                      </div>
                    </td>
                    <td className="max-w-[260px] px-5 py-4 text-gray-500 font-medium">
                      <p className="mt-1 leading-relaxed">{buildPermissionSummary(role.permissions)}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-0.5 text-[9px] font-black uppercase tracking-wide border mt-1 ${
                          role.status === 'Active' 
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                            : 'bg-red-50 text-red-600 border-red-100'
                        }`}
                      >
                        {role.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-2 mt-0.5">
                        <button
                          type="button"
                          onClick={() => openEditRoleModal(role)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-[#061E8A] hover:text-[#061E8A] hover:bg-slate-50 transition-all text-[11px] font-semibold cursor-pointer"
                        >
                          <SquarePen size={12} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openPermissionsModal(role)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-[#061E8A] hover:text-[#061E8A] hover:bg-slate-50 transition-all text-[11px] font-semibold cursor-pointer"
                        >
                          <Eye size={12} />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(role)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-red-500 hover:bg-red-50 transition-all text-[11px] font-semibold cursor-pointer"
                        >
                          <Trash2 size={12} />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && !filteredRoles.length && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-gray-400 font-medium bg-white">
                      No roles match the current search and filter settings.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Permissions Modal */}
      {showPermissionsModal && selectedRole && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="flex h-full w-full max-w-[500px] max-h-[80vh] flex-col rounded-2xl bg-white shadow-2xl overflow-hidden border border-gray-100 animate-in fade-in duration-200">
            <div className="flex items-start justify-between border-b border-gray-100 px-6 py-4 bg-slate-50">
              <div>
                <h2 className="text-base font-bold text-[#061E8A]">{selectedRole.name} Permissions</h2>
                <p className="text-[11px] text-gray-400 mt-0.5">Grouped access control details.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowPermissionsModal(false)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg border border-gray-200 bg-white shadow-sm cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto px-6 py-4">
              {Object.entries(selectedRole.permissions).map(([category, permissions]) => (
                <section key={category} className="rounded-xl border border-slate-100 bg-[#fbfdff] p-4">
                  <h3 className="text-xs font-bold text-slate-800 border-b border-slate-50 pb-1.5">{category}</h3>
                  <div className="mt-3 space-y-2">
                    {Object.entries(permissions).map(([permission, enabled]) => (
                      <div key={permission} className="flex items-center justify-between gap-4 rounded-lg bg-white px-3 py-2 border border-slate-100 shadow-sm">
                        <span className="text-[11px] font-semibold text-gray-600">{permission}</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wide ${
                            enabled ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                          }`}
                        >
                          {enabled ? 'Allowed' : 'Denied'}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Role Create/Edit Modal */}
      {showRoleModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="flex max-h-[85vh] w-full max-w-[750px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-gray-100 animate-in fade-in duration-200">
            <div className="flex items-start justify-between border-b border-gray-100 px-6 py-4 bg-slate-50">
              <div>
                <h2 className="text-base font-bold text-[#061E8A]">{roleForm.id ? 'Edit Role' : 'Create Role'}</h2>
                <p className="text-[11px] text-gray-400 mt-0.5">Define role parameters and assign permissions.</p>
              </div>
              <button
                type="button"
                onClick={closeRoleModal}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg border border-gray-200 bg-white shadow-sm cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-4 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-gray-700">Role Name</span>
                  <input
                    value={roleForm.name}
                    onChange={(event) => setRoleForm((current) => ({ ...current, name: event.target.value }))}
                    className="h-10 w-full rounded-xl border border-gray-300 bg-white px-4 text-xs outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/5"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-gray-700">Status</span>
                  <select
                    value={roleForm.status}
                    onChange={(event) => setRoleForm((current) => ({ ...current, status: event.target.value }))}
                    className="h-10 w-full rounded-xl border border-gray-300 bg-white px-4 text-xs outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/5 cursor-pointer"
                  >
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-gray-700">Description</span>
                <textarea
                  value={roleForm.description}
                  onChange={(event) => setRoleForm((current) => ({ ...current, description: event.target.value }))}
                  className="h-20 w-full resize-none rounded-xl border border-gray-300 bg-white p-3 text-xs outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/5"
                />
              </label>

              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-bold text-[#061E8A]">Permission Selection</h3>
                {Object.entries(roleForm.permissions).map(([category, permissions]) => (
                  <section key={category} className="rounded-xl border border-slate-100 bg-[#fbfdff] p-4">
                    <h4 className="text-xs font-bold text-slate-800 border-b border-slate-50 pb-1.5">{category}</h4>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      {Object.entries(permissions).map(([permission, checked]) => (
                        <label key={permission} className="flex items-center gap-3 rounded-lg bg-white px-3 py-2 text-xs text-gray-600 border border-slate-100 shadow-sm cursor-pointer hover:bg-slate-50 transition-all select-none">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRoleFormPermission(category, permission)}
                            className="h-4 w-4 rounded border-gray-300 accent-[#061E8A]"
                          />
                          <span className="font-medium text-gray-600">{permission}</span>
                        </label>
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              {saveError && <p className="text-xs font-bold text-red-500">{saveError}</p>}
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-100 px-6 py-4 bg-slate-50">
              <button
                type="button"
                onClick={closeRoleModal}
                className="h-10 rounded-xl border border-gray-300 bg-white px-5 text-xs font-semibold text-gray-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveRole}
                disabled={submitting}
                className="h-10 rounded-xl bg-[#061E8A] hover:bg-[#04155f] px-6 text-xs font-bold text-white shadow-lg shadow-[#061E8A]/10 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
              >
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && selectedRole && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 px-4">
          <div className="flex w-[380px] max-w-full flex-col items-center justify-center rounded-2xl bg-white px-6 py-10 text-center shadow-2xl border border-gray-100 animate-in fade-in duration-200">
            <h3 className="mb-2 text-xl font-bold text-red-500">Delete Role?</h3>
            <p className="mb-6 text-center text-xs leading-relaxed text-gray-500 font-medium">
              Are you sure you want to delete the <strong className="text-slate-800">{selectedRole.name}</strong> role? This action cannot be undone.
            </p>
            <div className="grid w-full grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={submitting}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-bold text-gray-700 hover:bg-slate-50 shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={deleteRole}
                disabled={submitting}
                className="rounded-xl bg-red-500 hover:bg-red-650 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
              >
                {submitting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default RoleManagement;
