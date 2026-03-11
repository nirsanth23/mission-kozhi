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
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5 text-[17px] font-semibold text-[#9097a1]">
            <Link to="/admin/settings" className="transition hover:text-[#57b6e6]">Settings</Link>
            <ChevronRight size={16} />
            <h1 className="font-bold text-[#111318]">Role Management</h1>
          </div>
          <p className="mt-3 text-[15px] text-[#7c8592]">Manage user roles and their permissions in the system</p>
        </div>

        <button
          type="button"
          onClick={openCreateRoleModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#57b6e6] px-5 py-3 text-[15px] font-semibold text-white shadow-[0_10px_24px_rgba(87,182,230,0.28)] transition hover:bg-[#43aad9]"
        >
          <Plus size={18} />
          Create Role
        </button>
      </header>

      <section className="min-h-0 flex flex-1 flex-col rounded-[22px] border border-[#dce3ea] bg-white p-4 shadow-[0_8px_24px_rgba(24,39,75,0.08)]">
        <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-1 flex-col gap-3 md:flex-row">
            <label className="relative min-w-0 flex-1">
              <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8d96a3]" />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search roles..."
                className="h-12 w-full rounded-xl border border-[#dbe4ee] bg-[#f8fbfe] pl-11 pr-4 text-[14px] text-[#1d2632] outline-none transition focus:border-[#57b6e6]"
              />
            </label>

            <label className="flex h-12 min-w-[160px] items-center gap-2 rounded-xl border border-[#dbe4ee] bg-[#f8fbfe] px-4 text-[14px] text-[#516071]">
              <SlidersHorizontal size={18} className="text-[#57b6e6]" />
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="w-full bg-transparent outline-none"
              >
                <option>All</option>
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </label>

            <label className="flex h-12 min-w-[190px] items-center gap-2 rounded-xl border border-[#dbe4ee] bg-[#f8fbfe] px-4 text-[14px] text-[#516071]">
              <ShieldCheck size={18} className="text-[#57b6e6]" />
              <select
                value={sortValue}
                onChange={(event) => setSortValue(event.target.value)}
                className="w-full bg-transparent outline-none"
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

        {pageError && <p className="mb-4 text-[14px] font-medium text-[#d73b3f]">{pageError}</p>}
        {pageMessage && <p className="mb-4 text-[14px] font-medium text-[#2f9b67]">{pageMessage}</p>}

        <div className="min-h-0 flex-1 overflow-hidden rounded-[18px] border border-[#e2e8ef]">
          <div className="h-full overflow-x-auto overflow-y-auto">
            <table className="min-w-full text-left text-[15px] text-[#1f2937]">
              <thead>
                <tr className="bg-[#f4f8fb] text-[14px] font-semibold uppercase tracking-[0.03em] text-[#5d6a79]">
                  <th className="px-5 py-4">Role Name</th>
                  <th className="px-5 py-4">Description</th>
                  <th className="px-5 py-4">Users Assigned</th>
                  <th className="px-5 py-4">Permissions Summary</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr className="border-t border-[#edf2f6]">
                    <td colSpan={6} className="px-5 py-12 text-center text-[15px] text-[#7c8794]">
                      Loading roles...
                    </td>
                  </tr>
                )}

                {!loading && filteredRoles.map((role) => (
                  <tr key={role.id} className="border-t border-[#edf2f6] align-top">
                    <td className="px-5 py-5">
                      <div className="pt-1">
                        <p className="text-[16px] font-semibold leading-6 text-[#18202a]">{role.name}</p>
                      </div>
                    </td>
                    <td className="max-w-[280px] px-5 py-5 align-top">
                      <div className="pt-1 leading-6 text-[#4d5a69]">{role.description}</div>
                    </td>
                    <td className="px-5 py-5">
                      <div className="inline-flex items-center gap-2 rounded-full bg-[#eef7fd] px-3 py-1.5 text-[14px] font-semibold text-[#2f84ae]">
                        <Users size={15} />
                        {role.usersAssigned} users
                      </div>
                    </td>
                    <td className="max-w-[260px] px-5 py-5 align-top">
                      <div className="pt-1 leading-6 text-[#4d5a69]">{buildPermissionSummary(role.permissions)}</div>
                    </td>
                    <td className="px-5 py-5">
                      <span
                        className={`inline-flex rounded-full px-3.5 py-1.5 text-[14px] font-semibold ${
                          role.status === 'Active' ? 'bg-[#2fb071] text-white' : 'bg-[#d73b3f] text-white'
                        }`}
                      >
                        {role.status}
                      </span>
                    </td>
                    <td className="px-5 py-5">
                      <div className="flex flex-col items-start gap-2">
                        <button
                          type="button"
                          onClick={() => openEditRoleModal(role)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#d8e2eb] px-3 py-2 text-[13px] font-semibold text-[#325f7a] transition hover:border-[#57b6e6] hover:text-[#57b6e6]"
                        >
                          <SquarePen size={14} />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openPermissionsModal(role)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#d8e2eb] px-3 py-2 text-[13px] font-semibold text-[#325f7a] transition hover:border-[#57b6e6] hover:text-[#57b6e6]"
                        >
                          <Eye size={14} />
                          View Permissions
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(role)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#f1c5c7] px-3 py-2 text-[13px] font-semibold text-[#cc4b50] transition hover:bg-[#fff1f1]"
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && !filteredRoles.length && (
                  <tr className="border-t border-[#edf2f6]">
                    <td colSpan={6} className="px-5 py-12 text-center text-[15px] text-[#7c8794]">
                      No roles match the current search and filter settings.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {showPermissionsModal && selectedRole && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 p-4">
          <div className="flex h-full w-full max-w-[560px] flex-col rounded-[28px] bg-white shadow-[0_24px_44px_rgba(15,23,42,0.24)]">
            <div className="flex items-start justify-between border-b border-[#e3e8ef] px-7 py-6">
              <div>
                <h2 className="text-[28px] font-semibold text-[#111827]">{selectedRole.name} Permissions</h2>
                <p className="mt-1 text-[14px] text-[#7f8896]">Grouped access control for this role.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowPermissionsModal(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d8e2eb] text-[#556170]"
              >
                <X size={17} />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto px-7 py-6">
              {Object.entries(selectedRole.permissions).map(([category, permissions]) => (
                <section key={category} className="rounded-[20px] border border-[#e5edf4] bg-[#fbfdff] p-4">
                  <h3 className="text-[16px] font-semibold text-[#18202a]">{category}</h3>
                  <div className="mt-4 space-y-3">
                    {Object.entries(permissions).map(([permission, enabled]) => (
                      <div key={permission} className="flex items-center justify-between gap-4 rounded-2xl bg-white px-4 py-3 shadow-[0_4px_18px_rgba(24,39,75,0.06)]">
                        <span className="text-[14px] font-medium text-[#405062]">{permission}</span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ${
                            enabled ? 'bg-[#e9f8ef] text-[#2c9862]' : 'bg-[#fdeeee] text-[#c44a4f]'
                          }`}
                          aria-label={`${permission} is ${enabled ? 'allowed' : 'denied'} (read only)`}
                        >
                          {enabled ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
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

      {showRoleModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 px-4 py-6">
          <div className="flex max-h-[92vh] w-full max-w-[860px] flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_24px_44px_rgba(15,23,42,0.24)]">
            <div className="flex items-start justify-between border-b border-[#e3e8ef] px-7 py-6">
              <div>
                <h2 className="text-[28px] font-semibold text-[#111827]">{roleForm.id ? 'Edit Role' : 'Create Role'}</h2>
                <p className="mt-1 text-[14px] text-[#7f8896]">Define role details and select permission access for hospital teams.</p>
              </div>
              <button
                type="button"
                onClick={closeRoleModal}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d8e2eb] text-[#556170]"
              >
                <X size={17} />
              </button>
            </div>

            <div className="overflow-y-auto px-7 py-6">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-[15px] font-semibold text-[#25313f]">Role Name</span>
                  <input
                    value={roleForm.name}
                    onChange={(event) => setRoleForm((current) => ({ ...current, name: event.target.value }))}
                    className="h-12 w-full rounded-xl border border-[#dbe4ee] bg-[#f8fbfe] px-4 text-[14px] outline-none focus:border-[#57b6e6]"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-[15px] font-semibold text-[#25313f]">Status</span>
                  <select
                    value={roleForm.status}
                    onChange={(event) => setRoleForm((current) => ({ ...current, status: event.target.value }))}
                    className="h-12 w-full rounded-xl border border-[#dbe4ee] bg-[#f8fbfe] px-4 text-[14px] outline-none focus:border-[#57b6e6]"
                  >
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </label>
              </div>

              <label className="mt-4 block">
                <span className="mb-2 block text-[15px] font-semibold text-[#25313f]">Description</span>
                <textarea
                  value={roleForm.description}
                  onChange={(event) => setRoleForm((current) => ({ ...current, description: event.target.value }))}
                  className="h-24 w-full resize-none rounded-xl border border-[#dbe4ee] bg-[#f8fbfe] p-4 text-[14px] outline-none focus:border-[#57b6e6]"
                />
              </label>

              <div className="mt-6 space-y-4">
                <h3 className="text-[17px] font-semibold text-[#18202a]">Permission Selection</h3>
                {Object.entries(roleForm.permissions).map(([category, permissions]) => (
                  <section key={category} className="rounded-[20px] border border-[#e5edf4] bg-[#fbfdff] p-4">
                    <h4 className="text-[15px] font-semibold text-[#25313f]">{category}</h4>
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      {Object.entries(permissions).map(([permission, checked]) => (
                        <label key={permission} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-[14px] text-[#405062] shadow-[0_4px_18px_rgba(24,39,75,0.06)]">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRoleFormPermission(category, permission)}
                            className="h-4 w-4 rounded border-[#aacfe0] accent-[#57b6e6]"
                          />
                          <span>{permission}</span>
                        </label>
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              {saveError && <p className="mt-4 text-[14px] font-medium text-[#d73b3f]">{saveError}</p>}
            </div>

            <div className="flex justify-end gap-3 border-t border-[#e3e8ef] px-7 py-5">
              <button
                type="button"
                onClick={closeRoleModal}
                className="h-12 rounded-xl border border-[#d0d9e4] bg-white px-5 text-[15px] font-semibold text-[#334155]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveRole}
                disabled={submitting}
                className="h-12 rounded-xl bg-[#57b6e6] px-6 text-[15px] font-semibold text-white shadow-[0_10px_24px_rgba(87,182,230,0.28)] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && selectedRole && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-900/30 px-4 backdrop-blur-[1px]">
          <div className="flex w-[450px] max-w-full flex-col items-center justify-center rounded-[2rem] bg-white px-8 py-12 text-center shadow-2xl">
            <h3 className="mb-2 text-[32px] font-extrabold tracking-tight text-[#D84B4B]">Delete?</h3>
            <p className="mb-8 text-center text-[15px] leading-tight text-gray-500">
              Delete the {selectedRole.name} role
              <br />
              from the system?
            </p>
            <div className="grid w-full max-w-[320px] grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={submitting}
                className="rounded-xl border border-[#c0c6ce] bg-white px-4 py-3 text-[15px] font-bold text-[#535a69] shadow-sm outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-70"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={deleteRole}
                disabled={submitting}
                className="rounded-xl bg-[#D84B4B] px-4 py-3 text-[15px] font-bold text-white shadow-sm outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-70"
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