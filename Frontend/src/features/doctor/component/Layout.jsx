import React, { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { formatDoctorDisplayName } from '../utils/doctorName';

// The overarching layout template that provides the navigation sidebar, top menu, and ongoing session trackers.

const DashboardIcon = ({ className }) => (
  <svg
    width="25"
    height="28"
    viewBox="0 0 25 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M8.75 26.25V13.75H16.25V26.25M1.25 10L12.5 1.25L23.75 10V23.75C23.75 24.413 23.4866 25.0489 23.0178 25.5178C22.5489 25.9866 21.913 26.25 21.25 26.25H3.75C3.08696 26.25 2.45107 25.9866 1.98223 25.5178C1.51339 25.0489 1.25 24.413 1.25 23.75V10Z"
      stroke="#53B4E4"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const AppointmentsIcon = ({ className }) => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 26 26"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M12.6667 5.66667V12.6667L17.3333 15M24.3333 12.6667C24.3333 19.11 19.11 24.3333 12.6667 24.3333C6.22334 24.3333 1 19.11 1 12.6667C1 6.22334 6.22334 1 12.6667 1C19.11 1 24.3333 6.22334 24.3333 12.6667Z"
      stroke="#53B4E4"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const PatientsIcon = ({ className }) => (
  <svg
    width="23"
    height="25"
    viewBox="0 0 23 25"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M21.25 23.75V21.25C21.25 19.9239 20.7232 18.6521 19.7855 17.7145C18.8479 16.7768 17.5761 16.25 16.25 16.25H6.25C4.92392 16.25 3.65215 16.7768 2.71447 17.7145C1.77678 18.6521 1.25 19.9239 1.25 21.25V23.75M16.25 6.25C16.25 9.01142 14.0114 11.25 11.25 11.25C8.48858 11.25 6.25 9.01142 6.25 6.25C6.25 3.48858 8.48858 1.25 11.25 1.25C14.0114 1.25 16.25 3.48858 16.25 6.25Z"
      stroke="#53B4E4"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const SurgeryIcon = ({ className }) => (
  <svg
    width="30"
    height="30"
    viewBox="0 0 30 30"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path d="M11 14C9.67392 14 8.40215 13.4732 7.46447 12.5355C6.52678 11.5979 6 10.3261 6 9V5C6 4.73478 6.10536 4.48043 6.29289 4.29289C6.48043 4.10536 6.73478 4 7 4H8C8.26522 4 8.51957 3.89464 8.70711 3.70711C8.89464 3.51957 9 3.26522 9 3C9 2.73478 8.89464 2.48043 8.70711 2.29289C8.51957 2.10536 8.26522 2 8 2H7C6.20435 2 5.44129 2.31607 4.87868 2.87868C4.31607 3.44129 4 4.20435 4 5V9C4.00129 10.1297 4.27677 11.2423 4.8028 12.2421C5.32883 13.2419 6.08968 14.0991 7.02 14.74C7.91473 15.5273 8.64022 16.4881 9.15247 17.5642C9.66472 18.6402 9.95306 19.8091 10 21C10 22.8565 10.7375 24.637 12.0503 25.9497C13.363 27.2625 15.1435 28 17 28C18.8565 28 20.637 27.2625 21.9497 25.9497C23.2625 24.637 24 22.8565 24 21V19.86C24.9427 19.6166 25.7642 19.0378 26.3106 18.232C26.857 17.4262 27.0908 16.4488 26.9681 15.483C26.8454 14.5172 26.3747 13.6293 25.6442 12.9857C24.9137 12.3421 23.9736 11.987 23 11.987C22.0264 11.987 21.0863 12.3421 20.3558 12.9857C19.6253 13.6293 19.1546 14.5172 19.0319 15.483C18.9092 16.4488 19.143 17.4262 19.6894 18.232C20.2358 19.0378 21.0573 19.6166 22 19.86V21C22 22.3261 21.4732 23.5979 20.5355 24.5355C19.5979 25.4732 18.3261 26 17 26C15.6739 26 14.4021 25.4732 13.4645 24.5355C12.5268 23.5979 12 22.3261 12 21C12.0495 19.8077 12.3409 18.6379 12.8567 17.5617C13.3724 16.4855 14.1016 15.5255 15 14.74C15.9266 14.0968 16.6836 13.2387 17.2061 12.239C17.7285 11.2394 18.001 10.128 18 9V5C18 4.20435 17.6839 3.44129 17.1213 2.87868C16.5587 2.31607 15.7956 2 15 2H14C13.7348 2 13.4804 2.10536 13.2929 2.29289C13.1054 2.48043 13 2.73478 13 3C13 3.26522 13.1054 3.51957 13.2929 3.70711C13.4804 3.89464 13.7348 4 14 4H15C15.2652 4 15.5196 4.10536 15.7071 4.29289C15.8946 4.48043 16 4.73478 16 5V9C16 9.65661 15.8707 10.3068 15.6194 10.9134C15.3681 11.52 14.9998 12.0712 14.5355 12.5355C14.0712 12.9998 13.52 13.3681 12.9134 13.6194C12.3068 13.8707 11.6566 14 11 14ZM23 18C22.4696 18 21.9609 17.7893 21.5858 17.4142C21.2107 17.0391 21 16.5304 21 16C21 15.4696 21.2107 14.9609 21.5858 14.5858C21.9609 14.2107 22.4696 14 23 14C23.5304 14 24.0391 14.2107 24.4142 14.5858C24.7893 14.9609 25 15.4696 25 16C25 16.5304 24.7893 17.0391 24.4142 17.4142C24.0391 17.7893 23.5304 18 23 18Z" fill="#53B4E4"/>
  </svg>
);

const WardIcon = ({ className }) => (
  <svg
    width="28"
    height="25"
    viewBox="0 0 28 25"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M26.25 12.5H21.25L17.5 23.75L10 1.25L6.25 12.5H1.25"
      stroke="#53B4E4"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const SettingsIcon = ({ className }) => (
  <svg
    width="30"
    height="30"
    viewBox="0 0 30 30"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M15 18.75C17.0711 18.75 18.75 17.0711 18.75 15C18.75 12.9289 17.0711 11.25 15 11.25C12.9289 11.25 11.25 12.9289 11.25 15C11.25 17.0711 12.9289 18.75 15 18.75Z"
      stroke="#53B4E4"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M24.25 18.75C24.0836 19.127 24.034 19.5452 24.1075 19.9507C24.181 20.3562 24.3743 20.7304 24.6625 21.025L24.7375 21.1C24.9699 21.3322 25.1543 21.6079 25.2801 21.9114C25.406 22.2149 25.4707 22.5402 25.4707 22.8688C25.4707 23.1973 25.406 23.5226 25.2801 23.8261C25.1543 24.1296 24.9699 24.4053 24.7375 24.6375C24.5053 24.8699 24.2296 25.0543 23.9261 25.1801C23.6226 25.306 23.2973 25.3707 22.9688 25.3707C22.6402 25.3707 22.3149 25.306 22.0114 25.1801C21.7079 25.0543 21.4322 24.8699 21.2 24.6375L21.125 24.5625C20.8304 24.2743 20.4562 24.081 20.0507 24.0075C19.6452 23.934 19.227 23.9836 18.85 24.15C18.4803 24.3085 18.165 24.5716 17.9429 24.9069C17.7208 25.2423 17.6016 25.6353 17.6 26.0375V26.25C17.6 26.913 17.3366 27.5489 16.8678 28.0178C16.3989 28.4866 15.763 28.75 15.1 28.75C14.437 28.75 13.8011 28.4866 13.3322 28.0178C12.8634 27.5489 12.6 26.913 12.6 26.25V26.1375C12.5903 25.7238 12.4564 25.3225 12.2156 24.9859C11.9749 24.6493 11.6384 24.3929 11.25 24.25C10.873 24.0836 10.4548 24.034 10.0493 24.1075C9.64377 24.181 9.2696 24.3743 8.975 24.6625L8.9 24.7375C8.66782 24.9699 8.3921 25.1543 8.0886 25.2801C7.78511 25.406 7.45979 25.4707 7.13125 25.4707C6.80271 25.4707 6.47739 25.406 6.1739 25.2801C5.8704 25.1543 5.59468 24.9699 5.3625 24.7375C5.13006 24.5053 4.94566 24.2296 4.81985 23.9261C4.69404 23.6226 4.62928 23.2973 4.62928 22.9688C4.62928 22.6402 4.69404 22.3149 4.81985 22.0114C4.94566 21.7079 5.13006 21.4322 5.3625 21.2L5.4375 21.125C5.72567 20.8304 5.91898 20.4562 5.99251 20.0507C6.06603 19.6452 6.01639 19.227 5.85 18.85C5.69155 18.4803 5.42844 18.165 5.09308 17.9429C4.75772 17.7208 4.36473 17.6016 3.9625 17.6H3.75C3.08696 17.6 2.45107 17.3366 1.98223 16.8678C1.51339 16.3989 1.25 15.763 1.25 15.1C1.25 14.437 1.51339 13.8011 1.98223 13.3322C2.45107 12.8634 3.08696 12.6 3.75 12.6H3.8625C4.27624 12.5903 4.67751 12.4564 5.01412 12.2156C5.35074 11.9749 5.60714 11.6384 5.75 11.25C5.91639 10.873 5.96603 10.4548 5.89251 10.0493C5.81898 9.64377 5.62567 9.2696 5.3375 8.975L5.2625 8.9C5.03006 8.66782 4.84566 8.3921 4.71985 8.0886C4.59404 7.78511 4.52928 7.45979 4.52928 7.13125C4.52928 6.80271 4.59404 6.47739 4.71985 6.1739C4.84566 5.8704 5.03006 5.59468 5.2625 5.3625C5.49468 5.13006 5.7704 4.94566 6.0739 4.81985C6.37739 4.69404 6.70271 4.62928 7.03125 4.62928C7.35979 4.62928 7.68511 4.69404 7.9886 4.81985C8.2921 4.94566 8.56782 5.13006 8.8 5.3625L8.875 5.4375C9.1696 5.72567 9.54377 5.91898 9.94926 5.99251C10.3548 6.06603 10.773 6.01639 11.15 5.85H11.25C11.6197 5.69155 11.935 5.42844 12.1571 5.09308C12.3792 4.75772 12.4984 4.36473 12.5 3.9625V3.75C12.5 3.08696 12.7634 2.45107 13.2322 1.98223C13.7011 1.51339 14.337 1.25 15 1.25C15.663 1.25 16.2989 1.51339 16.7678 1.98223C17.2366 2.45107 17.5 3.08696 17.5 3.75V3.8625C17.5016 4.26473 17.6208 4.65772 17.8429 4.99308C18.065 5.32844 18.3803 5.59155 18.75 5.75C19.127 5.91639 19.5452 5.96603 19.9507 5.89251C20.3562 5.81898 20.7304 5.62567 21.025 5.3375L21.1 5.2625C21.3322 5.03006 21.6079 4.84566 21.9114 4.71985C22.2149 4.59404 22.5402 4.52928 22.8688 4.52928C23.1973 4.52928 23.5226 4.59404 23.8261 4.71985C24.1296 4.84566 24.4053 5.03006 24.6375 5.2625C24.8699 5.49468 25.0543 5.7704 25.1801 6.0739C25.306 6.37739 25.3707 6.70271 25.3707 7.03125C25.3707 7.35979 25.306 7.68511 25.1801 7.9886C25.0543 8.2921 24.8699 8.56782 24.6375 8.8L24.5625 8.875C24.2743 9.1696 24.081 9.54377 24.0075 9.94926C23.934 10.3548 23.9836 10.773 24.15 11.15V11.25C24.3085 11.6197 24.5716 11.935 24.9069 12.1571C25.2423 12.3792 25.6353 12.4984 26.0375 12.5H26.25C26.913 12.5 27.5489 12.7634 28.0178 13.2322C28.4866 13.7011 28.75 14.337 28.75 15C28.75 15.663 28.4866 16.2989 28.0178 16.7678C27.5489 17.2366 26.913 17.5 26.25 17.5H26.1375C25.7353 17.5016 25.3423 17.6208 25.0069 17.8429C24.6716 18.065 24.4085 18.3803 24.25 18.75Z"
      stroke="#53B4E4"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [today, setToday] = useState(new Date());
  const [doctor, setDoctor] = useState(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef(null);
  const [ongoingConsultation, setOngoingConsultation] = useState(null);

  useEffect(() => {
    const checkOngoing = () => {
      try {
        const data = localStorage.getItem('ongoingConsultation');
        setOngoingConsultation(data ? JSON.parse(data) : null);
      } catch (e) {
        setOngoingConsultation(null);
      }
    };

    checkOngoing();
    window.addEventListener('consultationStatusChanged', checkOngoing);
    return () => window.removeEventListener('consultationStatusChanged', checkOngoing);
  }, []);

  const notifications = [];

  const loadDoctorProfile = async () => {
    try {
      setLoadingDoctor(true);
      const data = await getDoctorProfile();
      setDoctor(data);
    } catch (error) {
      console.error('Failed to load doctor profile:', error);
    } finally {
      setLoadingDoctor(false);
    }
  };

  useEffect(() => {
    loadDoctorProfile();
  }, []);

  useEffect(() => {
    // Listen for profile updates from Settings page
    const handleProfileUpdate = () => {
      console.log('Profile update event received, reloading...');
      loadDoctorProfile();
    };
    
    window.addEventListener('doctorProfileUpdated', handleProfileUpdate);
    return () => window.removeEventListener('doctorProfileUpdated', handleProfileUpdate);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    // Keep the sidebar date accurate by refreshing at local midnight.
    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      1
    );
    const timeoutMs = nextMidnight.getTime() - now.getTime();

    const timer = setTimeout(() => setToday(new Date()), timeoutMs);
    return () => clearTimeout(timer);
  }, [today]);

  const weekday = today.toLocaleDateString('en-US', { weekday: 'long' });
  const day = String(today.getDate()).padStart(2, '0');
  const month = today.toLocaleDateString('en-US', { month: 'short' });
  const dayMonth = `${day} ${month}`;
  const year = today.getFullYear();

  const handleLogout = () => {
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', icon: DashboardIcon, path: '/doctor' },
    { name: 'Appointments', icon: AppointmentsIcon, path: '/doctor/appointments' },
    { name: 'Patients', icon: PatientsIcon, path: '/doctor/patients' },
    { name: 'Surgery', icon: SurgeryIcon, path: '/doctor/surgeries' },
    { name: 'Ward', icon: WardIcon, path: '/doctor/ward' },
    { name: 'Settings', icon: SettingsIcon, path: '/doctor/settings' },
  ];

  return (
    <div className="flex flex-col h-screen w-full bg-[#F9F9F9]">
      
      {/* TOPBAR */}
      <header className="h-[62px] bg-[#F9F9F9] border-b border-gray-200 flex items-center justify-between px-6 shrink-0 z-30">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <div className="w-3.5 h-3.5 rounded-full bg-[#355B85]"></div>
            <div className="w-3.5 h-3.5 rounded-full bg-[#4DA3D4]"></div>
          </div>
          <span className="font-extrabold text-[16px] tracking-tight text-gray-900 mt-0.5">Doctor Portal</span>
        </div>

        <div className="flex items-center gap-4 relative" ref={notificationRef}>
          {ongoingConsultation && location.pathname !== `/doctor/patients/${ongoingConsultation.patientId}/consultation` && (
            <button 
              onClick={() => navigate(`/doctor/patients/${ongoingConsultation.patientId}/consultation`, {
                state: { 
                  fromLabel: 'Appointments', 
                  fromPath: '/doctor/appointments',
                  appointmentId: ongoingConsultation.appointmentId 
                }
              })}
              className="hidden md:flex bg-[#FFF4E5] hover:bg-[#FFE0B2] text-[#FF9800] border border-[#FFB74D] px-4 py-1.5 rounded-full font-bold text-[12px] items-center gap-2 transition-colors mr-2 shadow-sm"
              title={`Return to consultation for ${ongoingConsultation.patientName}`}
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF9800] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#F57C00]"></span>
              </span>
              Ongoing Consultation
            </button>
          )}

          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className={`transition-colors outline-none relative p-2 rounded-full ${showNotifications ? 'bg-gray-100 text-[#4DA3D4]' : 'text-gray-600 hover:text-[#4DA3D4]'}`}
          >
            <Bell size={22} strokeWidth={2} />
            {notifications.length > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute top-[55px] right-24 w-[320px] bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="p-4 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
                <span className="font-bold text-[14px] text-gray-900">Notifications</span>
              </div>
              <div className="max-h-[300px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="p-4 text-[12px] text-gray-500">No notifications yet.</p>
                ) : (
                  notifications.map((notif) => (
                    <div key={notif.id} className="p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors flex gap-3">
                      <div className="mt-1">
                        {notif.type === 'success' ? <CheckCircle2 size={16} className="text-green-500" /> : 
                         notif.type === 'alert' ? <AlertCircle size={16} className="text-red-500" /> : 
                         <Clock size={16} className="text-blue-500" />}
                      </div>
                      <div>
                        <p className="font-bold text-[13px] text-gray-800 leading-tight">{notif.title}</p>
                        <p className="text-[11px] text-gray-500 mt-0.5">{notif.message}</p>
                        <p className="text-[10px] text-gray-400 mt-1">{notif.time}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="p-3 text-center border-t border-gray-50">
                <button 
                  onClick={() => { setShowNotifications(false); navigate('/doctor/notifications'); }}
                  className="text-[12px] font-bold text-[#4DA3D4] hover:text-[#3b8bb8] transition-colors"
                >
                  View All Notifications
                </button>
              </div>
            </div>
          )}

          <button onClick={handleLogout} className="flex items-center gap-2 text-gray-900 hover:text-red-600 transition-colors font-bold text-[15px] outline-none">
            <LogOut size={22} strokeWidth={2.5} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* SIDEBAR */}
        <aside className="w-[240px] bg-[#F9F9F9] shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col shrink-0 z-10">
          
          {/* DOCTOR PROFILE SECTION - CENTER ALIGNED */}
          <div className="flex flex-col items-center pt-8 pb-6 px-4"> 
            {loadingDoctor ? (
              <div className="text-gray-500 text-[12px]">Loading profile...</div>
            ) : doctor ? (
              <>
                <div className="w-[110px] h-[110px] rounded-full overflow-hidden bg-gray-100 mb-3 shadow-sm border-2 border-white ring-2 ring-gray-100">
                  <img 
                    src={doctor.profilePicture 
                      ? (doctor.profilePicture.startsWith('http') ? doctor.profilePicture : `/uploads/${doctor.profilePicture}?t=${Date.now()}`) 
                      : "https://randomuser.me/api/portraits/men/32.jpg"} 
                    alt="Doctor" 
                    className="w-full h-full object-cover" 
                  />
                </div>
                <h2 className="font-extrabold text-[14px] text-gray-900 text-center leading-tight">
                  {formatDoctorDisplayName(doctor.fullName, 'Dr. Unnamed')}
                </h2>
                <p className="text-gray-500 text-[12px] font-medium mt-1">{doctor.specialization || 'Specialist'}</p>
              </>
            ) : (
              <div className="text-gray-500 text-[12px]">Profile unavailable</div>
            )}
          </div>

          {/* DATE SECTION - LEFT ALIGNED (PX-8 matches nav items) */}
          <div className="px-8">
            <div className="w-full h-px bg-[#333333] mx-[-8px]"></div>
            <div className="py-2">
              <p className="text-gray-500 text-[14px] font-medium leading-none whitespace-nowrap tracking-normal">{weekday}</p>
              <p
                className="text-gray-900 text-[30px] font-semibold leading-none whitespace-nowrap tracking-normal"
                style={{ fontFamily: 'Poppins, sans-serif' }}
              >
                {dayMonth}
              </p>
              <p className="text-gray-500 text-[16px] font-medium leading-none whitespace-nowrap tracking-normal">{year}</p>
            </div>
            <div className="w-full h-px bg-[#333333] mx-[-8px]"></div>
          </div>

          <div className="mb-4"></div>

          <nav className="flex flex-col gap-1 px-4 pb-8 relative">
            {navItems.map((item) => {
              const isActive = item.path === '/doctor'
                ? location.pathname === '/doctor' || location.pathname === '/doctor/'
                : location.pathname.startsWith(item.path);
              return (
                <Link 
                  key={item.name} 
                  to={item.path}
                  className={`relative flex items-center gap-4 px-4 py-3 rounded-xl transition-all font-medium text-[16px] ${isActive ? 'text-[#53B4E4]' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
                >
                  {isActive && <div className="absolute left-[-16px] top-1/2 -translate-y-1/2 w-[6px] h-[44px] bg-[#53B4E4] rounded-r-md"></div>}
                  <item.icon />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="flex-1 overflow-y-auto p-8 bg-[#F9F9F9]">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
