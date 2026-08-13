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
  wards: [],
  status: 'Active'
};

export default function AddDepartment() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [formData, setFormData] = useState(emptyDepartment);
  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [wardOptions, setWardOptions] = useState([]);
  const [staffOptions, setStaffOptions] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [wardsRes, docsRes, nursesRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/admin/wards`, { headers: getHeaders() }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/doctors`, { headers: getHeaders() }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/nurses`, { headers: getHeaders() }).catch(() => ({ data: [] }))
        ]);
        
        setWardOptions(wardsRes.data || []);

        let combined = [];
        if (docsRes.data && Array.isArray(docsRes.data)) {
           combined = [...combined, ...docsRes.data.map(d => ({ ...d, role: 'Doctor', empId: `EMP-${d.id || Math.floor(Math.random()*1000)}` }))];
        }
        if (nursesRes.data && Array.isArray(nursesRes.data)) {
           combined = [...combined, ...nursesRes.data.map(n => ({ ...n, role: 'Nurse', empId: `EMP-${n.id || Math.floor(Math.random()*1000)}` }))];
        }
        setStaffOptions(combined);

        if (!isEditMode) {
          const codeRes = await axios.get(`${API_BASE_URL}/api/admin/settings/departments/next-code`, { headers: getHeaders() }).catch(() => ({ data: { code: 'DEP-001' } }));
          setFormData(prev => ({ ...prev, code: codeRes.data?.code || 'DEP-001' }));
        }
      } catch (e) {
        console.warn('Error fetching data', e);
      }
    };
    fetchData();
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
                wards: dept.wards || [],
                headOfDepartment: dept.headOfDepartmentId || ''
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

  const addWardRow = () => {
    setFormData(prev => ({
      ...prev,
      wards: [...prev.wards, { id: '', _tempId: Date.now() + Math.random() }]
    }));
  };

  const removeWardRow = (identifier) => {
    setFormData(prev => ({
      ...prev,
      wards: prev.wards.filter(w => (w._tempId || w.id) !== identifier)
    }));
  };

  const updateWardRow = (identifier, newWardId) => {
    setFormData(prev => ({
      ...prev,
      wards: prev.wards.map(w => 
        (w._tempId || w.id) === identifier ? { ...w, id: newWardId } : w
      )
    }));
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
      
      const hodStaff = staffOptions.find(s => String(s.id) === String(formData.headOfDepartment));
      const payload = { 
        ...formData,
        headOfDepartmentId: formData.headOfDepartment,
        hodName: hodStaff ? hodStaff.name : null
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
                  readOnly
                  placeholder="e.g. DEP-001"
                  value={formData.code}
                  className="w-full rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-[14.5px] font-bold text-slate-600 outline-none cursor-not-allowed"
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
                  <option value="Emergency & Critical Care">Emergency & Critical Care</option>
                  <option value="Pharmacy">Pharmacy</option>
                  <option value="Nursing & Patient Care">Nursing & Patient Care</option>
                  <option value="Rehabilitation">Rehabilitation</option>
                  <option value="Support Services">Support Services</option>
                  <option value="Administrative Department">Administrative Department</option>
                  <option value="Nursing Administration">Nursing Administration</option>
                  <option value="Surgical & Theatre Services">Surgical & Theatre Services</option>
                  <option value="Dressing & Wound Care Services">Dressing & Wound Care Services</option>
                  <option value="Outpatient & Ambulatory Care">Outpatient & Ambulatory Care</option>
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

          {/* Section 5: Assign Wards */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm">
            <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <Building2 size={20} />
              </div>
              <div className="flex-1">
                <h2 className="text-[16px] font-extrabold text-slate-800">5. Assign Wards</h2>
                <p className="text-[13px] text-slate-500">Select wards to associate with this department</p>
              </div>
              <button 
                onClick={addWardRow}
                className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-[13px] font-bold text-emerald-700 transition hover:bg-emerald-100"
              >
                <Plus size={16} /> Add Ward
              </button>
            </div>

            {formData.wards.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-slate-400">
                <Building2 size={32} className="mb-3 opacity-30" />
                <p className="text-[14px]">No wards added yet. Click 'Add Ward' to assign one.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {formData.wards.map((ward, idx) => {
                  const identifier = ward._tempId || ward.id;
                  return (
                    <div key={identifier} className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 relative">
                      <div className="flex-1">
                        <label className="mb-1 block text-[12px] font-bold text-slate-500">Select Ward</label>
                        <select
                          value={ward.id || ''}
                          onChange={(e) => updateWardRow(identifier, e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[14px] outline-none focus:border-[#0F2E6B] focus:ring-1 focus:ring-[#0F2E6B]"
                        >
                          <option value="">-- Choose a Ward --</option>
                          {wardOptions.map(opt => (
                            <option key={opt.id} value={opt.id}>{opt.name} ({opt.category || 'General'})</option>
                          ))}
                        </select>
                      </div>
                      <button 
                        onClick={() => removeWardRow(identifier)}
                        className="mt-6 text-slate-400 hover:text-red-500 transition"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  );
                })}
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

          {/* Working Schedule Section Removed */}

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
