import React, { useState, useEffect } from 'react';
import {
  Video,
  VideoOff,
  Mic,
  Settings,
  Maximize2,
  Paperclip,
  Send,
  Plus,
  Clock,
  Save
} from 'lucide-react';
import Swal from '../utils/DoctorSwal';
import { getDoctorProfile } from '../api/doctorProfileApi';

// ─── Mock Data ─────────────────────────────────────────────
const MOCK_APPOINTMENTS = [
  { id: 1, time: '11:00 AM', label: 'Today', status: 'UPCOMING', initials: 'RD', initialsColor: 'bg-[#061E8A]', name: 'Rohan Das', mrn: '10012345' },
  { id: 2, time: '12:00 PM', label: 'Today', status: 'UPCOMING', initials: 'SP', initialsColor: 'bg-red-500', name: 'Sneha Patel', mrn: '10111225' },
  { id: 3, time: '02:30 PM', label: 'Today', status: 'UPCOMING', initials: 'AM', initialsColor: 'bg-[#061E8A]', name: 'Arvind Menon', mrn: '10042456' },
];

const Telemedicine = () => {
  const [doctor, setDoctor] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(MOCK_APPOINTMENTS[0]);
  const [chatHistories, setChatHistories] = useState({
    1: [
      { id: 1, sender: 'patient', text: 'Hello doctor, I am ready for the call.', time: '10:45 AM' },
      { id: 2, sender: 'doctor', text: 'Great, I will join shortly.', time: '10:46 AM' },
    ],
    2: [
      { id: 1, sender: 'patient', text: 'Hi doctor, I am ready for the call.', time: '11:45 AM' },
      { id: 2, sender: 'doctor', text: 'Connecting now.', time: '11:46 AM' },
    ],
    3: [
      { id: 1, sender: 'patient', text: 'Hello doctor, ready when you are.', time: '02:15 PM' },
      { id: 2, sender: 'doctor', text: 'Perfect, joining in a minute.', time: '02:16 PM' },
    ]
  });
  const [messageInput, setMessageInput] = useState('');
  const [notes, setNotes] = useState({
    diagnosis: 'Essential Hypertension',
    observation: '"Follow up for hypertension. BP under control. Continue current medication."',
    prescribed: 'Amlodipine 5mg OD',
  });

  useEffect(() => {
    const loadDoctor = async () => {
      try {
        const data = await getDoctorProfile();
        setDoctor(data);
      } catch (err) {
        console.error('Failed to load doctor profile:', err);
      }
    };
    loadDoctor();
  }, []);

  const doctorName = doctor ? `Dr. ${doctor.fullName}` : 'Dr. Arjun Mehta';
  const doctorAvatar = doctor?.profilePicture
    ? (doctor.profilePicture.startsWith('http') ? doctor.profilePicture : `/uploads/${doctor.profilePicture}`)
    : 'https://randomuser.me/api/portraits/men/55.jpg';

  const chatMessages = (chatHistories[selectedAppointment.id] || []).map(msg => {
    if (msg.sender === 'doctor') {
      return {
        ...msg,
        name: doctorName,
        avatar: doctorAvatar
      };
    } else {
      return {
        ...msg,
        name: selectedAppointment.name,
        avatar: null
      };
    }
  });

  const handleSendMessage = () => {
    if (!messageInput.trim()) return;
    const newMsg = {
      id: Date.now(),
      sender: 'doctor',
      text: messageInput,
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
    };
    setChatHistories(prev => ({
      ...prev,
      [selectedAppointment.id]: [...(prev[selectedAppointment.id] || []), newMsg]
    }));
    setMessageInput('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* ── Page Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">Telemedicine Dashboard</h1>
          <p className="text-[13px] text-gray-400 font-medium mt-0.5">Configure personalized nutritional guidelines for the patient.</p>
        </div>
        <button
          onClick={() => Swal.fire('New Consultation', 'Opening new consultation scheduler...', 'info')}
          className="flex items-center gap-2 px-5 py-3 bg-[#061E8A] text-white rounded-xl font-bold text-[13px] hover:bg-[#0A2BA8] transition-colors shadow-sm cursor-pointer"
        >
          <Plus size={16} strokeWidth={2.5} />
          New Consultation
        </button>
      </div>

      {/* ── Main Content ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-5">

        {/* ══════ LEFT COLUMN ══════ */}
        <div className="flex flex-col gap-5">

          {/* Upcoming Appointments */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-[16px] font-extrabold text-gray-900 tracking-tight">Upcoming<br/>Appointments</h3>
              <button className="text-[11.5px] font-bold text-[#4DA3D4] hover:underline cursor-pointer">
                View Full<br/>Schedule
              </button>
            </div>

            <div className="flex flex-col gap-0">
              {MOCK_APPOINTMENTS.map((appt) => (
                <div
                  key={appt.id}
                  onClick={() => setSelectedAppointment(appt)}
                  className={`py-4 border-b border-gray-100 last:border-0 cursor-pointer transition-colors rounded-lg px-2 ${
                    selectedAppointment?.id === appt.id ? 'bg-blue-50/50' : 'hover:bg-gray-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <div>
                      <span className="text-[15px] font-extrabold text-gray-900">{appt.time}</span>
                      <span className="text-[11px] text-gray-400 font-medium ml-1.5">{appt.label}</span>
                    </div>
                    <span className="text-[9px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider bg-green-500 text-white">
                      {appt.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full ${appt.initialsColor} flex items-center justify-center shrink-0`}>
                      <span className="text-[11px] font-black text-white tracking-wide">{appt.initials}</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-[13.5px] text-gray-900 leading-tight">{appt.name}</h4>
                      <p className="text-[10.5px] text-gray-400 font-medium mt-0.5">MRN: {appt.mrn}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Consultation Notes */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
            <h3 className="text-[14px] font-medium text-gray-600 mb-4 lowercase">
              consultation notes (for {selectedAppointment?.name?.toLowerCase() || 'patient'})
            </h3>

            <div className="flex flex-col gap-4">
              <div>
                <label className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Previous Diagnosis</label>
                <p className="text-[14px] font-bold text-gray-900 mt-1">{notes.diagnosis}</p>
              </div>

              <hr className="border-gray-100" />

              <div>
                <label className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Observation</label>
                <p className="text-[13px] text-gray-600 font-medium mt-1 leading-relaxed italic">{notes.observation}</p>
              </div>

              <hr className="border-gray-100" />

              <div>
                <label className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Prescribed</label>
                <p className="text-[14px] font-bold text-gray-900 mt-1 flex items-center gap-1.5">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#061E8A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
                  </svg>
                  {notes.prescribed}
                </p>
              </div>

              <button
                onClick={() => Swal.fire('Saved', 'Consultation notes saved successfully.', 'success')}
                className="w-full py-3 rounded-xl border-2 border-gray-200 text-[13px] font-bold text-gray-700 hover:border-[#061E8A] hover:text-[#061E8A] transition-colors cursor-pointer flex items-center justify-center gap-2 mt-1"
              >
                <Save size={15} />
                Save Notes
              </button>
            </div>
          </div>
        </div>

        {/* ══════ RIGHT COLUMN ══════ */}
        <div className="flex flex-col gap-5">

          {/* Video Call Area */}
          <div className="rounded-2xl overflow-hidden shadow-sm border border-gray-200">
            {/* Top Bar */}
            <div className="bg-[#1a1a2e] px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#061E8A] flex items-center justify-center shrink-0">
                  <span className="text-[10px] font-black text-white">{selectedAppointment?.initials || 'RD'}</span>
                </div>
                <div>
                  <h4 className="font-bold text-[13px] text-white leading-tight">Patient: {selectedAppointment?.name || 'Rohan Das'}</h4>
                  <p className="text-[10.5px] text-white/60 font-medium mt-0.5">
                    Appointment: {selectedAppointment?.time || '11:00 AM'} - 11:30 AM
                    <span className="inline-flex items-center gap-1 ml-2">
                      <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                      <span className="text-green-400 font-bold">Ready to Join</span>
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/70 hover:bg-white/20 transition-colors cursor-pointer">
                  <Settings size={16} />
                </button>
                <button className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white/70 hover:bg-white/20 transition-colors cursor-pointer">
                  <Maximize2 size={16} />
                </button>
              </div>
            </div>

            {/* Video Area */}
            <div className="relative bg-gradient-to-b from-[#1a1a2e] via-[#16213e] to-[#0f3460] h-[280px] flex flex-col items-center justify-center">
              {/* Background overlay image */}
              <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800')] bg-cover bg-center opacity-15" />
              
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-white/10 border-2 border-white/20 flex items-center justify-center mb-4">
                  <VideoOff size={28} className="text-white/60" />
                </div>
                <h2 className="text-[22px] font-extrabold text-white tracking-tight">Consultation Not Started</h2>
                <p className="text-[12.5px] text-white/50 font-medium mt-1.5 mb-5">
                  Click the button below to join the secure session with {selectedAppointment?.name || 'Rohan Das'}.
                </p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => Swal.fire({ title: 'Joining Call...', text: `Connecting to ${selectedAppointment?.name || 'Rohan Das'}`, icon: 'info', timer: 2000, showConfirmButton: false })}
                    className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] text-white rounded-xl font-bold text-[13px] hover:bg-[#0A2BA8] transition-colors cursor-pointer shadow-lg"
                  >
                    <Video size={16} />
                    Join Video Call
                  </button>
                  <button
                    onClick={() => Swal.fire('Test', 'Testing video and audio devices...', 'info')}
                    className="flex items-center gap-2 px-5 py-2.5 bg-white/10 text-white border border-white/20 rounded-xl font-bold text-[13px] hover:bg-white/20 transition-colors cursor-pointer backdrop-blur-sm"
                  >
                    <Mic size={16} />
                    Test Video & Audio
                  </button>
                </div>
              </div>

              {/* Doctor preview */}
              <div className="absolute bottom-3 right-3 w-[100px] h-[70px] rounded-lg overflow-hidden border-2 border-white/30 shadow-lg">
                <img
                  src={doctorAvatar}
                  alt="You"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[8px] font-bold text-center py-0.5 backdrop-blur-sm">
                  You ({doctor?.fullName ? `Dr. ${doctor.fullName.split(' ')[0]}` : 'Dr. Arjun'})
                </div>
              </div>
            </div>
          </div>

          {/* Patient Chat */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm flex flex-col" style={{ minHeight: '280px' }}>
            {/* Chat Header */}
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-[16px] font-extrabold text-gray-900 tracking-tight">Patient Chat</h3>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 bg-green-500 rounded-full" />
                <span className="text-[11px] font-bold text-green-600">{selectedAppointment?.name || 'Rohan Das'} is online</span>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2.5 ${msg.sender === 'doctor' ? 'flex-row-reverse' : ''}`}
                >
                  {/* Avatar */}
                  {msg.sender === 'patient' ? (
                    <div className="w-8 h-8 rounded-full bg-[#061E8A] flex items-center justify-center shrink-0">
                      <span className="text-[9px] font-black text-white">{selectedAppointment?.initials || 'RD'}</span>
                    </div>
                  ) : (
                    <img
                      src={msg.avatar}
                      alt={msg.name}
                      className="w-8 h-8 rounded-full object-cover shrink-0"
                    />
                  )}
                  {/* Bubble */}
                  <div className={`max-w-[70%] ${msg.sender === 'doctor' ? 'items-end' : 'items-start'}`}>
                    <div className={`px-4 py-2.5 rounded-2xl text-[13px] font-medium ${
                      msg.sender === 'doctor'
                        ? 'bg-[#061E8A] text-white rounded-br-md'
                        : 'bg-gray-100 text-gray-800 rounded-bl-md'
                    }`}>
                      {msg.text}
                    </div>
                    <p className={`text-[10px] text-gray-400 font-medium mt-1 ${msg.sender === 'doctor' ? 'text-right' : ''}`}>
                      {msg.name} • {msg.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Chat Input */}
            <div className="px-5 py-3 border-t border-gray-100 flex items-center gap-3">
              <button className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 hover:text-[#061E8A] hover:bg-gray-200 transition-colors cursor-pointer shrink-0">
                <Paperclip size={16} />
              </button>
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Type a message..."
                className="flex-1 h-[42px] rounded-xl bg-gray-50 border border-gray-200 px-4 text-[13px] text-gray-800 placeholder-gray-400 outline-none focus:ring-1 focus:ring-[#061E8A]/30 focus:border-[#061E8A]/30"
              />
              <button
                onClick={handleSendMessage}
                className="w-9 h-9 rounded-full bg-[#061E8A] flex items-center justify-center text-white hover:bg-[#0A2BA8] transition-colors cursor-pointer shrink-0 shadow-sm"
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Telemedicine;
