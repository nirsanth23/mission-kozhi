import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { House, ChevronRight, Pencil, Save } from 'lucide-react';
import { Link } from 'react-router-dom';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const emptyForm = {
  hospitalName: '',
  licenseNumber: '',
  taxInfo: '',
  address: '',
  description: '',
  logoUrl: '',
};

function HospitalProfile() {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saveAttempted, setSaveAttempted] = useState(false);
  const [showLogoPreview, setShowLogoPreview] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await axios.get(`${API_BASE_URL}/api/admin/settings/hospital-profile`);
        setForm({
          hospitalName: response.data.hospitalName || '',
          licenseNumber: response.data.licenseNumber || '',
          taxInfo: response.data.taxInfo || '',
          address: response.data.address || '',
          description: response.data.description || '',
          logoUrl: response.data.logoUrl || '',
        });
      } catch {
        // Keep UI clean and editable even if backend is not connected yet.
        setForm(emptyForm);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleLogoUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setForm((current) => ({ ...current, logoUrl: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleLogoCircleClick = () => {
    if (form.logoUrl) {
      setShowLogoPreview(true);
      return;
    }
    fileInputRef.current?.click();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaveAttempted(true);
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const response = await axios.put(`${API_BASE_URL}/api/admin/settings/hospital-profile`, form);
      setForm({
        hospitalName: response.data.hospitalName || '',
        licenseNumber: response.data.licenseNumber || '',
        taxInfo: response.data.taxInfo || '',
        address: response.data.address || '',
        description: response.data.description || '',
        logoUrl: response.data.logoUrl || '',
      });
      setMessage('Hospital profile saved successfully.');
    } catch {
      setError('Could not save hospital profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="flex h-full w-full flex-col">
      <header className="mb-4 flex items-center gap-2.5 text-[17px] font-semibold text-[#9097a1]">
        <Link to="/admin/settings" className="transition hover:text-[#57b6e6]">Settings</Link>
        <ChevronRight size={16} />
        <h1 className="font-bold text-[#111318]">Hospital Profile</h1>
      </header>

      {loading ? (
        <div className="rounded-2xl bg-white p-8 text-[14px] text-[#636c78] shadow-[0_8px_24px_rgba(24,39,75,0.08)]">
          Loading hospital profile...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex h-full flex-col gap-4">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-stretch">
            <div className="space-y-3">
              <label className="block">
                <span className="mb-2 block text-[16px] font-medium text-[#343b46]">Hospital Name <span className="text-red-500">*</span></span>
                <input
                  name="hospitalName"
                  value={form.hospitalName}
                  onChange={updateField}
                  required
                  className="h-11 w-full rounded-md border border-[#b9c4cf] bg-[#e7edf4] px-4 text-[14px] outline-none focus:border-[#57b6e6]"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-[16px] font-medium text-[#343b46]">License <span className="text-red-500">*</span></span>
                  <input
                    name="licenseNumber"
                    value={form.licenseNumber}
                    onChange={updateField}
                    required
                    className="h-11 w-full rounded-md border border-[#b9c4cf] bg-[#e7edf4] px-4 text-[14px] outline-none focus:border-[#57b6e6]"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-[16px] font-medium text-[#343b46]">Tax Info <span className="text-red-500">*</span></span>
                  <input
                    name="taxInfo"
                    value={form.taxInfo}
                    onChange={updateField}
                    required
                    className="h-11 w-full rounded-md border border-[#b9c4cf] bg-[#e7edf4] px-4 text-[14px] outline-none focus:border-[#57b6e6]"
                  />
                </label>
              </div>
            </div>

            <div className="flex min-h-[194px] items-center justify-start gap-3.5 border-l border-[#c7d0da] pl-6">
              <button
                type="button"
                onClick={handleLogoCircleClick}
                className="flex h-32 w-32 shrink-0 aspect-square items-center justify-center overflow-hidden rounded-full border border-[#bcc8d2] bg-[#e7edf4] transition hover:opacity-90"
                aria-label="Preview or upload hospital logo"
              >
                {form.logoUrl ? (
                  <img src={form.logoUrl} alt="Hospital logo" className="h-full w-full object-cover" />
                ) : (
                  <House size={62} className="text-[#1a1f28]" strokeWidth={2.1} />
                )}
              </button>
              <div className="pt-0.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-w-[170px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#57b6e6] px-4 py-2 text-[16px] font-semibold text-white transition hover:bg-[#3ea6da]"
                >
                  <Pencil size={16} />
                  Change Profile
                </button>
              </div>
            </div>
          </div>

          <label className="block">
            <span className="mb-2 block text-[16px] font-medium text-[#343b46]">Address <span className="text-red-500">*</span></span>
            <textarea
              name="address"
              value={form.address}
              onChange={updateField}
              required
              className="h-[100px] w-full resize-none rounded-md border border-[#b9c4cf] bg-[#e7edf4] p-4 text-[14px] outline-none focus:border-[#57b6e6]"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-[16px] font-medium text-[#343b46]">Description <span className="text-red-500">*</span></span>
            <textarea
              name="description"
              value={form.description}
              onChange={updateField}
              required
              className="h-[100px] w-full resize-none rounded-md border border-[#b9c4cf] bg-[#e7edf4] p-4 text-[14px] outline-none focus:border-[#57b6e6]"
            />
          </label>

          {error && saveAttempted && <p className="text-[14px] font-medium text-red-600">{error}</p>}
          {message && <p className="text-[14px] font-medium text-green-700">{message}</p>}

          <div className="mt-auto flex justify-end pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#57b6e6] px-9 py-3 text-[16px] font-semibold text-white transition hover:bg-[#3ea6da] disabled:cursor-not-allowed disabled:opacity-70"
            >
              <Save size={20} />
              {saving ? 'Saving...' : 'Save Details'}
            </button>
          </div>
        </form>
      )}

      {showLogoPreview && form.logoUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setShowLogoPreview(false)}
        >
          <div className="max-h-[90vh] max-w-[90vw] overflow-hidden rounded-2xl bg-white p-2">
            <img src={form.logoUrl} alt="Hospital logo preview" className="max-h-[85vh] max-w-[85vw] object-contain" />
          </div>
        </div>
      )}
    </section>
  );
}

export default HospitalProfile;
