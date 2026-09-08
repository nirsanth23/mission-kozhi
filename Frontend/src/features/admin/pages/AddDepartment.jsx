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
import customSwal from '../../../utils/customSwal.js';
import Breadcrumbs from '../components/Breadcrumbs';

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
  const [staffOptions, setStaffOptions] = useState([]);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const fetchData = async () => {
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
              customSwal.error('Department not found.');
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
    
    if (name === "phone" || name === "emergencyContact") {
      const numbersOnly = value.replace(/\D/g, '').slice(0, 9);
      setFormData(prev => ({ ...prev, [name]: numbersOnly }));
      if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const handleSave = async () => {
    if (!formData.name || !formData.code) {
      customSwal.error('Department Name and Code are required.');
      return;
    }

    const newErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }
    if (formData.phone && formData.phone.length !== 9) {
      newErrors.phone = "Phone number must be exactly 9 digits";
    }
    if (formData.emergencyContact && formData.emergencyContact.length !== 9) {
      newErrors.emergencyContact = "Emergency contact must be exactly 9 digits";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      customSwal.error('Please fix the errors in the contact information.');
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
      
      customSwal.success(isEditMode ? 'Department updated successfully.' : 'Department created successfully.');
      navigate('/admin/settings/department-lab');
    } catch (err) {
      console.error('Error saving department:', err);
      customSwal.error('An error occurred while saving the department.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#061E8A] border-t-transparent" />
          <p className="text-sm font-semibold text-slate-500">Loading department details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 font-['Poppins',sans-serif] p-6 pb-10">
      {/* ── Header ── */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Breadcrumbs
            items={[
              { label: "Settings", to: "/admin/settings/hospital-profile" },
              { label: "Departments & Labs", to: "/admin/settings/department-lab" },
              { label: isEditMode ? 'Edit Department' : 'Create New Department' }
            ]}
          />
          <div className="flex items-center gap-3">
            <button 
              onClick={() => navigate('/admin/settings/department-lab')}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200"
            >
              <ArrowLeft size={16} />
            </button>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#061E8A]">
              {isEditMode ? 'Edit Department' : 'Create New Department'}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            type="button"
            onClick={() => navigate('/admin/settings/department-lab')}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-slate-600 rounded-xl text-xs font-bold border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button 
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            <span>{saving ? 'Saving...' : 'Save Department'}</span>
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
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[#061E8A]">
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
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-[14.5px] text-slate-800 outline-none transition focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A]"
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
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-[14.5px] text-slate-800 outline-none transition focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A]"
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
                  className="w-full h-24 resize-none rounded-xl border border-slate-200 px-4 py-3 text-[14.5px] text-slate-800 outline-none transition focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A]"
                />
              </div>
            </div>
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
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] text-slate-800 outline-none transition focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A]"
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
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] text-slate-800 outline-none transition focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A]"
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
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] text-slate-800 outline-none transition focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A]"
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
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] text-slate-800 outline-none transition focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A]"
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
                  <Phone size={16} className={`absolute left-3 top-3 ${errors.phone ? 'text-red-400' : 'text-slate-400'}`} />
                  <input
                    type="tel"
                    name="phone"
                    placeholder="771234567"
                    value={formData.phone}
                    onChange={handleChange}
                    className={`w-full rounded-xl border pl-10 pr-4 py-2.5 text-[14px] outline-none transition ${
                      errors.phone 
                        ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500 text-red-900 bg-red-50/30' 
                        : 'border-slate-200 text-slate-800 focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A]'
                    }`}
                  />
                </div>
                {errors.phone && <p className="mt-1.5 text-[12px] font-medium text-red-500">{errors.phone}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-slate-500">Email Address</label>
                  <input
                    type="email"
                    name="email"
                    placeholder="department@hospital.com"
                    value={formData.email}
                    onChange={handleChange}
                    className={`w-full rounded-xl border px-4 py-2.5 text-[14px] outline-none transition ${
                      errors.email 
                        ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500 text-red-900 bg-red-50/30' 
                        : 'border-slate-200 text-slate-800 focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A]'
                    }`}
                  />
                </div>
                {errors.email && <p className="mt-1.5 text-[12px] font-medium text-red-500">{errors.email}</p>}
              <div>
                <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-slate-500">Emergency Contact</label>
                  <input
                    type="tel"
                    name="emergencyContact"
                    placeholder="771234567"
                    value={formData.emergencyContact}
                    onChange={handleChange}
                    className={`w-full rounded-xl border px-4 py-2.5 text-[14px] outline-none transition ${
                      errors.emergencyContact 
                        ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500 text-red-900 bg-red-50/30' 
                        : 'border-slate-200 text-slate-800 focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A]'
                    }`}
                  />
                </div>
                {errors.emergencyContact && <p className="mt-1.5 text-[12px] font-medium text-red-500">{errors.emergencyContact}</p>}
            </div>
          </section>

          {/* Working Schedule Section Removed */}

          {/* Section 5: Status */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-extrabold text-slate-800">5. Status</h2>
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
