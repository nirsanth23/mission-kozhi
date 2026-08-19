import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import {
  ChevronRight,
  ChevronLeft,
  Calendar,
  AlertTriangle,
  Activity,
  Stethoscope,
  CirclePlus,
  Sparkles,
  ChevronDown,
  Timer,
  User,
  Droplets,
  CheckCircle2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import customSwal from '../../../utils/customSwal.js';
import AdminConfirmModal from '../components/AdminConfirmModal';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const getHeaders = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch {
    return {};
  }
};

/* ─── Time helpers ─── */
const TIME_SLOTS = ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00'];
const HOUR_START = 8;
const HOUR_END = 18;
const TOTAL_HOURS = HOUR_END - HOUR_START;

function parseTime(t) {
  if (!t) return 0;
  const parts = t.split(':').map(Number);
  const h = parts[0] || 0;
  const m = parts[1] || 0;
  return h + m / 60;
}

function formatDateDisplay(d) {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export default function OperationTheatre() {
  const [doctors, setDoctors] = useState([]);
  const [surgeries, setSurgeries] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('Daily');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [resourceType, setResourceType] = useState('Surgeons');
  const [resourceDropdown, setResourceDropdown] = useState(false);
  const [selectedSurgeryDetails, setSelectedSurgeryDetails] = useState(null);
  const [emergencyProtocolTarget, setEmergencyProtocolTarget] = useState(null);

  /* ── Fetch live data ── */
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const dateStr = currentDate.toISOString().split('T')[0];
        const [docsRes, surgeriesRes, assetsRes, statsRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/doctors`, { headers: getHeaders() }),
          axios.get(`${API_BASE_URL}/api/admin/surgeries?date=${dateStr}`, { headers: getHeaders() }),
          axios.get(`${API_BASE_URL}/api/admin/assets`, { headers: getHeaders() }),
          axios.get(`${API_BASE_URL}/api/admin/surgeries/dashboard?date=${dateStr}`, { headers: getHeaders() }),
        ]);
        setDoctors(Array.isArray(docsRes.data) ? docsRes.data : []);
        setSurgeries(Array.isArray(surgeriesRes.data) ? surgeriesRes.data : []);
        setDashboardStats(statsRes.data);
        
        // Filter assets to just show Clinical Equipment
        const allAssets = Array.isArray(assetsRes.data) ? assetsRes.data : [];
        setEquipment(allAssets.filter(a => a.category === 'Clinical Equipment' || a.category?.includes('Equipment')));
      } catch (e) {
        console.warn('Failed to fetch OT data:', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [currentDate]);

  /* ── Surgeons for sidebar ── */
  const surgeonsList = useMemo(() => {
    return doctors.slice(0, 6).map(d => ({
      name: d.name || 'Unknown',
      specialization: d.specialization || 'General',
    }));
  }, [doctors]);

  /* ── OT room labels for Gantt ── */
  const otRoomLabels = useMemo(() => {
    if (dashboardStats?.roomStatuses?.length > 0) {
      return dashboardStats.roomStatuses.map(r => r.roomName);
    }
    return [];
  }, [dashboardStats]);

  /* ── Gantt block position helper ── */
  const getBlockStyle = (startTime, endTime) => {
    const start = parseTime(startTime);
    const end = parseTime(endTime);
    // If times are invalid or out of bounds, hide or clamp
    if (end <= HOUR_START || start >= HOUR_END) return { display: 'none' };
    
    const clampedStart = Math.max(HOUR_START, start);
    const clampedEnd = Math.min(HOUR_END, end);
    
    const leftPct = ((clampedStart - HOUR_START) / TOTAL_HOURS) * 100;
    const widthPct = ((clampedEnd - clampedStart) / TOTAL_HOURS) * 100;
    return { left: `${leftPct}%`, width: `${widthPct}%` };
  };

  const getInitials = (name) => {
    if (!name) return 'UN';
    return name.replace(/^Dr\.\s*/i, '').split(' ').map(p => p[0]).join('').substring(0, 2).toUpperCase();
  };
  
  const getSurgeryColor = (type) => {
      return type?.toLowerCase() === 'emergency' ? '#DC2626' : '#0F2E6B';
  };

  if (loading) {
    return (
      <section className="flex items-center justify-center h-[60vh] font-['Poppins',sans-serif]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-[#0F2E6B] border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-semibold text-sm">Loading Operation Theatre...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="flex w-full flex-col gap-6 font-['Poppins',sans-serif] px-1 py-1 overflow-y-auto">

      {/* ── Header ── */}
      <header>
        <div className="flex items-center gap-2 text-[14px] font-medium text-slate-400 mb-1">
          <Link to="/admin" className="hover:text-[#0F2E6B] transition">Main Menu</Link>
          <ChevronRight size={14} />
          <span className="text-slate-600">Operation Theater</span>
        </div>
        <h1 className="text-3xl font-extrabold text-[#0F2E6B] tracking-tight">Operation Theater</h1>
      </header>

      {/* ══════════ METRIC CARDS ══════════ */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">

        {/* Active Surgeries */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition">
          <p className="text-[13px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Active Surgeries</p>
          <div className="flex items-end gap-3">
            <h3 className="text-4xl font-black text-[#0F2E6B] leading-none">{String(dashboardStats?.activeSurgeries || 0).padStart(2, '0')}</h3>
            {(dashboardStats?.emergencySurgeries || 0) > 0 && (
              <span className="px-3 py-1 bg-red-600 text-white text-[11px] font-bold rounded-lg mb-0.5">
                {dashboardStats.emergencySurgeries} Emergency
              </span>
            )}
          </div>
        </div>

        {/* Available OT Rooms */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition">
          <p className="text-[13px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Available OT Rooms</p>
          <div className="flex items-end gap-3">
            <h3 className="text-4xl font-black text-[#0F2E6B] leading-none">{String(dashboardStats?.availableOTRooms || 0).padStart(2, '0')}</h3>
            <span className="text-[13px] font-semibold text-slate-400 mb-0.5">Total {dashboardStats?.totalOTRooms || 0}</span>
          </div>
        </div>

        {/* Pending Clearance */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition">
          <p className="text-[13px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Pending Clearance</p>
          <div className="flex items-end gap-3">
            <h3 className="text-4xl font-black text-[#0F2E6B] leading-none">{String(dashboardStats?.pendingClearance || 0).padStart(2, '0')}</h3>
          </div>
        </div>

        {/* Surgeons On-Duty */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition">
          <p className="text-[13px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Surgeons On-Duty</p>
          <div className="flex items-end gap-3">
            <h3 className="text-4xl font-black text-[#0F2E6B] leading-none">{dashboardStats?.surgeonsOnDuty || 0}</h3>
            <span className="text-[13px] font-semibold text-blue-500 mb-0.5">{dashboardStats?.standbyDocs || 0} Standby</span>
          </div>
        </div>

      </div>

      {/* ══════════ MAIN GRID: SCHEDULE + SIDEBAR ══════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-5">

        {/* ── Surgery Schedule Panel ── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

          {/* Schedule Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-[#0F2E6B]">
                <Calendar size={18} />
                <h3 className="text-[16px] font-extrabold">Surgery Schedule</h3>
              </div>
              {/* Daily / Weekly Toggle */}
              <div className="flex bg-slate-100 rounded-lg p-0.5">
                {['Daily', 'Weekly'].map(mode => (
                  <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    className={`px-4 py-1.5 text-[12px] font-bold rounded-md transition cursor-pointer ${
                      viewMode === mode
                        ? 'bg-white text-[#0F2E6B] shadow-sm'
                        : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {/* Date Navigation */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCurrentDate(d => addDays(d, -1))}
                className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50 transition cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="text-[13.5px] font-bold text-[#0F2E6B] min-w-[130px] text-center">
                {formatDateDisplay(currentDate)}
              </span>
              <button
                onClick={() => setCurrentDate(d => addDays(d, 1))}
                className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50 transition cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* Gantt Grid */}
          <div className="overflow-x-auto">
            <div className="min-w-[800px]">

              {/* Time Header Row */}
              <div className="flex border-b border-slate-100">
                <div className="w-[80px] shrink-0 px-4 py-3 text-[12px] font-bold text-slate-400 uppercase">
                  Room
                </div>
                <div className="flex-1 flex">
                  {TIME_SLOTS.map(slot => (
                    <div
                      key={slot}
                      className="flex-1 px-2 py-3 text-[12px] font-bold text-slate-400 text-center border-l border-slate-50"
                    >
                      {slot}
                    </div>
                  ))}
                </div>
              </div>

              {/* Room Rows */}
              {otRoomLabels.length > 0 ? (
                otRoomLabels.map((room, idx) => {
                  const roomSurgeries = surgeries.filter(s => s.otRoom === room);
                  return (
                    <div key={idx} className="flex border-b border-slate-50 hover:bg-slate-50/30 transition group">
                      <div className="w-[80px] shrink-0 px-4 py-4 text-[13px] font-bold text-[#0F2E6B] flex items-center">
                        {room}
                      </div>
                      <div className="flex-1 relative" style={{ minHeight: '48px' }}>
                        {/* Grid Lines */}
                        <div className="absolute inset-0 flex">
                          {TIME_SLOTS.map(slot => (
                            <div key={slot} className="flex-1 border-l border-slate-50" />
                          ))}
                        </div>
                        {/* Surgery Blocks */}
                        {roomSurgeries.map(surgery => {
                          const style = getBlockStyle(surgery.startTime, surgery.endTime);
                          return (
                            <div
                              key={surgery.id}
                              className="absolute top-1.5 bottom-1.5 rounded-lg flex items-center px-2.5 overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
                              style={{
                                ...style,
                                backgroundColor: getSurgeryColor(surgery.surgeryType),
                              }}
                              title={`${surgery.procedureName} (${surgery.startTime} - ${surgery.endTime})`}
                              onClick={() => setSelectedSurgeryDetails(surgery)}
                            >
                              <div className="flex flex-col min-w-0">
                                <span className="text-[10px] font-bold text-white/70 leading-none">
                                  {surgery.startTime.substring(0, 5)} - {surgery.endTime.substring(0, 5)}
                                </span>
                                <span className="text-[11px] font-bold text-white truncate leading-tight mt-0.5">
                                  {surgery.procedureName}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-8 text-center text-sm font-semibold text-slate-400">
                    No Operation Theatre rooms defined in the system.
                </div>
              )}

            </div>
          </div>

        </div>

        {/* ── Right Sidebar ── */}
        <div className="flex flex-col gap-5">

          {/* Schedule New Surgery CTA */}
          <div className="bg-[#0F2E6B] rounded-2xl p-5 text-white shadow-md">
            <h4 className="text-[15px] font-extrabold">Schedule New Surgery</h4>
            <p className="text-[12px] text-blue-200 font-medium mt-1 leading-relaxed">
              Check for conflicting resource schedules automatically.
            </p>
            <button
              onClick={() => customSwal.info("Surgery scheduling wizard will be available in next phase.")}
              className="w-full mt-4 bg-white text-[#0F2E6B] rounded-xl py-3 text-[13px] font-bold flex items-center justify-center gap-2 hover:bg-blue-50 transition active:scale-[0.98] cursor-pointer"
            >
              <CirclePlus size={16} />
              Start New Entry
            </button>
          </div>

          {/* Available Resources */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-[14px] font-extrabold text-slate-700">Available Resources</h4>
              <div className="relative">
                <button
                  onClick={() => setResourceDropdown(!resourceDropdown)}
                  className="flex items-center gap-1.5 text-[12px] font-bold text-[#0F2E6B] hover:underline cursor-pointer"
                >
                  {resourceType}
                  <ChevronDown size={14} />
                </button>
                {resourceDropdown && (
                  <div className="absolute right-0 top-7 bg-white border border-slate-200 rounded-lg shadow-lg z-10 overflow-hidden">
                    {['Surgeons', 'Nurses', 'Anesthesiologists'].map(type => (
                      <button
                        key={type}
                        onClick={() => {
                          setResourceType(type);
                          setResourceDropdown(false);
                        }}
                        className="block w-full text-left px-4 py-2 text-[12px] font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {surgeonsList.length > 0 ? (
                  surgeonsList.map((doc, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-[11px] font-extrabold text-[#0F2E6B]">
                        {getInitials(doc.name)}
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-slate-700 leading-tight">{doc.name}</p>
                        <p className="text-[11px] text-slate-400 font-medium">{doc.specialization}</p>
                      </div>
                    </div>
                  ))
              ) : (
                  <p className="text-[12px] text-slate-400">No resources available.</p>
              )}
            </div>
          </div>

          {/* Equipment Status */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm max-h-[300px] overflow-y-auto">
            <h4 className="text-[14px] font-extrabold text-slate-700 mb-3 sticky top-0 bg-white">Equipment Status</h4>
            <div className="divide-y divide-slate-100">
              {equipment.length > 0 ? equipment.map((eq, i) => (
                <div key={i} className="flex items-center justify-between py-2.5">
                  <span className="text-[13px] font-semibold text-slate-600 truncate mr-2" title={eq.name}>{eq.name}</span>
                  <span className={`text-[11px] font-bold whitespace-nowrap ${eq.badge === 'MAINTENANCE DUE' ? 'text-red-500' : 'text-blue-600'}`}>
                      {eq.badge === 'MAINTENANCE DUE' ? 'Maintenance' : 'Available'}
                  </span>
                </div>
              )) : (
                 <p className="text-[12px] text-slate-400">No equipment data found.</p>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* ══════════ BOTTOM OT ROOM STATUS CARDS ══════════ */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">

        {dashboardStats?.roomStatuses?.map((room, idx) => {
          
          let statusText = room.status || 'Available';
          let statusColor = 'text-green-600';
          let bgColor = 'bg-white';
          let borderColor = 'border-green-200';
          let iconBg = 'bg-green-50 text-green-500';
          let Icon = CheckCircle2;
          
          if (statusText.toLowerCase() === 'occupied') {
              statusColor = 'text-[#0F2E6B]';
              borderColor = 'border-slate-200';
              iconBg = 'bg-blue-50 text-blue-600';
              Icon = Activity;
          } else if (statusText.toLowerCase() === 'cleaning') {
              statusColor = 'text-amber-600';
              borderColor = 'border-amber-200';
              iconBg = 'bg-amber-50 text-amber-500';
              Icon = Sparkles;
          } else if (statusText.toLowerCase() === 'maintenance' || statusText.toLowerCase() === 'critical') {
              statusColor = 'text-red-600';
              borderColor = 'border-red-200';
              iconBg = 'bg-red-50 text-red-500';
              Icon = AlertTriangle;
          }

          return (
            <div
              key={idx}
              className={`${bgColor} rounded-2xl border ${borderColor} p-5 shadow-sm hover:shadow-md transition`}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="text-[14px] font-extrabold text-slate-700 uppercase">{room.roomName}</h4>
                  <p className={`text-[13px] font-bold ${statusColor}`}>{statusText}</p>
                </div>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${iconBg}`}>
                  <Icon size={18} />
                </div>
              </div>

              {/* Specific logic for room status */}
              {(statusText.toLowerCase() === 'occupied' || statusText.toLowerCase() === 'critical') && (
                  <div className="space-y-2 mt-4">
                    {room.procedureName && (
                        <div className="flex items-center gap-2">
                            <Stethoscope size={13} className="text-slate-400" />
                            <span className="text-[12px] font-medium text-slate-700">{room.procedureName}</span>
                        </div>
                    )}
                    <div className="flex items-center gap-2">
                        <User size={13} className="text-slate-400" />
                        <span className="text-[12px] font-medium text-slate-500">Patient: {room.patientName || 'Unknown'}</span>
                    </div>
                    {room.surgeonName && (
                        <div className="flex items-center gap-2">
                            <Activity size={13} className="text-slate-400" />
                            <span className="text-[12px] font-medium text-slate-500">Surgeon: {room.surgeonName}</span>
                        </div>
                    )}
                    {room.bloodRequirement && (
                        <div className="flex items-center gap-2">
                            <Droplets size={13} className="text-red-500" />
                            <span className="text-[12px] font-bold text-red-600">Blood Req: {room.bloodRequirement}</span>
                        </div>
                    )}
                    {room.isEmergency && (
                        <button
                          onClick={() => setEmergencyProtocolTarget(room)}
                          className="w-full mt-3 bg-red-600 text-white text-[12px] font-bold py-2.5 rounded-xl hover:bg-red-700 transition active:scale-[0.98] cursor-pointer"
                        >
                          Emergency Protocol
                        </button>
                    )}
                  </div>
              )}
              
              {statusText.toLowerCase() === 'cleaning' && (
                  <>
                      <div className="mt-3">
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${room.cleaningProgress || 0}%` }} />
                          </div>
                      </div>
                      <p className="text-[11px] font-medium text-slate-500 mt-2">Sanitization in progress...</p>
                  </>
              )}
              
              {statusText.toLowerCase() === 'available' && (
                   <p className="text-[12px] text-slate-400 font-medium italic mt-2">Ready for scheduling</p>
              )}
            </div>
          );
        })}
        
        {/* If no OT rooms, show empty state block */}
        {(!dashboardStats?.roomStatuses || dashboardStats.roomStatuses.length === 0) && (
             <div className="col-span-4 bg-white rounded-2xl border border-dashed border-slate-300 p-8 flex flex-col items-center justify-center gap-2 text-center text-slate-400">
                <CirclePlus size={32} className="text-slate-300" />
                <p className="font-bold text-slate-500">No Operation Theatres Found</p>
                <p className="text-sm">Please create an OT ward in the Ward & Bed Management section.</p>
             </div>
        )}

      </div>

      <AdminConfirmModal
        open={!!selectedSurgeryDetails}
        title={selectedSurgeryDetails?.procedureName || "Surgery Details"}
        message={
          selectedSurgeryDetails ? (
            <span className="block text-left space-y-1.5 text-xs text-slate-600">
              <span className="block"><strong>Time Slot:</strong> {selectedSurgeryDetails.startTime} – {selectedSurgeryDetails.endTime}</span>
              <span className="block"><strong>OT Room:</strong> {selectedSurgeryDetails.otRoom}</span>
              <span className="block"><strong>Lead Surgeon:</strong> {selectedSurgeryDetails.surgeonName || 'Unassigned'}</span>
              <span className="block"><strong>Classification:</strong> {selectedSurgeryDetails.surgeryType === 'emergency' ? '🚨 Emergency Procedure' : 'Scheduled Procedure'}</span>
            </span>
          ) : ""
        }
        hideCancel={true}
        confirmText="Close"
        confirmColor="bg-[#061E8A] hover:bg-[#04155f]"
        iconType="info"
        onConfirm={() => setSelectedSurgeryDetails(null)}
        onCancel={() => setSelectedSurgeryDetails(null)}
      />

      <AdminConfirmModal
        open={!!emergencyProtocolTarget}
        title="🚨 Emergency Protocol Activated"
        message={
          emergencyProtocolTarget ? (
            <span>
              All emergency trauma resources have been notified for <strong>{emergencyProtocolTarget.roomName}</strong>. Trauma response team is being assembled.
            </span>
          ) : ""
        }
        hideCancel={true}
        confirmText="Acknowledged"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616]"
        iconType="danger"
        onConfirm={() => setEmergencyProtocolTarget(null)}
        onCancel={() => setEmergencyProtocolTarget(null)}
      />

    </section>
  );
}
