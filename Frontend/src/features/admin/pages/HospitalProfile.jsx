import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import {
  Building2, Save, CheckCircle2, AlertCircle, Loader2,
  ChevronLeft, Camera, MapPin, FileText, Hash, Phone,
  Globe, Mail, Pencil, X
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Breadcrumbs from '../components/Breadcrumbs';

/* -- Inject Poppins -- */
if (!document.getElementById('poppins-font')) {
  const link = document.createElement('link');
  link.id = 'poppins-font';
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap';
  document.head.appendChild(link);
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const emptyForm = {
  hospitalName: '',
  licenseNumber: '',
  taxInfo: '',
  address: '',
  description: '',
  phone: '',
  email: '',
  website: '',
  logoUrl: '',
};

function HospitalProfile() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [showLogoPreview, setShowLogoPreview] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError('');
      try {
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
        const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
        const response = await axios.get(`${API_BASE_URL}/api/admin/settings/hospital-profile`, { headers });
        setForm({
          hospitalName: response.data.hospitalName || '',
          licenseNumber: response.data.licenseNumber || '',
          taxInfo: response.data.taxInfo || '',
          address: response.data.address || '',
          description: response.data.description || '',
          phone: response.data.phone || '',
          email: response.data.email || '',
          website: response.data.website || '',
          logoUrl: response.data.logoUrl || '',
        });
      } catch {
        // Keep UI editable even if backend not connected
        setForm(emptyForm);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const updateField = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((prev) => ({ ...prev, logoUrl: String(reader.result || '') }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess(false);
    try {
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
      const response = await axios.put(`${API_BASE_URL}/api/admin/settings/hospital-profile`, form, { headers });
      setForm({
        hospitalName: response.data.hospitalName || '',
        licenseNumber: response.data.licenseNumber || '',
        taxInfo: response.data.taxInfo || '',
        address: response.data.address || '',
        description: response.data.description || '',
        phone: response.data.phone || '',
        email: response.data.email || '',
        website: response.data.website || '',
        logoUrl: response.data.logoUrl || '',
      });
      window.__hospital_logo_cache = {
        logo: response.data.logoUrl || '',
        name: response.data.hospitalName || 'HealingNestCare'
      };
      window.dispatchEvent(new Event('hospitalLogoChanged'));
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3500);
    } catch {
      setError('Could not save hospital profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
<<<<<<< Updated upstream
      <div style={{ fontFamily: "'Poppins', sans-serif" }} className="w-full space-y-6 animate-in fade-in duration-300">
=======
      <div style={{ fontFamily: "'Poppins', sans-serif" }} className="w-full p-6 space-y-6 animate-in fade-in duration-300">
>>>>>>> Stashed changes
        <div className="flex h-96 items-center justify-center">
          <Loader2 className="animate-spin text-[#061E8A]" size={36} />
        </div>
      </div>
    );
  }

  const logoInitials = form.hospitalName
    ? form.hospitalName.split(' ').map((w) => w[0]).join('').substring(0, 2).toUpperCase()
    : 'HP';

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }} className="w-full p-6 space-y-6 animate-in fade-in duration-300 pb-12">

      {/* Header */}
      <header className="mb-6 flex items-center justify-between">
        <div>
          <Breadcrumbs
            items={[
              { label: "Settings", to: "/admin/settings/hospital-profile" },
              { label: "Hospital Profile" }
            ]}
          />
          <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight">Hospital Profile</h1>
          <p className="text-sm text-slate-400 mt-1">Manage your hospital's identity, contact details, and branding.</p>
        </div>

        <button
          onClick={handleSubmit}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {saving ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
          <span>{saving ? 'Saving...' : 'Save Profile'}</span>
        </button>
      </header>

      {/* Alerts */}
      {error && (
        <div className="mb-6 p-4 bg-[#FDECEC] border border-[#FADBD8] rounded-2xl flex items-center gap-3 text-[#E74C3C] text-sm">
          <AlertCircle size={18} />
          {error}
        </div>
      )}
      {success && (
        <div className="mb-6 p-4 bg-[#E8F8F5] border border-[#D1F2EB] rounded-2xl flex items-center gap-3 text-[#16A085] text-sm">
          <CheckCircle2 size={18} />
          Hospital profile saved successfully!
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-6">

        {/* Logo & Identity Card */}
        <div className="rounded-3xl bg-white shadow-card overflow-hidden">
          <div className="px-8 py-5 border-b border-slate-50 bg-slate-50/30 flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-xl">
              <Building2 className="text-primary" size={20} />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-slate-800">Hospital Identity</h2>
              <p className="text-xs text-slate-400 mt-0.5">Logo, name, and legal identifiers</p>
            </div>
          </div>

          <div className="p-8">
            {/* Logo upload row */}
            <div className="flex items-center gap-8 mb-8 pb-8 border-b border-slate-50">
              <div className="relative shrink-0">
                <div
                  className="w-24 h-24 rounded-2xl overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center border-2 border-slate-100 shadow-sm cursor-pointer"
                  onClick={() => form.logoUrl ? setShowLogoPreview(true) : fileInputRef.current?.click()}
                >
                  {form.logoUrl ? (
                    <img src={form.logoUrl} alt="Hospital logo" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl font-extrabold text-slate-400">{logoInitials}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-2 -right-2 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center shadow-md hover:scale-110 transition"
                  title="Upload logo"
                >
                  <Camera size={14} />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </div>

              <div>
                <p className="text-sm font-bold text-slate-700">Hospital Logo</p>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Upload a PNG or JPG. Recommended size: 256×256px.<br />
                  This logo appears across system reports and documents.
                </p>
                <div className="flex items-center gap-3 mt-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-primary/10 text-primary text-xs font-semibold rounded-full hover:bg-primary/20 transition"
                  >
                    <Pencil size={12} /> Upload New
                  </button>
                  {form.logoUrl && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, logoUrl: '' }))}
                      className="flex items-center gap-1.5 px-4 py-1.5 bg-red-50 text-red-500 text-xs font-semibold rounded-full hover:bg-red-100 transition"
                    >
                      <X size={12} /> Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Hospital Name */}
            <div className="mb-5">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Hospital Name <span className="text-red-400">*</span>
              </label>
              <input
                name="hospitalName"
                value={form.hospitalName}
                onChange={updateField}
                required
                placeholder="e.g. City General Hospital"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-[14px] text-slate-700 font-medium outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition bg-slate-50/50"
              />
            </div>

            {/* License & Tax */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  <span className="inline-flex items-center gap-1"><Hash size={11} />License Number <span className="text-red-400">*</span></span>
                </label>
                <input
                  name="licenseNumber"
                  value={form.licenseNumber}
                  onChange={updateField}
                  required
                  placeholder="e.g. MED-2024-00123"
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-[14px] text-slate-700 font-medium outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition bg-slate-50/50"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  <span className="inline-flex items-center gap-1"><Hash size={11} />Tax / VAT Info</span>
                </label>
                <input
                  name="taxInfo"
                  value={form.taxInfo}
                  onChange={updateField}
                  placeholder="e.g. VAT-123456789"
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-[14px] text-slate-700 font-medium outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition bg-slate-50/50"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Contact Information Card */}
        <div className="rounded-3xl bg-white shadow-card overflow-hidden">
          <div className="px-8 py-5 border-b border-slate-50 bg-slate-50/30 flex items-center gap-3">
            <div className="p-2 bg-emerald-50 rounded-xl">
              <Phone className="text-emerald-600" size={20} />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-slate-800">Contact Information</h2>
              <p className="text-xs text-slate-400 mt-0.5">Phone, email, and online presence</p>
            </div>
          </div>

          <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                <span className="inline-flex items-center gap-1"><Phone size={11} />Phone Number</span>
              </label>
              <input
                name="phone"
                value={form.phone}
                onChange={updateField}
                placeholder="+1 (800) 000-0000"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-[14px] text-slate-700 font-medium outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition bg-slate-50/50"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                <span className="inline-flex items-center gap-1"><Mail size={11} />Email Address</span>
              </label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={updateField}
                placeholder="contact@hospital.com"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-[14px] text-slate-700 font-medium outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition bg-slate-50/50"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                <span className="inline-flex items-center gap-1"><Globe size={11} />Website</span>
              </label>
              <input
                name="website"
                value={form.website}
                onChange={updateField}
                placeholder="https://hospital.com"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-[14px] text-slate-700 font-medium outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition bg-slate-50/50"
              />
            </div>
          </div>
        </div>

        {/* Address & Description Card */}
        <div className="rounded-3xl bg-white shadow-card overflow-hidden">
          <div className="px-8 py-5 border-b border-slate-50 bg-slate-50/30 flex items-center gap-3">
            <div className="p-2 bg-violet-50 rounded-xl">
              <MapPin className="text-violet-600" size={20} />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-slate-800">Location & About</h2>
              <p className="text-xs text-slate-400 mt-0.5">Physical address and hospital description</p>
            </div>
          </div>

          <div className="p-8 grid gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                <span className="inline-flex items-center gap-1"><MapPin size={11} />Address <span className="text-red-400">*</span></span>
              </label>
              <textarea
                name="address"
                value={form.address}
                onChange={updateField}
                required
                rows={3}
                placeholder="Full hospital address including city, state, and postal code..."
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-[14px] text-slate-700 font-medium outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition bg-slate-50/50 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                <span className="inline-flex items-center gap-1"><FileText size={11} />Description</span>
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={updateField}
                rows={4}
                placeholder="Brief overview of the hospital's services, specialties, and mission..."
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-[14px] text-slate-700 font-medium outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition bg-slate-50/50 resize-none"
              />
            </div>
          </div>
        </div>

        {/* Footer save row */}
        <div className="flex justify-end pb-4">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 bg-primary text-white px-8 py-3 rounded-full text-[14px] font-semibold shadow-sm hover:shadow-md transition active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Logo full-screen preview */}
      {showLogoPreview && form.logoUrl && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 "
          onClick={() => setShowLogoPreview(false)}
        >
          <div className="max-h-[90vh] max-w-[90vw] overflow-hidden rounded-3xl bg-white p-3 shadow-2xl">
            <img src={form.logoUrl} alt="Hospital logo preview" className="max-h-[85vh] max-w-[85vw] object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}

export default HospitalProfile;
