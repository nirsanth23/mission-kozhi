import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { 
  ChevronRight, 
  ArrowLeft,
  Building2,
  Users,
  AlertCircle,
  Phone,
  Clock,
  Stethoscope,
  BriefcaseMedical,
  Plus,
  Trash2
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const getHeaders = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (e) {
    return {};
  }
};

const emptyDepartment = {
  id: null,
  name: '',
  code: '',
  type: 'Clinical Department',
  description: '',
  building: '',
  floor: '',
  room: '',
  headOfDepartment: '',
  phone: '',
  email: '',
  emergencyContact: '',
  workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  openingTime: '',
  closingTime: '',
  is24x7: false,
  services: [],
  staffAssignments: [],
  status: 'Active'
};

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ROLES = ['Doctor', 'Nurse', 'Technician', 'Receptionist', 'Assistant', 'Admin'];

export default function AddDepartment() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [formData, setFormData] = useState(emptyDepartment);
  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [staffOptions, setStaffOptions] = useState([]);

  // Mock initial data for UI preview
  useEffect(() => {
    // In a real scenario, this fetches from the backend endpoints (e.g. /api/doctors, etc.)
    const fetchStaff = async () => {
      try {
        const [docsRes, nursesRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/doctors`, { headers: getHeaders() }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/nurses`, { headers: getHeaders() }).catch(() => ({ data: [] }))
        ]);
        
        let combined = [];
        if (docsRes.data && Array.isArray(docsRes.data)) {
           combined = [...combined, ...docsRes.data.map(d => ({ ...d, role: 'Doctor', empId: `EMP-${d.id || Math.floor(Math.random()*1000)}` }))];
        }
        if (nursesRes.data && Array.isArray(nursesRes.data)) {
           combined = [...combined, ...nursesRes.data.map(n => ({ ...n, role: 'Nurse', empId: `EMP-${n.id || Math.floor(Math.random()*1000)}` }))];
        }

        // Add some fallbacks if API is empty
        if (combined.length === 0) {
            combined = [
                { id: '101', name: 'Dr. John Smith', role: 'Doctor', empId: 'EMP-1024' },
                { id: '102', name: 'Dr. Sarah Jenkins', role: 'Doctor', empId: 'EMP-1025' },
                { id: '201', name: 'Nurse Mary', role: 'Nurse', empId: 'EMP-2041' },
                { id: '301', name: 'Tech Robert', role: 'Technician', empId: 'EMP-3055' },
            ];
        }
        setStaffOptions(combined);
      } catch (e) {
        console.warn('Error fetching staff list', e);
      }
    };
    fetchStaff();
  }, []);

  useEffect(() => {
    if (isEditMode) {
      setLoading(true);
      axios.get(`${API_BASE_URL}/api/admin/settings/departments`, { headers: getHeaders() })
        .then(res => {
          if (res.data && Array.isArray(res.data)) {
            const dept = res.data.find(d => String(d.id) === String(id));
            if (dept) {
              setFormData({
                ...emptyDepartment,
                ...dept,
                services: dept.services || [],
                staffAssignments: dept.staffAssignments || [],
                workingDays: dept.workingDays || emptyDepartment.workingDays
              });
            } else {
              Swal.fire({ icon: 'error', title: 'Not Found', text: 'Department not found.', confirmButtonColor: '#0F2E6B' });
              navigate('/admin/settings/department-lab');
            }
          }
        })
        .catch(err => {
          console.error("Failed to fetch department details", err);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [id, isEditMode, navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const toggleDay = (day) => {
    setFormData(prev => {
      const days = [...prev.workingDays];
      if (days.includes(day)) {
        return { ...prev, workingDays: days.filter(d => d !== day) };
      }
      return { ...prev, workingDays: [...days, day] };
    });
  };

  const addService = () => {
    setFormData(prev => ({
      ...prev,
      services: [...prev.services, { id: Date.now(), name: '', description: '' }]
    }));
  };

  const removeService = (id) => {
    setFormData(prev => ({
      ...prev,
      services: prev.services.filter(s => s.id !== id)
    }));
  };

  const updateService = (id, field, value) => {
    setFormData(prev => ({
      ...prev,
      services: prev.services.map(s => s.id === id ? { ...s, [field]: value } : s)
    }));
  };

  const addStaff = () => {
    setFormData(prev => ({
      ...prev,
      staffAssignments: [...prev.staffAssignments, { id: Date.now(), staffId: '', role: 'Doctor', empId: '' }]
    }));
  };

  const removeStaff = (id) => {
    setFormData(prev => ({
      ...prev,
      staffAssignments: prev.staffAssignments.filter(s => s.id !== id)
    }));
  };

  const updateStaff = (id, field, value) => {
    setFormData(prev => {
      const updated = prev.staffAssignments.map(s => {
        if (s.id === id) {
          let updates = { [field]: value };
          // Auto-fill empId and role when staffId is selected
          if (field === 'staffId') {
            const selectedStaff = staffOptions.find(opt => String(opt.id) === String(value));
            if (selectedStaff) {
               updates.empId = selectedStaff.empId;
               updates.role = selectedStaff.role;
            }
          }
          return { ...s, ...updates };
        }
        return s;
      });
      return { ...prev, staffAssignments: updated };
    });
  };

  const handleSave = async () => {
    if (!formData.name || !formData.code) {
      Swal.fire({ icon: 'error', title: 'Required Fields', text: 'Department Name and Code are required.', confirmButtonColor: '#0F2E6B' });
      return;
    }

    setSaving(true);
    try {
      const url = isEditMode 
        ? `${API_BASE_URL}/api/admin/settings/departments/${id}`
        : `${API_BASE_URL}/api/admin/settings/departments`;
      
      const method = isEditMode ? 'put' : 'post';
      
      // Clean up mock IDs from services/staff before sending
      const payload = {
        ...formData,
        services: formData.services.map(({ id, ...rest }) => rest),
        staffAssignments: formData.staffAssignments.map(({ id, ...rest }) => rest),
      };
      
      await axios[method](url, payload, { headers: getHeaders() });
      
      Swal.fire({
        icon: 'success',
        title: isEditMode ? 'Updated!' : 'Created!',
        text: 'Department saved successfully.',
        timer: 1500,
        showConfirmButton: false
      });
      navigate('/admin/settings/department-lab');
    } catch (error) {
      console.error('Error saving department', error);
      Swal.fire({ icon: 'error', title: 'Save Failed', text: 'An error occurred while saving the department.', confirmButtonColor: '#0F2E6B' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#0F2E6B] border-t-transparent" />
          <p className="text-sm font-semibold text-slate-500">Loading department details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 font-['Poppins',sans-serif] pb-10">
      {/* ── Header ── */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[14px] font-medium text-slate-400 mb-1">
            <Link to="/admin" className="hover:text-[#0F2E6B] transition">Settings</Link>
            <ChevronRight size={14} />
            <Link to="/admin/settings/department-lab" className="hover:text-[#0F2E6B] transition">Departments</Link>
            <ChevronRight size={14} />
            <span className="text-slate-600">{isEditMode ? 'Edit Department' : 'Create New Department'}</span>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => navigate('/admin/settings/department-lab')}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200"
            >
              <ArrowLeft size={16} />
            </button>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#0F2E6B]">
              {isEditMode ? 'Edit Department' : 'Create New Department'}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/admin/settings/department-lab')}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-[14px] font-bold text-slate-600 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            disabled={saving}
            className="flex items-center justify-center rounded-xl bg-[#0F2E6B] px-6 py-2.5 text-[14px] font-bold text-white shadow-sm transition hover:bg-[#081D47] disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Department'}
          </button>
        </div>
      </header>

      {/* ── Form Container ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: Main Details */}
        <div className="xl:col-span-2 flex flex-col gap-6">
          
          {/* Section 1: Department Information */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm">
            <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[#0F2E6B]">
                <Building2 size={20} />
              </div>
              <div>
                <h2 className="text-[16px] font-extrabold text-slate-800">1. Department Information</h2>
                <p className="text-[13px] text-slate-500">Basic details and classification</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="mb-2 block text-[13px] font-bold uppercase tracking-wider text-slate-500">
                  Department Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  placeholder="e.g. Cardiology"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-[14.5px] text-slate-800 outline-none transition focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                />
              </div>
              <div>
                <label className="mb-2 block text-[13px] font-bold uppercase tracking-wider text-slate-500">
                  Department Code <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="code"
                  placeholder="e.g. CARD"
                  value={formData.code}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-[14.5px] text-slate-800 outline-none transition focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-2 block text-[13px] font-bold uppercase tracking-wider text-slate-500">
                  Department Type
                </label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-[14.5px] text-slate-800 outline-none transition focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                >
                  <option value="Clinical Department">Clinical Department</option>
                  <option value="Diagnostic Department">Diagnostic Department</option>
                  <option value="Support Department">Support Department</option>
                  <option value="Administrative Department">Administrative Department</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="mb-2 block text-[13px] font-bold uppercase tracking-wider text-slate-500">
                  Description
                </label>
                <textarea
                  name="description"
                  placeholder="Describe department services and responsibilities..."
                  value={formData.description}
                  onChange={handleChange}
                  className="w-full h-24 resize-none rounded-xl border border-slate-200 px-4 py-3 text-[14.5px] text-slate-800 outline-none transition focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                />
              </div>
            </div>
          </section>

          {/* Section 6: Services */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm">
            <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <BriefcaseMedical size={20} />
              </div>
              <div className="flex-1">
                <h2 className="text-[16px] font-extrabold text-slate-800">6. Department Services</h2>
                <p className="text-[13px] text-slate-500">List of services offered by this department</p>
              </div>
              <button 
                onClick={addService}
                className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-[13px] font-bold text-emerald-700 transition hover:bg-emerald-100"
              >
                <Plus size={16} /> Add Service
              </button>
            </div>

            {formData.services.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-slate-400">
                <BriefcaseMedical size={32} className="mb-3 opacity-30" />
                <p className="text-[14px]">No services added yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {formData.services.map((svc, idx) => (
                  <div key={svc.id} className="flex flex-col md:flex-row gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 relative">
                    <div className="flex-1">
                      <label className="mb-1 block text-[12px] font-bold text-slate-500">Service Name</label>
                      <input
                        type="text"
                        placeholder="e.g. ECG"
                        value={svc.name}
                        onChange={(e) => updateService(svc.id, 'name', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] outline-none focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                      />
                    </div>
                    <div className="flex-[2]">
                      <label className="mb-1 block text-[12px] font-bold text-slate-500">Description</label>
                      <input
                        type="text"
                        placeholder="e.g. Heart monitoring test"
                        value={svc.description}
                        onChange={(e) => updateService(svc.id, 'description', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] outline-none focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                      />
                    </div>
                    <button 
                      onClick={() => removeService(svc.id)}
                      className="absolute right-4 top-4 text-slate-400 hover:text-red-500 transition md:static md:mt-6"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section 7: Staff Assignment */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm">
            <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Users size={20} />
              </div>
              <div className="flex-1">
                <h2 className="text-[16px] font-extrabold text-slate-800">7. Assign Staff</h2>
                <p className="text-[13px] text-slate-500">Allocate personnel to this department</p>
              </div>
              <button 
                onClick={addStaff}
                className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-[13px] font-bold text-indigo-700 transition hover:bg-indigo-100"
              >
                <Plus size={16} /> Add Staff
              </button>
            </div>

            {formData.staffAssignments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-slate-400">
                <Users size={32} className="mb-3 opacity-30" />
                <p className="text-[14px]">No staff members assigned yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-[13px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="pb-3 pl-2">Staff Member</th>
                      <th className="pb-3">Role</th>
                      <th className="pb-3">Employee ID</th>
                      <th className="pb-3 pr-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {formData.staffAssignments.map((staff, idx) => (
                      <tr key={staff.id} className="border-b border-slate-50 last:border-0">
                        <td className="py-3 pl-2">
                          <select
                            value={staff.staffId}
                            onChange={(e) => updateStaff(staff.id, 'staffId', e.target.value)}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] outline-none focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                          >
                            <option value="">-- Select Staff --</option>
                            {staffOptions.map(opt => (
                              <option key={opt.id} value={opt.id}>{opt.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-2">
                          <select
                            value={staff.role}
                            onChange={(e) => updateStaff(staff.id, 'role', e.target.value)}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] outline-none focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                          >
                            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                          </select>
                        </td>
                        <td className="py-3 px-2">
                          <input
                            type="text"
                            readOnly
                            value={staff.empId || ''}
                            placeholder="Auto-filled"
                            className="w-full rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-[14px] text-slate-500 outline-none"
                          />
                        </td>
                        <td className="py-3 pr-2 text-right">
                          <button 
                            onClick={() => removeStaff(staff.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-red-50 text-red-500 transition hover:bg-red-100"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

        </div>

        {/* RIGHT COLUMN: Sidebar Details */}
        <div className="flex flex-col gap-6">
          
          {/* Section 2: Location */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-[15px] font-extrabold text-slate-800">2. Department Location</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-slate-500">Building Name</label>
                <input
                  type="text"
                  name="building"
                  placeholder="e.g. Main Block"
                  value={formData.building}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] text-slate-800 outline-none transition focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-slate-500">Floor</label>
                  <input
                    type="text"
                    name="floor"
                    placeholder="e.g. 2nd Floor"
                    value={formData.floor}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] text-slate-800 outline-none transition focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-slate-500">Room/Area</label>
                  <input
                    type="text"
                    name="room"
                    placeholder="e.g. Wing A"
                    value={formData.room}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] text-slate-800 outline-none transition focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: Leadership */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-[15px] font-extrabold text-slate-800">3. Department Leadership</h2>
            <div>
              <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-slate-500">Head of Department</label>
              <select
                name="headOfDepartment"
                value={formData.headOfDepartment}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] text-slate-800 outline-none transition focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
              >
                <option value="">-- Select HOD --</option>
                {staffOptions.filter(s => s.role === 'Doctor' || s.role === 'Admin').map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.empId} - {s.role})
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Section 4: Contact Information */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-[15px] font-extrabold text-slate-800">4. Contact Information</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-slate-500">Phone Number</label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="tel"
                    name="phone"
                    placeholder="+1 234 567 8900"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-[14px] text-slate-800 outline-none transition focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-slate-500">Email Address</label>
                <input
                  type="email"
                  name="email"
                  placeholder="department@hospital.com"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] text-slate-800 outline-none transition focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-slate-500">Emergency Contact</label>
                <input
                  type="tel"
                  name="emergencyContact"
                  placeholder="Emergency Ext / Phone"
                  value={formData.emergencyContact}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] text-slate-800 outline-none transition focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                />
              </div>
            </div>
          </section>

          {/* Section 5: Working Hours */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[15px] font-extrabold text-slate-800">5. Working Schedule</h2>
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-bold text-slate-500">24/7</span>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, is24x7: !prev.is24x7 }))}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${formData.is24x7 ? 'bg-[#0F2E6B]' : 'bg-slate-300'}`}
                >
                  <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition ${formData.is24x7 ? 'translate-x-5' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>

            <div className={`space-y-4 transition-opacity ${formData.is24x7 ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
              <div>
                <label className="mb-2 block text-[12px] font-bold uppercase tracking-wider text-slate-500">Working Days</label>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAYS.map(day => {
                    const active = formData.workingDays.includes(day);
                    return (
                      <button
                        key={day}
                        onClick={() => toggleDay(day)}
                        className={`rounded-lg px-3 py-1.5 text-[12px] font-bold transition ${active ? 'bg-blue-100 text-[#0F2E6B] border border-blue-200' : 'bg-slate-50 text-slate-500 border border-slate-200 hover:bg-slate-100'}`}
                      >
                        {day.substring(0,3)}
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-slate-500">Opening Time</label>
                  <div className="relative">
                    <Clock size={16} className="absolute left-3 top-3 text-slate-400" />
                    <input
                      type="time"
                      name="openingTime"
                      value={formData.openingTime}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-200 pl-10 pr-2 py-2.5 text-[14px] text-slate-800 outline-none transition focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-slate-500">Closing Time</label>
                  <div className="relative">
                    <Clock size={16} className="absolute left-3 top-3 text-slate-400" />
                    <input
                      type="time"
                      name="closingTime"
                      value={formData.closingTime}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-200 pl-10 pr-2 py-2.5 text-[14px] text-slate-800 outline-none transition focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Section 8: Status */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-extrabold text-slate-800">8. Status</h2>
              <p className="text-[12px] text-slate-500">Department visibility</p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-[13px] font-bold ${formData.status === 'Active' ? 'text-emerald-600' : 'text-slate-400'}`}>
                {formData.status}
              </span>
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, status: prev.status === 'Active' ? 'Inactive' : 'Active' }))}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition ${formData.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-300'}`}
              >
                <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition shadow-sm ${formData.status === 'Active' ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
