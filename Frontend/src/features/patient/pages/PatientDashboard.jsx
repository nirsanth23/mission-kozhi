import React, { useState, useEffect } from "react";
import { 
  User, 
  Calendar, 
  Plus, 
  FileText, 
  Pill, 
  Activity, 
  PhoneCall, 
  MessageSquare, 
  MoreVertical, 
  Clock, 
  CheckCircle2, 
  Syringe, 
  Activity as HealthIcon 
} from "lucide-react";
import PatientNavbar from "../components/Navbar";
import PatientSidebar from "../components/Sidebar";
import LabResultsView from "../components/LabResultsView";
import MedicalRecordsView from "./MedicalRecordsView";
import PatientProfilePicModal from "../components/PatientProfilePicModal";
import { getSession } from "../../auth/services/authService";
import Swal from 'sweetalert2';

export default function PatientDashboard() {
  const [patient, setPatient] = useState({
    fullName: "Dinira Perera",
    patientId: "PNT000245",
    email: "dinira.perera@example.com",
    phone: "+94 77 123 4567",
    dob: "May 14, 1992",
    age: "32yrs",
    gender: "Female",
    bloodGroup: "O+",
    profilePic: null
  });

  const [activeSidebarItem, setActiveSidebarItem] = useState("Dashboard");
  const [activeQuickAccessTab, setActiveQuickAccessTab] = useState("Prescriptions");
  const [showProfilePicModal, setShowProfilePicModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Load patient session details dynamically if they log in
  useEffect(() => {
    const session = getSession();
    if (session && session.role === "PATIENT") {
      setPatient(prev => ({
        ...prev,
        fullName: session.fullName || prev.fullName,
        email: session.username || prev.email,
        patientId: session.patientId || prev.patientId,
        profilePic: session.profilePic || null
      }));
      
      // Show profile pic modal if missing and not explicitly "DEFAULT"
      if (!session.profilePic) {
        setShowProfilePicModal(true);
      }
    }
  }, []);

  // Modal State for new mock appointment
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookingDoctor, setBookingDoctor] = useState("Dr. Sarah Mitchell");
  const [bookingReason, setBookingReason] = useState("Routine Checkup");
  const [bookingDate, setBookingDate] = useState("2026-06-15");

  // Interactive Mock Appointments list
  const [appointments, setAppointments] = useState([
    { id: 1, month: "OCT", day: "24", title: "Annual Physical Checkup", doc: "Dr. Sarah Mitchell • General Practice", status: "Confirmed" },
    { id: 2, month: "OCT", day: "24", title: "Annual Physical Checkup", doc: "Dr. Sarah Mitchell • General Practice", status: "Confirmed" },
    { id: 3, month: "NOV", day: "12", title: "Dental Cleaning", doc: "Dr. Robert Chen • Dentistry", status: "Pending" }
  ]);

  const handleBookAppointment = (e) => {
    e.preventDefault();
    const dateObj = new Date(bookingDate);
    const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    const monthStr = months[dateObj.getMonth()] || "JUN";
    const dayStr = String(dateObj.getDate());

    const newApt = {
      id: appointments.length + 1,
      month: monthStr,
      day: dayStr,
      title: bookingReason,
      doc: `${bookingDoctor} • Specialist`,
      status: "Confirmed"
    };

    setAppointments([newApt, ...appointments]);
    setShowBookModal(false);
  };

  const handleActionClick = (item) => {
    setActiveSidebarItem(item);
    if (item === "Book Appointment") {
      setShowBookModal(true);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans overflow-x-hidden">
      
      {/* Top Navbar */}
      <PatientNavbar 
        patientName={patient.fullName} 
        profilePic={patient.profilePic} 
        searchQuery={searchQuery}
        onSearch={setSearchQuery}
      />

      {/* Frame: Sidebar + Main workspace */}
      <div className="flex flex-1 relative">
        
        {/* Left Navigation Sidebar */}
        <PatientSidebar 
          activeItem={activeSidebarItem} 
          onItemSelect={handleActionClick} 
          patientName={patient.fullName} 
          profilePic={patient.profilePic}
        />

        {/* Content Panel Area */}
        <main className="flex-1 bg-[#f4f7fc] p-6 overflow-y-auto h-[calc(100vh-64px)] flex flex-col gap-6">
          
          {activeSidebarItem === "Dashboard" && (
            <>
              {/* Breadcrumbs / Page Title */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                  Dashboard
                </span>
              </div>

          {/* Top Banner Row: Welcome message + Right Stats Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
            
            {/* Left Header Greeting box */}
            <div className="xl:col-span-2 bg-white rounded-[24px] p-6 border border-slate-100 flex items-center gap-5 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
              {(!patient.profilePic || patient.profilePic === "DEFAULT") ? (
                <div 
                  onClick={() => setShowProfilePicModal(true)}
                  className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200 shadow-inner flex-shrink-0 cursor-pointer hover:bg-slate-200 transition-colors"
                >
                  <User className="w-8 h-8" />
                </div>
              ) : (
                <img
                  src={patient.profilePic}
                  alt={patient.fullName}
                  onClick={() => setShowProfilePicModal(true)}
                  className="w-16 h-16 rounded-full object-cover border border-slate-100 shadow-inner flex-shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                />
              )}
              <div className="text-left">
                <h2 className="text-2xl font-extrabold text-[#002094] flex items-center gap-1.5 leading-tight">
                  Welcome back, {patient.fullName.split(" ")[0]} 👋
                </h2>
                <p className="text-slate-500 text-xs font-bold mt-1 tracking-wide">
                  Your health summary is up to date. Stay healthy!
                </p>
              </div>
            </div>

            {/* Right Side Stats Quick Cards */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { name: "PRESCRIPTIONS", count: "12", label: "Active", icon: Pill, color: "bg-blue-50 text-blue-600" },
                { name: "LAB REPORTS", count: "8", label: "Reports", icon: FileText, color: "bg-emerald-50 text-emerald-600" },
                { name: "VACCINATIONS", count: "6", label: "Up to date", icon: Syringe, color: "bg-purple-50 text-purple-600" }
              ].map((stat, i) => {
                const StatIcon = stat.icon;
                return (
                  <div key={i} className="bg-white rounded-[20px] p-4 border border-slate-100 flex flex-col justify-between items-center text-center shadow-sm">
                    <div className={`p-2.5 rounded-xl ${stat.color} flex items-center justify-center`}>
                      <StatIcon className="w-5 h-5" />
                    </div>
                    <div className="my-2.5">
                      <h4 className="text-2xl font-black text-slate-800 leading-none">{stat.count}</h4>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1.5">{stat.name}</p>
                    </div>
                    <button className="text-[10px] font-extrabold text-[#002094] hover:underline uppercase tracking-wider">
                      View All
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Row 2: Patient Details Card */}
          <div className="bg-white rounded-[24px] p-6 border border-slate-100 shadow-sm relative text-left">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 mb-5">
              <User className="w-5 h-5 text-[#002094]" />
              <h3 className="font-extrabold text-slate-800 text-sm tracking-wide uppercase">
                Patient Details
              </h3>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-6 gap-6 text-sm">
              {[
                { label: "FULL NAME", value: patient.fullName },
                { label: "PATIENT ID", value: patient.patientId },
                { label: "DATE OF BIRTH", value: `${patient.dob} (${patient.age})` },
                { label: "GENDER", value: patient.gender },
                { label: "BLOOD GROUP", value: patient.bloodGroup },
                { label: "PHONE", value: patient.phone }
              ].map((field, idx) => (
                <div key={idx} className="space-y-1">
                  <span className="text-[10px] font-extrabold text-slate-400 tracking-wider block">
                    {field.label}
                  </span>
                  <span className="font-extrabold text-slate-800 block break-words">
                    {field.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Row 3: Upcoming Appointment (Left) & Quick Access + Health Summary (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
            
            {/* Left Box: Upcoming Appointments Schedule */}
            <div className="lg:col-span-3 bg-white rounded-[24px] p-6 border border-slate-100 shadow-sm flex flex-col gap-5 text-left">
              <div className="flex items-center justify-between pb-2">
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-5 h-5 text-[#002094]" />
                  <h3 className="font-extrabold text-slate-800 text-sm tracking-wide uppercase">
                    Upcoming Appointment
                  </h3>
                </div>
                <button className="text-xs font-bold text-[#002094] hover:underline">
                  View All
                </button>
              </div>

              {/* Appointments loop */}
              <div className="flex flex-col gap-4">
                {appointments.map((apt) => (
                  <div key={apt.id} className="border border-slate-100 rounded-2xl p-4 flex items-center justify-between gap-4 hover:border-slate-200 transition-all bg-slate-50/50">
                    <div className="flex items-center gap-4">
                      {/* Date Badge */}
                      <div className="w-14 h-14 bg-white rounded-xl border border-slate-100 flex flex-col justify-center items-center flex-shrink-0 shadow-sm">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{apt.month}</span>
                        <span className="text-lg font-black text-slate-800 leading-none mt-1">{apt.day}</span>
                      </div>
                      <div>
                        <h4 className="font-extrabold text-slate-800 text-sm leading-snug">{apt.title}</h4>
                        <p className="text-xs font-medium text-slate-400 mt-1">{apt.doc}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider ${
                        apt.status === "Confirmed" 
                          ? "bg-emerald-50 text-emerald-600" 
                          : "bg-slate-100 text-slate-500"
                      }`}>
                        {apt.status}
                      </span>
                      <button className="p-1 text-slate-400 hover:text-slate-600 transition-colors">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Dashed button container */}
              <button 
                onClick={() => setShowBookModal(true)}
                className="w-full py-4 border-2 border-dashed border-slate-200 hover:border-blue-500/50 rounded-2xl flex items-center justify-center gap-2 text-slate-400 hover:text-[#002094] font-extrabold text-xs tracking-wide transition-all bg-white hover:bg-slate-50/50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Book New Appointment</span>
              </button>
            </div>

            {/* Right Box: Quick Access Tabs & Health Summary */}
            <div className="lg:col-span-2 flex flex-col gap-6">
              
              {/* Quick Access Card */}
              <div className="bg-white rounded-[24px] p-6 border border-slate-100 shadow-sm flex flex-col gap-5 text-left">
                <div className="flex items-center gap-2.5">
                  <Activity className="w-5 h-5 text-[#002094]" />
                  <h3 className="font-extrabold text-slate-800 text-sm tracking-wide uppercase">
                    Quick Access
                  </h3>
                </div>

                {/* Sub Tab Headers */}
                <div className="flex border-b border-slate-100">
                  {["Prescriptions", "Lab Results", "Vaccinations"].map((tab) => {
                    const isActive = activeQuickAccessTab === tab;
                    return (
                      <button
                        key={tab}
                        onClick={() => setActiveQuickAccessTab(tab)}
                        className={`flex-1 text-center py-2.5 text-xs font-bold tracking-wide border-b-2 transition-all cursor-pointer ${
                          isActive 
                            ? "border-[#002094] text-[#002094]" 
                            : "border-transparent text-slate-400 hover:text-slate-600"
                        }`}
                      >
                        {tab}
                      </button>
                    );
                  })}
                </div>

                {/* Active Tab contents */}
                <div className="space-y-4 pt-1">
                  {activeQuickAccessTab === "Prescriptions" && (
                    <>
                      <div className="flex items-start gap-4">
                        <div className="p-3 bg-blue-50 text-blue-600 rounded-xl flex-shrink-0">
                          <Pill className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-slate-800 text-sm leading-tight">Lisinopril 10mg</h4>
                          <p className="text-xs text-slate-400 mt-1 font-semibold">Take 1 tablet daily. 20 tablets remaining.</p>
                          <div className="flex items-center gap-3.5 mt-2.5">
                            <button className="text-xs font-extrabold text-[#002094] hover:underline">
                              Request Refill
                            </button>
                            <button className="text-xs font-semibold text-slate-400 hover:underline">
                              Details
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 my-2" />

                      <div className="flex items-start gap-4">
                        <div className="p-3 bg-blue-50 text-blue-600 rounded-xl flex-shrink-0">
                          <Pill className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-slate-800 text-sm leading-tight">Amoxicillin 500mg</h4>
                          <p className="text-xs text-slate-400 mt-1 font-semibold">Take 3 times daily for 7 days. Finish the course.</p>
                          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mt-2.5">
                            No refills available
                          </span>
                        </div>
                      </div>
                    </>
                  )}

                  {activeQuickAccessTab === "Lab Results" && (
                    <div className="py-4 text-center text-slate-400 text-xs font-semibold">
                      Lab reports results are fully updated.
                    </div>
                  )}

                  {activeQuickAccessTab === "Vaccinations" && (
                    <div className="py-4 text-center text-slate-400 text-xs font-semibold">
                      All vaccinations are up to date. (6 registered)
                    </div>
                  )}
                </div>
              </div>

              {/* Health Summary Card */}
              <div className="bg-white rounded-[24px] p-6 border border-slate-100 shadow-sm flex flex-col gap-4 text-left">
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3 mb-1">
                  <HealthIcon className="w-5 h-5 text-[#002094]" />
                  <h3 className="font-extrabold text-slate-800 text-sm tracking-wide uppercase">
                    Health Summary
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-xs">
                  <div>
                    <span className="text-[10px] font-extrabold text-slate-400 tracking-wider block uppercase">
                      LAST VISIT
                    </span>
                    <span className="font-extrabold text-slate-800 block mt-1">Sep 15, 2024</span>
                    <span className="text-[10px] font-bold text-slate-400 mt-0.5 block">General Checkup</span>
                  </div>

                  <div>
                    <span className="text-[10px] font-extrabold text-slate-400 tracking-wider block uppercase">
                      ALLERGIES
                    </span>
                    <span className="font-extrabold text-rose-500 block mt-1">Penicillin, Pollen</span>
                  </div>

                  <div>
                    <span className="text-[10px] font-extrabold text-slate-400 tracking-wider block uppercase">
                      NEXT APPOINTMENT
                    </span>
                    <span className="font-extrabold text-slate-800 block mt-1">Oct 24, 2024</span>
                    <span className="text-[10px] font-bold text-slate-400 mt-0.5 block">Cardiology Consultation</span>
                  </div>

                  <div>
                    <span className="text-[10px] font-extrabold text-slate-400 tracking-wider block uppercase">
                      CHRONIC CONDITIONS
                    </span>
                    <span className="font-extrabold text-slate-800 block mt-1">Hypertension</span>
                  </div>
                </div>
              </div>

            </div>

          </div>

          {/* Emergency Assistance Footer Banner */}
          <div className="bg-[#002094] rounded-[24px] p-6 border border-transparent shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 text-left">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center text-white">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div className="text-white">
                <h4 className="font-extrabold text-base leading-tight">Need immediate assistance?</h4>
                <p className="text-xs text-blue-200 mt-1 font-semibold">Our healthcare team is here 24/7 for you.</p>
              </div>
            </div>

            <div className="flex gap-4 w-full md:w-auto">
              <button 
                onClick={() => Swal.fire("Calling Emergency Service: +94 11 234 5678")}
                className="flex-1 md:flex-none px-6 py-3 bg-white text-[#002094] rounded-xl font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 hover:bg-blue-50 cursor-pointer"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Call Emergency</span>
              </button>

              <button 
                onClick={() => Swal.fire("Connecting you with the on-duty Physician...")}
                className="flex-1 md:flex-none px-6 py-3 bg-[#001773] hover:bg-[#00115c] text-white border border-blue-900 rounded-xl font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Message Doctor</span>
              </button>
            </div>
          </div>
            </>
          )}

          {activeSidebarItem === "Lab Results" && (
            <LabResultsView patient={patient} />
          )}

          {activeSidebarItem === "Medical Records" && (
            <MedicalRecordsView 
              patient={patient} 
              setActiveSidebarItem={setActiveSidebarItem} 
              searchQuery={searchQuery} 
            />
          )}

        </main>
      </div>

      {/* Appointment Booking Modal */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm animate-fade-in-up">
          <div className="w-full max-w-[450px] bg-white rounded-3xl p-6 sm:p-8 shadow-2xl relative text-left">
            <h3 className="text-lg font-black text-[#002094] mb-2">Book Clinical Appointment</h3>
            <p className="text-xs text-slate-400 font-semibold mb-6">
              Request checkups with specialized physicians.
            </p>

            <form onSubmit={handleBookAppointment} className="space-y-4">
              <div>
                <label className="text-slate-500 font-bold text-xs tracking-wider uppercase mb-1.5 block">
                  Select Physician
                </label>
                <select
                  value={bookingDoctor}
                  onChange={(e) => setBookingDoctor(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 focus:border-blue-500 rounded-xl text-sm font-semibold text-slate-800 outline-none cursor-pointer"
                >
                  <option value="Dr. Sarah Mitchell">Dr. Sarah Mitchell (General Practice)</option>
                  <option value="Dr. Adrian Ross">Dr. Adrian Ross (Cardiology)</option>
                  <option value="Dr. Robert Chen">Dr. Robert Chen (Dentistry)</option>
                  <option value="Dr. Clara Wu">Dr. Clara Wu (Pediatrics)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-500 font-bold text-xs tracking-wider uppercase mb-1.5 block">
                  Preferred Date
                </label>
                <input
                  type="date"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 focus:border-blue-500 rounded-xl text-sm font-semibold text-slate-800 outline-none"
                />
              </div>

              <div>
                <label className="text-slate-500 font-bold text-xs tracking-wider uppercase mb-1.5 block">
                  Symptoms / Reason
                </label>
                <textarea
                  placeholder="Describe your symptoms or reason for booking..."
                  rows="3"
                  value={bookingReason}
                  onChange={(e) => setBookingReason(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 focus:border-blue-500 rounded-xl text-sm font-semibold text-slate-800 outline-none resize-none placeholder:text-slate-300"
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setShowBookModal(false)}
                  className="flex-1 py-3 border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#002094] hover:bg-[#001773] text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/10 transition-all cursor-pointer"
                >
                  Book Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Profile Picture Modal */}
      <PatientProfilePicModal 
        isOpen={showProfilePicModal} 
        onClose={() => setShowProfilePicModal(false)} 
        onSuccess={(picUrl) => {
          setPatient(prev => ({ ...prev, profilePic: picUrl }));
        }}
      />

    </div>
  );
}
