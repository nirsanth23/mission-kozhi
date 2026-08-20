import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { 
  ChevronRight, 
  Plus, 
  X, 
  Filter, 
  Download, 
  Eye, 
  Pencil, 
  Building2, 
  Users, 
  UserCheck, 
  BedDouble,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import customSwal from '../../../utils/customSwal.js';
import AdminConfirmModal from '../components/AdminConfirmModal';
import Breadcrumbs from '../components/Breadcrumbs';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const emptyDepartment = {
  id: null,
  name: '',
  type: 'Clinical',
  description: '',
  status: 'active',
  hodName: '',
  totalDoctors: '',
  totalNurses: '',
};

const HOD_AVATAR_COLORS = [
  'bg-indigo-100 text-indigo-700',
  'bg-purple-100 text-purple-700',
  'bg-emerald-100 text-emerald-700',
  'bg-sky-100 text-sky-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
];

const BORDER_ACCENT_COLORS = [
  'border-l-indigo-500',
  'border-l-purple-500',
  'border-l-emerald-500',
  'border-l-sky-500',
  'border-l-amber-500',
  'border-l-rose-500',
];

const getHeaders = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (e) {
    return {};
  }
};

function DepartmentLabSettings() {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState({
    totalDepartments: 0,
    activeStaff: 0,
    hodsAppointed: '0/0',
    avgBedUtilization: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [viewDetailsTarget, setViewDetailsTarget] = useState(null);
  
  // Local state for pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(8);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [deptRes, statsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/admin/settings/departments`, { headers: getHeaders() }),
        axios.get(`${API_BASE_URL}/api/admin/settings/departments/dashboard`, { headers: getHeaders() }).catch(() => ({ data: {} }))
      ]);
      setDepartments(deptRes.data || []);
      setStats(statsRes.data || {});
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to fetch departments data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const confirmDeleteAction = async () => {
    if (!deleteTarget) return;
    const { id, name } = deleteTarget;
    setDeleteTarget(null);

    try {
      await axios.delete(`${API_BASE_URL}/api/admin/settings/departments/${id}`, { headers: getHeaders() });
      
      // Smooth UI removal without triggering full loading state
      setDepartments(prev => prev.filter(dept => dept.id !== id));
      setStats(prev => ({
        ...prev,
        totalDepartments: Math.max(0, prev.totalDepartments - 1)
      }));

      customSwal.success(`Department "${name}" deleted.`);
    } catch (err) {
      customSwal.error('Could not delete department.');
    }
  };

  // Helper to extract initials for HOD
  const getInitials = (name) => {
    if (!name) return '??';
    return name
      .replace(/^Dr\.\s+/i, '')
      .split(' ')
      .map(part => part[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };



  // Filters
  const filteredDepartments = departments.filter(d => {
    if (statusFilter === 'All') return true;
    if (!d.status) return false;
    return d.status.toLowerCase() === statusFilter.toLowerCase();
  });

  // Pagination Logic
  const totalPages = Math.ceil(filteredDepartments.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedDepts = filteredDepartments.slice(startIndex, startIndex + itemsPerPage);

  return (
    <section className="flex w-full flex-col gap-6 font-['Poppins',sans-serif] p-6 overflow-y-auto">
      
      {/* Header Breadcrumb & Title Row */}
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <Breadcrumbs
            items={[
              { label: "Settings", to: "/admin/settings/hospital-profile" },
              { label: "Departments & Labs" }
            ]}
          />
          <h1 className="text-3xl font-extrabold text-[#0F2E6B] tracking-tight mt-1">Departments</h1>
          <p className="text-[14px] text-slate-500 font-medium mt-0.5">
            Manage hospital departments, staff allocation, and unit information.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/admin/settings/department-lab/add')}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F2E6B] px-5 py-3 text-[14px] font-bold text-white shadow-sm hover:bg-[#081D47] transition active:scale-95 self-start md:self-auto cursor-pointer"
        >
          <Plus size={16} />
          Add New Department
        </button>
      </header>

      {/* Metrics Cards row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* Total Departments */}
        <div className="bg-white rounded-2xl border border-[#e2e8f0] p-6 flex items-center gap-4 shadow-sm hover:shadow-md transition">
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <Building2 size={24} />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-slate-400 uppercase tracking-wider">Total Departments</p>
            <h3 className="text-3xl font-extrabold text-[#0F2E6B] leading-none mt-1">{stats.totalDepartments}</h3>
          </div>
        </div>

        {/* Active Staff */}
        <div className="bg-white rounded-2xl border border-[#e2e8f0] p-6 flex items-center gap-4 shadow-sm hover:shadow-md transition">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <Users size={24} />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-slate-400 uppercase tracking-wider">Active Staff</p>
            <h3 className="text-3xl font-extrabold text-emerald-600 leading-none mt-1">{stats.activeStaff}</h3>
          </div>
        </div>

        {/* HODs Appointed */}
        <div className="bg-white rounded-2xl border border-[#e2e8f0] p-6 flex items-center gap-4 shadow-sm hover:shadow-md transition">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
            <UserCheck size={24} />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-slate-400 uppercase tracking-wider">HODs Appointed</p>
            <h3 className="text-3xl font-extrabold text-slate-700 leading-none mt-1">{stats.hodsAppointed}</h3>
          </div>
        </div>

        {/* Bed Utilization */}
        <div className="bg-white rounded-2xl border border-[#e2e8f0] p-6 flex items-center gap-4 shadow-sm hover:shadow-md transition">
          <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center text-rose-500">
            <BedDouble size={24} />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-slate-400 uppercase tracking-wider">Avg Bed Utilization</p>
            <div className="flex items-end gap-2 mt-1">
              <h3 className="text-3xl font-extrabold text-rose-500 leading-none">{stats.avgBedUtilization}%</h3>
            </div>
          </div>
        </div>

      </div>

      {/* Main Grid Wrapper for Table and Filters */}
      <div className="bg-white rounded-2xl border border-[#e2e8f0] p-5 shadow-sm space-y-4">
        
        {/* Filter controls row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold text-slate-500">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-[13.5px] font-bold text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#0F2E6B] cursor-pointer"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button 
              type="button" 
              className="p-2 border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 transition cursor-pointer"
              title="Filters"
            >
              <Filter size={16} />
            </button>
            <button 
              type="button" 
              className="p-2 border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 transition cursor-pointer"
              title="Download Data"
            >
              <Download size={16} />
            </button>
          </div>
        </div>

        {/* Table representation */}
        <div className="overflow-x-auto rounded-xl border border-slate-150">
          <table className="w-full text-left text-[14px]">
            <thead>
              <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                <th className="w-[15%] px-6 py-4 font-semibold whitespace-nowrap">Department Code</th>
                <th className="w-[25%] px-6 py-4 font-semibold whitespace-nowrap">Department Name</th>
                <th className="w-[25%] px-6 py-4 font-semibold whitespace-nowrap">HOD / Incharge</th>
                <th className="w-[15%] px-6 py-4 font-semibold whitespace-nowrap">Wards Assigned</th>
                <th className="w-[10%] px-6 py-4 font-semibold whitespace-nowrap">Status</th>
                <th className="w-[10%] px-6 py-4 font-semibold whitespace-nowrap text-right pr-10">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400 font-medium">
                    Loading departments...
                  </td>
                </tr>
              )}

              {!loading && filteredDepartments.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400 font-medium">
                    No departments matching filter.
                  </td>
                </tr>
              )}

              {paginatedDepts.map((row, idx) => {
                const isActive = row.status?.toLowerCase() === 'active';
                const initials = getInitials(row.hodName);
                const avatarColor = HOD_AVATAR_COLORS[idx % HOD_AVATAR_COLORS.length];
                const borderAccent = BORDER_ACCENT_COLORS[idx % BORDER_ACCENT_COLORS.length];
                const wardCount = row.wards ? row.wards.length : 0;

                return (
                  <tr key={row.id} className="text-[13px] text-slate-600 hover:bg-slate-50/40 transition-colors">
                    
                    {/* Department Code */}
                    <td className="px-6 py-4 font-semibold text-slate-500">
                      {row.code || 'N/A'}
                    </td>

                    {/* Department Name */}
                    <td className="px-6 py-4 font-extrabold text-slate-950 tracking-tight text-[13.5px]">
                      {row.name}
                    </td>

                    {/* HOD / Incharge */}
                    <td className="px-6 py-4">
                      {row.hodName ? (
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-[11px] ${avatarColor}`}>
                            {initials}
                          </div>
                          <span className="font-semibold text-slate-700">{row.hodName}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Not Assigned</span>
                      )}
                    </td>

                    {/* Wards */}
                    <td className="px-6 py-4 text-slate-500 font-medium">
                      <span>
                        <strong className="text-slate-700 font-bold">{wardCount}</strong> Wards
                      </span>
                    </td>

                    {/* Status badge */}
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-3 py-1 rounded-full text-[12px] font-bold ${
                        isActive 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                          : 'bg-rose-50 text-rose-700 border border-rose-100'
                      }`}>
                        {isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    {/* Action buttons */}
                    <td className="px-6 py-4 text-right pr-6">
                      <div className="flex items-center justify-end gap-3.5">
                        <button
                          type="button"
                          onClick={() => setViewDetailsTarget(row)}
                          className="text-slate-400 hover:text-slate-600 transition cursor-pointer"
                          title="View Details"
                        >
                          <Eye size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/settings/department-lab/edit/${row.id}`)}
                          className="text-slate-400 hover:text-[#0F2E6B] transition cursor-pointer"
                          title="Edit"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          className="text-slate-400 hover:text-[#D84B4B] transition cursor-pointer"
                          title="Delete"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    </td>

                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination Row */}
        {!loading && filteredDepartments.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between pt-2 border-t border-slate-100 gap-3">
            <div className="flex items-center gap-3">
              <span className="text-[13px] font-semibold text-slate-400">
                Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredDepartments.length)} of {filteredDepartments.length} departments
              </span>
              <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 text-xs">
                <span className="text-slate-400 font-semibold text-[11px]">Rows:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="border border-slate-200 rounded-lg px-2 py-0.5 font-bold text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#061E8A]"
                >
                  <option value={5}>5</option>
                  <option value={8}>8</option>
                  <option value={15}>15</option>
                  <option value={30}>30</option>
                </select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="px-3 py-1.5 text-[13px] border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Prev
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded-lg text-[13px] font-bold transition ${
                    currentPage === page
                      ? 'bg-[#0F2E6B] text-white shadow-sm'
                      : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                  } cursor-pointer`}
                >
                  {page}
                </button>
              ))}
              <button
                disabled={currentPage === totalPages || totalPages === 0}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 text-[13px] border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}

      </div>

      <AdminConfirmModal
        open={!!viewDetailsTarget}
        title={`Department: ${viewDetailsTarget?.name}`}
        message={
          viewDetailsTarget ? (
            <span className="block text-left space-y-1.5 text-xs text-slate-600">
              <span className="block"><strong>Type:</strong> {viewDetailsTarget.type}</span>
              <span className="block"><strong>HOD / Incharge:</strong> {viewDetailsTarget.hodName || 'Not assigned'}</span>
              <span className="block"><strong>Staff Breakdown:</strong> {viewDetailsTarget.totalDoctors || 0} Doctors, {viewDetailsTarget.totalNurses || 0} Nurses</span>
              <span className="block"><strong>Status:</strong> <span className="uppercase font-bold text-emerald-600">{viewDetailsTarget.status}</span></span>
              {viewDetailsTarget.description && (
                <span className="block pt-1 text-slate-500 italic">"{viewDetailsTarget.description}"</span>
              )}
            </span>
          ) : ""
        }
        hideCancel={true}
        confirmText="Close"
        confirmColor="bg-[#061E8A] hover:bg-[#04155f]"
        iconType="info"
        onConfirm={() => setViewDetailsTarget(null)}
        onCancel={() => setViewDetailsTarget(null)}
      />

      <AdminConfirmModal
        open={!!deleteTarget}
        title="Delete Department"
        message={`Are you sure you want to permanently delete department "${deleteTarget?.name}"? All associated staff and data could be impacted.`}
        confirmText="Confirm Delete"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Deletion --"
        reasons={[
          { value: "Department Closed", label: "Department Closed permanently" },
          { value: "Restructuring", label: "Hospital Restructuring" },
          { value: "Incorrect Entry", label: "Incorrect Entry" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={confirmDeleteAction}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}

export default DepartmentLabSettings;
