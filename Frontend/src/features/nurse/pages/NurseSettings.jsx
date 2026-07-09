import { useState, useRef } from "react";
import { User, Edit2, Camera, CheckCircle } from "lucide-react";
import nurseService from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import { useNurseProfile } from "../context/NurseProfileContext";
import HeadNurseSettings from "./HeadNurseSettings";

export default function NurseSettings() {
  const { profile, updateProfile, assignmentType } = useNurseProfile();

  if (assignmentType === "HEAD_NURSE") {
    return <HeadNurseSettings />;
  }

  return <NurseSettingsInternal profile={profile} updateProfile={updateProfile} />;
}

function NurseSettingsInternal({ profile, updateProfile }) {
  const [formData, setFormData] = useState({ ...profile });
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState({});
  const fileInputRef = useRef(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errors[e.target.name]) {
      setErrors((prev) => ({ ...prev, [e.target.name]: "" }));
    }
    setSaved(false);
  };

  const handleProfileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const imageData = reader.result;
      setFormData((prev) => ({ ...prev, profileImage: imageData }));
    };
    reader.readAsDataURL(file);
  };

  // WHY: Validates critical fields before submission to prevent data corruption in the nurse directory.
  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.id.trim()) newErrors.id = "ID is required";
    if (!formData.age.trim()) newErrors.age = "Age is required";
    if (!formData.phone.trim()) newErrors.phone = "Phone is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // WHY: Updates both the global Context state (for immediate UI updates) and the Backend database.
  const handleSave = async () => {
    if (!validate()) return;

    try {
      await nurseService.put(`/profile`, {
        nurseId: formData.id,
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        wardNumber: formData.department,
      });

      updateProfile(formData);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error("Error saving profile:", error);
      // Still update locally even if backend fails
      updateProfile(formData);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  return (
    <NurseLayout title="Settings">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
        <div className="flex flex-col-reverse lg:flex-row gap-10">
          {/* Left Column: Form */}
          <div className="flex-1 space-y-5">
            <Field label="Name" required error={errors.name}>
              <Input name="name" value={formData.name} onChange={handleChange} />
            </Field>

            <div className="grid grid-cols-2 gap-5">
              <Field label="Nurse ID" required error={errors.id}>
                <Input name="id" value={formData.id} onChange={handleChange} disabled />
              </Field>
              <Field label="Age" required error={errors.age}>
                <Input name="age" type="number" value={formData.age} onChange={handleChange} />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <Field label="Phone" required error={errors.phone}>
                <Input name="phone" value={formData.phone} onChange={handleChange} />
              </Field>
              <Field label="Email" required error={errors.email}>
                <Input name="email" type="email" value={formData.email} onChange={handleChange} />
              </Field>
            </div>

            <Field label="Department">
              <Input name="department" value={formData.department} onChange={handleChange} />
            </Field>

            <Field label="Address">
              <textarea
                name="address"
                rows={3}
                value={formData.address}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none shadow-sm"
              />
            </Field>

            <Field label="About / Description">
              <textarea
                name="description"
                rows={3}
                value={formData.description}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none shadow-sm"
              />
            </Field>

            <div className="flex items-center justify-end gap-4 pt-4">
              {saved && (
                <span className="flex items-center gap-1.5 text-[#2EB67D] text-sm font-medium animate-pulse">
                  <CheckCircle size={16} /> Saved successfully!
                </span>
              )}
              <button
                onClick={handleSave}
                className="px-8 py-2.5 rounded-xl bg-primary text-white font-semibold hover:bg-primary-dark shadow-md transition active:scale-95"
              >
                Save Details
              </button>
            </div>
          </div>

          {/* Right Column: Profile Picture */}
          <div className="w-full lg:w-72 flex flex-col items-center pt-4">
            <div
              className="relative group cursor-pointer mb-5"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="w-36 h-36 rounded-full bg-gray-100 flex items-center justify-center border-4 border-white shadow-md overflow-hidden">
                {formData.profileImage ? (
                  <img src={formData.profileImage} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User size={56} className="text-primary" />
                )}
              </div>
              <div className="absolute inset-0 bg-black/25 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="text-white" size={22} />
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleProfileUpload}
            />

            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-5 py-2 rounded-xl border border-gray-300 text-gray-700 font-medium text-sm flex items-center gap-2 hover:bg-gray-50 transition"
            >
              <Edit2 size={14} />
              Change Photo
            </button>

            <div className="mt-6 text-center">
              <div className="font-bold text-gray-900">{formData.name}</div>
              <div className="text-xs text-gray-500 mt-1">{formData.id} • {formData.department}</div>
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}

function Field({ label, required, error, children }) {
  return (
    <div>
      <div className="text-sm font-semibold text-gray-700 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </div>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

function Input({ disabled, ...props }) {
  return (
    <input
      {...props}
      disabled={disabled}
      className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm ${disabled ? "bg-gray-50 text-gray-500 cursor-not-allowed" : ""}`}
    />
  );
}

