import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Calendar, 
  Clock, 
  User, 
  Plus, 
  Printer, 
  RefreshCw, 
  CheckCircle, 
  AlertTriangle,
  FileSpreadsheet
} from 'lucide-react';
import Swal from 'sweetalert2';
import { getDoctorProfile } from '../api/doctorProfileApi';

// Sample pre-populated lists to match screenshot layout and look extremely premium
const INITIAL_THEATRES = [
  { id: 'OT-01', name: 'OT-01 (In Use)', status: 'CRITICAL', statusColor: 'bg-red-100 text-red-700 border-red-200' },
  { id: 'OT-02', name: 'OT-02 (Cleaning)', status: 'AVAILABLE SOON', statusColor: 'bg-amber-100 text-amber-700 border-amber-200' },
  { id: 'OT-03', name: 'OT-03 (Ready)', status: 'VACANT', statusColor: 'bg-blue-100 text-blue-700 border-blue-200' }
];

const INITIAL_PENDING_REPORTS = [
  { id: '1', patientName: 'John Doe', procedure: 'Appendectomy (Laparoscopic)', timeAgo: 'Completed 2h ago' },
  { id: '2', patientName: 'Alice Walker', procedure: 'Hernia Repair', timeAgo: 'Completed 4h ago' }
];

const INITIAL_LOGS = [
  { 
    id: 'SRG-9901', 
    patientName: 'Robert Miller', 
    initials: 'RM',
    surgeon: 'Dr. Sarah Smith', 
    anesthesiologist: 'Dr. Kovac', 
    details: 'Successful placement of coronary stent. Vitals stable.', 
    status: 'SUCCESSFUL',
    statusColor: 'bg-emerald-100 text-emerald-700 border-emerald-200' 
  },
  { 
    id: 'SRG-9842', 
    patientName: 'Elena Bennett', 
    initials: 'EB',
    surgeon: 'Dr. Mark Zhang', 
    anesthesiologist: 'Dr. Kovac', 
    details: 'Routine appendectomy completed. Patient transferred to recovery room under observation.', 
    status: 'OBSERVATION',
    statusColor: 'bg-amber-100 text-amber-700 border-amber-200' 
  }
];

const OTManagement = () => {
  const [doctor, setDoctor] = useState(null);
  
  // Form State
  const [procedureType, setProcedureType] = useState('Laparoscopic Cholecystectomy');
  const [priority, setPriority] = useState('Elective'); // 'Elective' or 'Emergency'
  const [scheduledDate, setScheduledDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [duration, setDuration] = useState('120');
  const [primaryDiagnosis, setPrimaryDiagnosis] = useState('');
  const [preOpInstructions, setPreOpInstructions] = useState('');
  const [patientName, setPatientName] = useState('Sarah Jenkins');

  // Lists State
  const [theatres, setTheatres] = useState(INITIAL_THEATRES);
  const [pendingReports, setPendingReports] = useState(INITIAL_PENDING_REPORTS);
  const [logs, setLogs] = useState(INITIAL_LOGS);

  useEffect(() => {
    const fetchDoc = async () => {
      try {
        const data = await getDoctorProfile();
        setDoctor(data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchDoc();
  }, []);

  const handleConfirmSchedule = (e) => {
    e.preventDefault();
    if (!scheduledDate || !startTime || !procedureType) {
      Swal.fire({
        icon: 'error',
        title: 'Missing Fields',
        text: 'Please ensure Date, Start Time and Procedure Type are filled.'
      });
      return;
    }

    Swal.fire({
      title: 'Confirm Surgical Schedule?',
      text: `Are you sure you want to schedule ${procedureType} for patient ${patientName}?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Confirm Schedule'
    }).then((result) => {
      if (result.isConfirmed) {
        // Add to logs or upcoming list
        const newLog = {
          id: `SRG-${Math.floor(1000 + Math.random() * 9000)}`,
          patientName: patientName,
          initials: patientName.split(' ').map(n => n[0]).join('').toUpperCase(),
          surgeon: doctor?.fullName || 'Dr. Arjun Mehta',
          anesthesiologist: 'Dr. Kovac',
          details: `${procedureType} scheduled on ${scheduledDate} at ${startTime}. Primary Diagnosis: ${primaryDiagnosis || 'N/A'}.`,
          status: priority === 'Emergency' ? 'OBSERVATION' : 'SUCCESSFUL',
          statusColor: priority === 'Emergency' ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-emerald-100 text-emerald-700 border-emerald-200'
        };
        
        setLogs([newLog, ...logs]);
        
        Swal.fire({
          icon: 'success',
          title: 'Scheduled successfully',
          text: 'The surgical room reservation has been confirmed.'
        });

        // Reset some form values
        setPrimaryDiagnosis('');
        setPreOpInstructions('');
      }
    });
  };

  const handleDiscard = () => {
    Swal.fire({
      title: 'Discard draft?',
      text: 'This will reset the schedule inputs.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#BA1A1A',
      confirmButtonText: 'Discard'
    }).then((result) => {
      if (result.isConfirmed) {
        setProcedureType('Laparoscopic Cholecystectomy');
        setPriority('Elective');
        setScheduledDate('');
        setStartTime('');
        setDuration('120');
        setPrimaryDiagnosis('');
        setPreOpInstructions('');
      }
    });
  };

  const handleCompleteReport = (report) => {
    Swal.fire({
      title: `Complete Post-Op Report`,
      html: `
        <div style="text-align: left;" class="text-xs">
          <label style="font-weight: bold;">Patient:</label> ${report.patientName}<br/>
          <label style="font-weight: bold;">Procedure:</label> ${report.procedure}<br/><br/>
          <label style="font-weight: bold; margin-bottom: 5px; display:block;">Operation Outcome & Notes</label>
          <textarea id="outcome-notes" class="swal2-textarea" style="margin: 0; width: 100%; height: 80px;" placeholder="Successful placement of..."></textarea>
        </div>
      `,
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Submit Report',
      preConfirm: () => {
        const notes = document.getElementById('outcome-notes').value;
        if (!notes) {
          Swal.showValidationMessage('Outcome notes are required');
        }
        return notes;
      }
    }).then((result) => {
      if (result.isConfirmed) {
        const newLog = {
          id: `SRG-${Math.floor(1000 + Math.random() * 9000)}`,
          patientName: report.patientName,
          initials: report.patientName.split(' ').map(n => n[0]).join('').toUpperCase(),
          surgeon: doctor?.fullName || 'Dr. Arjun Mehta',
          anesthesiologist: 'Dr. Kovac',
          details: result.value,
          status: 'SUCCESSFUL',
          statusColor: 'bg-emerald-100 text-emerald-700 border-emerald-200'
        };

        setLogs([newLog, ...logs]);
        setPendingReports(pendingReports.filter(r => r.id !== report.id));

        Swal.fire({
          icon: 'success',
          title: 'Report Completed',
          text: 'The surgical logs have been updated successfully.'
        });
      }
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto p-2">
      
      {/* ================= TOP HEADER ================= */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            Operation Theatre Management
          </h1>
          <p className="text-gray-400 mt-1 text-[13px] font-medium">
            Schedule procedures, manage theatre occupancy, and track surgical outcomes.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
          <button 
            onClick={() => Swal.fire('Quick Schedule', 'Use the New Surgical Schedule form to book a slot.', 'info')}
            className="flex items-center justify-center gap-2 bg-[#061E8A] hover:bg-[#0c2bb3] text-white px-4 py-2.5 rounded-xl text-[13px] font-bold transition-all shadow-md cursor-pointer outline-none flex-1 md:flex-none"
          >
            <Plus size={16} />
            Schedule Surgery
          </button>
        </div>
      </div>

      {/* ================= MIDDLE GRID ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: FORM (8/12 width) */}
        <form onSubmit={handleConfirmSchedule} className="lg:col-span-8 bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-6">
          <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#061E8A] flex items-center justify-center">
              <Calendar size={16} />
            </div>
            <h2 className="text-base font-extrabold text-gray-900 tracking-tight">New Surgical Schedule</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Patient Select */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12.5px] font-bold text-gray-700">Patient Name</label>
              <input 
                type="text" 
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Enter patient name..."
                className="h-10 px-3.5 rounded-xl border border-gray-200 text-[13px] text-gray-800 placeholder-gray-400 outline-none focus:ring-1 focus:ring-[#061E8A]/30"
              />
            </div>

            {/* Procedure Type */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12.5px] font-bold text-gray-700">Procedure Type</label>
              <input 
                type="text" 
                value={procedureType} 
                onChange={(e) => setProcedureType(e.target.value)}
                className="h-10 px-3.5 rounded-xl border border-gray-200 text-[13px] text-gray-800 placeholder-gray-400 outline-none focus:ring-1 focus:ring-[#061E8A]/30"
                placeholder="e.g. Laparoscopic Cholecystectomy"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Case Priority */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12.5px] font-bold text-gray-700">Case Priority</label>
              <div className="flex gap-2 h-10">
                <button
                  type="button"
                  onClick={() => setPriority('Elective')}
                  className={`flex-1 rounded-xl font-bold text-[12.5px] transition-all flex items-center justify-center gap-1 border cursor-pointer ${
                    priority === 'Elective' 
                      ? 'bg-blue-50 text-[#061E8A] border-[#061E8A]/30' 
                      : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <CheckCircle size={14} />
                  Elective
                </button>
                <button
                  type="button"
                  onClick={() => setPriority('Emergency')}
                  className={`flex-1 rounded-xl font-bold text-[12.5px] transition-all flex items-center justify-center gap-1 border cursor-pointer ${
                    priority === 'Emergency' 
                      ? 'bg-red-50 text-red-600 border-red-200' 
                      : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <AlertTriangle size={14} />
                  Emergency
                </button>
              </div>
            </div>

            {/* Scheduled Date */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12.5px] font-bold text-gray-700">Scheduled Date</label>
              <input 
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="h-10 px-3.5 rounded-xl border border-gray-200 text-[13px] text-gray-800 outline-none focus:ring-1 focus:ring-[#061E8A]/30"
              />
            </div>

            {/* Start Time & Duration */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-bold text-gray-700">Start Time</label>
                <input 
                  type="time" 
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="h-10 px-2 rounded-xl border border-gray-200 text-[13px] text-gray-800 outline-none focus:ring-1 focus:ring-[#061E8A]/30"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-bold text-gray-700">Est. Duration</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={duration} 
                    onChange={(e) => setDuration(e.target.value)}
                    className="h-10 w-full pl-3.5 pr-10 rounded-xl border border-gray-200 text-[13px] text-gray-800 outline-none focus:ring-1 focus:ring-[#061E8A]/30"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">min</span>
                </div>
              </div>
            </div>
          </div>

          {/* Subsection: Pre-operative Clinical Notes */}
          <div className="bg-[#F8F9FC] border border-gray-200/60 rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-[#061E8A]">
              <FileText size={16} />
              <span className="text-[13px] font-extrabold">Pre-operative Clinical Notes</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold text-gray-500">Primary Diagnosis</label>
                <textarea 
                  value={primaryDiagnosis}
                  onChange={(e) => setPrimaryDiagnosis(e.target.value)}
                  placeholder="Enter patient diagnosis and clinical justification..."
                  className="h-24 p-3 rounded-xl border border-gray-200 bg-white text-[12.5px] text-gray-800 placeholder-gray-400 outline-none focus:ring-1 focus:ring-[#061E8A]/30 resize-none"
                />
              </div>
              
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold text-gray-500">Pre-Op Instructions</label>
                <textarea 
                  value={preOpInstructions}
                  onChange={(e) => setPreOpInstructions(e.target.value)}
                  placeholder="Anesthesia requirements, fasting instructions, etc..."
                  className="h-24 p-3 rounded-xl border border-gray-200 bg-white text-[12.5px] text-gray-800 placeholder-gray-400 outline-none focus:ring-1 focus:ring-[#061E8A]/30 resize-none"
                />
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button 
              type="button" 
              onClick={handleDiscard}
              className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-500 hover:text-gray-700 hover:bg-gray-50 font-bold text-[13px] transition-all cursor-pointer outline-none"
            >
              Discard Draft
            </button>
            <button 
              type="submit" 
              className="px-5 py-2.5 rounded-xl bg-[#061E8A] hover:bg-[#0c2bb3] text-white font-bold text-[13px] transition-all shadow-md cursor-pointer outline-none"
            >
              Confirm Schedule
            </button>
          </div>
        </form>

        {/* RIGHT COLUMN: OCCUPANCY & REPORTS (4/12 width) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Theatre Occupancy Card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-extrabold text-[#061E8A] tracking-tight">Theatre Occupancy</h3>
              <FileSpreadsheet size={16} className="text-gray-400" />
            </div>

            <div className="flex flex-col gap-3">
              {theatres.map(room => (
                <div key={room.id} className="flex items-center justify-between p-3.5 bg-gray-50/50 hover:bg-gray-50 border border-gray-100 rounded-2xl transition-all">
                  <span className="text-[13px] font-bold text-gray-800">{room.name}</span>
                  <span className={`text-[9.5px] font-extrabold uppercase px-2.5 py-1 rounded-lg border tracking-wider ${room.statusColor}`}>
                    {room.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Pending Post-Op Reports Card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-extrabold text-[#061E8A] tracking-tight flex items-center gap-1.5">
                <RefreshCw size={14} className="animate-spin text-gray-400" />
                Pending Post-Op Reports
              </h3>
            </div>

            <div className="flex flex-col gap-4">
              {pendingReports.length === 0 ? (
                <p className="text-xs text-gray-400 italic text-center py-4">No pending post-op reports.</p>
              ) : (
                pendingReports.map(report => (
                  <div key={report.id} className="p-4 bg-gray-50/50 border border-gray-100 rounded-2xl flex flex-col gap-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-[13.5px] font-extrabold text-gray-800 leading-tight">{report.patientName}</h4>
                        <p className="text-xs text-gray-500 font-semibold mt-1">{report.procedure}</p>
                      </div>
                      <span className="text-[10px] text-gray-400 font-semibold">{report.timeAgo}</span>
                    </div>

                    <button 
                      type="button"
                      onClick={() => handleCompleteReport(report)}
                      className="w-full py-2 border border-[#061E8A]/20 hover:border-[#061E8A] text-[#061E8A] hover:bg-[#061E8A]/5 font-bold text-[11px] rounded-xl transition-all cursor-pointer outline-none"
                    >
                      COMPLETE REPORT
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

      {/* ================= BOTTOM SECTION: LOGS ================= */}
      <div className="flex flex-col gap-1.5 mt-2">
        <h2 className="text-[17px] font-extrabold text-gray-900 tracking-tight">Post-Operative Logs</h2>
        <p className="text-gray-400 text-[12.5px] font-semibold">
          Detailed tracking of surgical outcomes and patient recovery paths.
        </p>

        <div className="bg-white rounded-[2rem] border border-gray-200 shadow-sm overflow-hidden mt-2">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-gray-500 text-[12px] font-extrabold bg-gray-50/50">
                  <th className="py-4 px-6">Patient & Case</th>
                  <th className="py-4 px-6">Surgeon</th>
                  <th className="py-4 px-6">Procedure Details</th>
                  <th className="py-4 px-6">Outcome Status</th>
                  <th className="py-4 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-[13px] text-gray-800">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/30 transition-colors">
                    <td className="py-4.5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-100/60 text-[#061E8A] font-extrabold text-[12.5px] flex items-center justify-center shrink-0">
                          {log.initials}
                        </div>
                        <div>
                          <h4 className="font-extrabold text-gray-900 leading-tight">{log.patientName}</h4>
                          <p className="text-[10px] text-gray-400 font-semibold mt-1">Case ID: #{log.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4.5 px-6">
                      <div className="font-bold text-gray-900">{log.surgeon}</div>
                      <div className="text-[11px] text-gray-400 mt-0.5">Anes: {log.anesthesiologist}</div>
                    </td>
                    <td className="py-4.5 px-6 max-w-sm">
                      <p className="text-gray-500 line-clamp-2 leading-relaxed">{log.details}</p>
                    </td>
                    <td className="py-4.5 px-6">
                      <span className={`text-[9.5px] font-extrabold uppercase px-2.5 py-1 rounded-lg border tracking-wider ${log.statusColor}`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="py-4.5 px-6 text-center">
                      <button 
                        onClick={() => Swal.fire({
                          title: 'Surgical Notes',
                          text: log.details,
                          icon: 'info',
                          confirmButtonColor: '#061E8A'
                        })}
                        className="text-[#061E8A] hover:underline font-extrabold text-[12.5px] cursor-pointer outline-none bg-transparent"
                      >
                        View Notes
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

    </div>
  );
};

export default OTManagement;
