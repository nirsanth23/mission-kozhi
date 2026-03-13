import React, { useState, useRef } from 'react';
import { User, Lock, Bell, Shield, Save, Camera, Eye, EyeOff, Monitor, Smartphone, History } from 'lucide-react';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const fileInputRef = useRef(null);

  // --- STATE ---
  const [profilePic, setProfilePic] = useState("https://randomuser.me/api/portraits/men/32.jpg");
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  // Notification States
  const [notifAppt, setNotifAppt] = useState(true);
  const [notifReport, setNotifReport] = useState(true);
  const [notifSound, setNotifSound] = useState(false);

  // Privacy States
  const [sessionTimeout, setSessionTimeout] = useState("30");
  const [twoFactor, setTwoFactor] = useState(true);

  const tabs = [
    { id: 'profile', name: 'Profile', icon: User },
    { id: 'security', name: 'Security', icon: Lock },
    { id: 'notifications', name: 'Notifications', icon: Bell },
    { id: 'privacy', name: 'Privacy', icon: Shield },
  ];

  const handleProfileClick = () => fileInputRef.current.click();

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setProfilePic(reader.result);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col gap-6 h-full">
      <h1 className="text-[24px] font-bold text-gray-900 tracking-tight shrink-0">Settings</h1>

      <div className="flex flex-1 gap-8 min-h-0">
        {/* SIDE TABS */}
        <div className="w-[220px] flex flex-col gap-2 shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-4 px-6 py-3.5 rounded-2xl font-bold text-[13px] transition-all ${
                  activeTab === tab.id ? 'bg-[#53B4E4] text-white shadow-md' : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100'
                }`}
              >
                <Icon size={18} />
                {tab.name}
              </button>
            );
          })}
        </div>

        {/* CONTENT AREA */}
        <div className="flex-1 bg-white rounded-[2rem] p-10 shadow-[4px_0_20px_rgba(0,0,0,0.05)] overflow-y-auto">
          
          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="flex flex-col gap-8 animate-in fade-in duration-300">
              <div className="flex items-center gap-8">
                <div className="relative group cursor-pointer" onClick={handleProfileClick}>
                  <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100 border-4 border-[#F4F5F7] transition-all group-hover:opacity-80">
                    <img src={profilePic} alt="Doctor" className="w-full h-full object-cover" />
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="text-white" size={24} />
                  </div>
                  <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                </div>
                <div>
                  <h3 className="text-[18px] font-bold text-gray-900">Dr. Nirukshith Premkumar</h3>
                  <p className="text-gray-500 text-[13px]">Neurologist • ID: D-4492</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Full Name</label>
                  <input type="text" defaultValue="Nirukshith Premkumar" className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Email Address</label>
                  <input type="email" defaultValue="niru.p@hospital.com" className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Phone Number</label>
                  <input type="text" defaultValue="+94 77 123 4567" className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Specialization</label>
                  <input type="text" defaultValue="Neurology" className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none" />
                </div>
              </div>
            </div>
          )}

          {/* SECURITY TAB */}
          {activeTab === 'security' && (
            <div className="flex flex-col gap-6 animate-in fade-in duration-300">
              <h3 className="text-[16px] font-bold text-gray-900">Change Password</h3>
              <div className="grid gap-6 max-w-md">
                <div className="relative flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Current Password</label>
                  <input type={showCurrentPass ? "text" : "password"} className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none pr-12" placeholder="••••••••" />
                  <button onClick={() => setShowCurrentPass(!showCurrentPass)} className="absolute right-4 top-10 text-gray-400">
                    {showCurrentPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <div className="relative flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">New Password</label>
                  <input type={showNewPass ? "text" : "password"} className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none pr-12" placeholder="••••••••" />
                  <button onClick={() => setShowNewPass(!showNewPass)} className="absolute right-4 top-10 text-gray-400">
                    {showNewPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <div className="relative flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Confirm New Password</label>
                  <input type={showConfirmPass ? "text" : "password"} className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none pr-12" placeholder="••••••••" />
                  <button onClick={() => setShowConfirmPass(!showConfirmPass)} className="absolute right-4 top-10 text-gray-400">
                    {showConfirmPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === 'notifications' && (
            <div className="flex flex-col gap-6 animate-in fade-in duration-300">
              <h3 className="text-[16px] font-bold text-gray-900">Push Notifications</h3>
              <div className="grid gap-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                  <div className="flex gap-4 items-center">
                    <Monitor className="text-[#4DA3D4]" size={20} />
                    <div>
                      <p className="text-[14px] font-bold text-gray-800">New Appointment Alerts</p>
                      <p className="text-[12px] text-gray-500">Get notified when a patient schedules an appointment.</p>
                    </div>
                  </div>
                  <input type="checkbox" checked={notifAppt} onChange={() => setNotifAppt(!notifAppt)} className="w-10 h-5 appearance-none bg-gray-300 rounded-full relative cursor-pointer checked:bg-[#4DA3D4] transition-all before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5" />
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                  <div className="flex gap-4 items-center">
                    <Smartphone className="text-[#4DA3D4]" size={20} />
                    <div>
                      <p className="text-[14px] font-bold text-gray-800">Patient Report Updates</p>
                      <p className="text-[12px] text-gray-500">Receive alerts when lab reports become available.</p>
                    </div>
                  </div>
                  <input type="checkbox" checked={notifReport} onChange={() => setNotifReport(!notifReport)} className="w-10 h-5 appearance-none bg-gray-300 rounded-full relative cursor-pointer checked:bg-[#4DA3D4] transition-all before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5" />
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                  <div className="flex gap-4 items-center">
                    <Bell className="text-[#4DA3D4]" size={20} />
                    <div>
                      <p className="text-[14px] font-bold text-gray-800">Notification Sounds</p>
                      <p className="text-[12px] text-gray-500">Play a sound for incoming urgent patient requests.</p>
                    </div>
                  </div>
                  <input type="checkbox" checked={notifSound} onChange={() => setNotifSound(!notifSound)} className="w-10 h-5 appearance-none bg-gray-300 rounded-full relative cursor-pointer checked:bg-[#4DA3D4] transition-all before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5" />
                </div>
              </div>
            </div>
          )}

          {/* PRIVACY TAB */}
          {activeTab === 'privacy' && (
            <div className="flex flex-col gap-6 animate-in fade-in duration-300">
              <h3 className="text-[16px] font-bold text-gray-900">Privacy & Data Protection</h3>
              <div className="grid gap-6">
                <div className="flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Automatic Session Timeout</label>
                  <p className="text-[12px] text-gray-500 mb-1">Log out automatically after inactivity to protect patient data.</p>
                  <select 
                    value={sessionTimeout} 
                    onChange={(e) => setSessionTimeout(e.target.value)}
                    className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none max-w-xs"
                  >
                    <option value="15">15 Minutes</option>
                    <option value="30">30 Minutes</option>
                    <option value="60">60 Minutes</option>
                  </select>
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                  <div className="flex gap-4 items-center">
                    <Shield className="text-[#4DA3D4]" size={20} />
                    <div>
                      <p className="text-[14px] font-bold text-gray-800">Two-Step Verification</p>
                      <p className="text-[12px] text-gray-500">Require an OTP when logging in from a new device.</p>
                    </div>
                  </div>
                  <input type="checkbox" checked={twoFactor} onChange={() => setTwoFactor(!twoFactor)} className="w-10 h-5 appearance-none bg-gray-300 rounded-full relative cursor-pointer checked:bg-[#4DA3D4] transition-all before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5" />
                </div>

                <div className="p-4 bg-blue-50/50 rounded-2xl flex gap-4 items-start border border-blue-100">
                  <History className="text-[#355B85] mt-1 shrink-0" size={18} />
                  <div>
                    <p className="text-[13px] font-bold text-[#355B85]">Data Access Logs</p>
                    <p className="text-[12px] text-[#355B85]/80 leading-relaxed">
                      All interactions with patient records are encrypted and logged for security auditing purposes.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="mt-10 flex justify-end">
            <button className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-10 py-3 rounded-xl font-bold text-[14px] shadow-md transition-all">
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;