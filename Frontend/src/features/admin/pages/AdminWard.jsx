import React, { useState, useEffect } from "react";
import axios from "axios";
import { 
  Plus, 
  Search, 
  Layout, 
  Bed as BedIcon, 
  User, 
  Stethoscope, 
  Droplet, 
  Thermometer, 
  Settings, 
  Trash2, 
  X,
  CheckCircle,
  AlertCircle,
  Calendar,
  Clock
} from "lucide-react";
import { getAllBeds, getAllWards, createWard, createBed, updateBed, deleteBed } from "../../../services/adminService";

const roomCategories = [
  { id: "Inpatient", name: "Inpatient Room", icon: <BedIcon size={16} /> },
];

const AdminWard = () => {
  const [wards, setWards] = useState([]);
  const [beds, setBeds] = useState([]);
  const [nurses, setNurses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedWard, setSelectedWard] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [showAddWardModal, setShowAddWardModal] = useState(false);
  const [showAddBedModal, setShowAddBedModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(null);

  // Forms
  const [newWardForm, setNewWardForm] = useState({ name: "", category: "General Ward", floor: "", capacity: 10 });
  const [newBedForm, setNewBedForm] = useState({ bedNumber: "", roomCategory: "Inpatient", roomType: "General" });
  const [assignForm, setAssignForm] = useState({ 
    nurseId: "", 
    doctorId: "", 
    workType: "General Care",
    startDate: new Date().toISOString().split('T')[0],
    endDate: "", 
    shiftLabel: "Morning Shift"
  });

  const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
  const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
  const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

  const [inpatients, setInpatients] = useState([]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (showAssignModal && assignForm.startDate) {
      fetchAvailableNurses(assignForm.startDate);
    }
  }, [assignForm.startDate, showAssignModal]);

  const fetchAvailableNurses = async (date) => {
    try {
      const nursesRes = await axios.get(`${API_BASE_URL}/api/admin/duty-schedule/nurses?date=${date}&mainCategory=Inpatient (IPD)`, { headers });
      setNurses(nursesRes.data);
    } catch (error) {
      console.error("Error fetching nurses for date:", error);
    }
  };

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const [wardsRes, bedsRes, assignmentsRes, nursesRes, inpatientsRes] = await Promise.all([
        getAllWards(), 
        getAllBeds(),
        axios.get(`${API_BASE_URL}/api/admin/nurse-room-assignments?date=${today}`, { headers }),
        axios.get(`${API_BASE_URL}/api/admin/duty-schedule/nurses?date=${today}&mainCategory=Inpatient (IPD)`, { headers }),
        axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers }) // Fetch all inpatients
      ]);

      setWards(wardsRes.data);
      setAssignments(assignmentsRes.data);
      setNurses(nursesRes.data);
      setInpatients(inpatientsRes.data);

      // Merge assignments and patients into beds for display
      const mergedBeds = bedsRes.data.map(bed => {
        // Find all active assignments for this room
        const roomAssignments = assignmentsRes.data.filter(a => 
          a.roomNumber === String(bed.bedNumber) && 
          a.wardUnit === bed.wardUnit && 
          a.status === "Active" &&
          a.nurseId && a.nurseId !== ""
        );
        
        // Sort by ID descending to get the latest one
        const assignment = roomAssignments.sort((a, b) => b.id - a.id)[0];
        const patient = inpatientsRes.data.find(p => p.bed === String(bed.bedNumber) && p.room === bed.wardUnit);
        
        return {
          ...bed,
          assignedNurseId: assignment?.nurseId,
          assignedNurseName: assignment?.nurseId, 
          shiftLabel: assignment?.shiftLabel,
          patientName: patient?.patientName,
          patientId: patient?.patientId,
          admissionDate: patient?.admissionDate
        };
      });
      setBeds(mergedBeds);

      if (wardsRes.data.length > 0 && !selectedWard) setSelectedWard(wardsRes.data[0]);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateWard = async (e) => {
    e.preventDefault();
    try {
      await createWard(newWardForm);
      await fetchInitialData();
      setShowAddWardModal(false);
    } catch (error) {
      alert("Failed to create ward");
    }
  };

  const handleCreateBed = async (e) => {
    e.preventDefault();
    const roomNum = parseInt(newBedForm.bedNumber);
    if (!roomNum || roomNum <= 0) {
      alert("Please enter a valid room number (must be greater than 0)");
      return;
    }
    try {
      const payload = {
        ...newBedForm,
        bedNumber: roomNum,
        wardUnit: selectedWard.name,
        status: "Available"
      };
      await createBed(payload);
      await fetchInitialData();
      setShowAddBedModal(false);
      setNewBedForm({ bedNumber: "", roomCategory: "Inpatient", roomType: "General" });
    } catch (error) {
      alert("Failed to create room");
    }
  };

  const handleAssignNurse = async (e) => {
    e.preventDefault();
    if (!assignForm.nurseId) {
      alert("Please select a nurse first!");
      return;
    }
    try {
      const payload = {
        nurseId: assignForm.nurseId,
        roomId: showAssignModal.id,
        roomNumber: String(showAssignModal.bedNumber),
        wardUnit: showAssignModal.wardUnit,
        startDate: assignForm.startDate,
        endDate: assignForm.endDate || null,
        shiftLabel: assignForm.shiftLabel,
        assignmentCategory: showAssignModal.roomCategory,
        workType: assignForm.workType,
        doctorId: assignForm.doctorId,
        status: "Active"
      };
      await axios.post(`${API_BASE_URL}/api/admin/nurse-room-assignments`, payload, { headers });
      alert("Nurse assigned successfully!");
      setShowAssignModal(null);
      setAssignForm({ 
        nurseId: "", 
        doctorId: "", 
        workType: "General Care",
        startDate: new Date().toISOString().split('T')[0],
        endDate: "", 
        shiftLabel: "Morning Shift"
      }); 
      fetchInitialData();
    } catch (error) {
      console.error("Assignment error:", error);
      alert("Failed to assign nurse. Please try again.");
    }
  };

  const handleOpenAssignModal = (room) => {
    setAssignForm({ 
      ...assignForm,
      nurseId: "",
      startDate: new Date().toISOString().split('T')[0]
    });
    setShowAssignModal(room);
  };

  const filteredBeds = selectedWard ? beds.filter(b => b.wardUnit === selectedWard.name) : [];

  if (loading) return <div className="p-8 text-center font-medium text-gray-500">Loading Ward Infrastructure...</div>;

  return (
    <div className="flex gap-8 h-[calc(100vh-120px)]">
      {/* Sidebar: Wards */}
      <div className="w-80 flex flex-col gap-6 overflow-hidden">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Layout className="text-blue-600" /> Wards
          </h2>
          <button 
            onClick={() => setShowAddWardModal(true)}
            className="p-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition"
          >
            <Plus size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
          {wards.map(ward => (
            <div 
              key={ward.id}
              onClick={() => setSelectedWard(ward)}
              className={`p-5 rounded-3xl border-2 cursor-pointer transition-all ${
                selectedWard?.id === ward.id ? 'border-blue-500 bg-blue-50/50 shadow-md' : 'border-gray-100 bg-white hover:border-blue-200'
              }`}
            >
              <h3 className="font-bold text-gray-800">{ward.name}</h3>
              <p className="text-xs text-gray-500 font-medium mt-1">{ward.category} • Floor {ward.floor}</p>
              <div className="mt-4 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500" style={{ width: '60%' }}></div>
                </div>
                <span className="text-[10px] font-bold text-gray-400">60% FULL</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content: Rooms */}
      <div className="flex-1 bg-white rounded-[40px] border border-gray-100 shadow-sm overflow-hidden flex flex-col">
        <div className="p-8 border-b border-gray-50 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
              {selectedWard?.name || "Select a Ward"}
            </h1>
            <p className="text-sm text-gray-500 font-medium">Room Management & Clinical Staff Assignment</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={() => setShowAddBedModal(true)}
              className="px-6 py-3 bg-gray-900 text-white rounded-2xl font-bold text-sm hover:bg-gray-800 transition shadow-lg shadow-gray-200"
            >
              Add Room
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredBeds.map(room => (
              <div key={room.id} className="group relative bg-white border border-gray-100 rounded-[32px] p-6 hover:shadow-xl hover:shadow-blue-50 transition-all duration-300">
                <div className="flex items-start justify-between mb-6">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                    room.roomCategory === 'Dressing' ? 'bg-orange-50 text-orange-500' :
                    room.roomCategory === 'Injection' ? 'bg-pink-50 text-pink-500' :
                    room.roomCategory === 'Consultant' ? 'bg-purple-50 text-purple-500' : 'bg-blue-50 text-blue-500'
                  }`}>
                    {roomCategories.find(c => c.id === room.roomCategory)?.icon || <BedIcon size={20} />}
                  </div>
                  <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    room.status === 'Available' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
                  }`}>
                    {room.status}
                  </div>
                </div>

                <h4 className="text-lg font-black text-gray-900 mb-1">Room {room.bedNumber}</h4>
                <div className="flex items-center gap-2 mb-4">
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">{room.roomCategory} Unit</p>
                  {room.patientName && (
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-[10px] font-bold">
                       {room.patientName}
                    </span>
                  )}
                </div>

                <div className="space-y-4 border-t border-gray-50 pt-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-gray-400 uppercase">Assigned Nurse {room.shiftLabel ? `(${room.shiftLabel})` : ''}</span>
                    <button 
                      onClick={() => handleOpenAssignModal(room)}
                      className={`text-[11px] font-bold hover:underline ${
                        room.status === 'Occupied' && !room.assignedNurseId ? 'text-red-600 animate-pulse' : 'text-blue-600'
                      }`}
                    >
                      {room.status === 'Occupied' && !room.assignedNurseId ? 'ASSIGN REQUIRED' : (room.assignedNurseId ? 'Change' : 'Assign Now')}
                    </button>
                  </div>
                  <div className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${
                    room.status === 'Occupied' && !room.assignedNurseId 
                      ? 'bg-red-50 border-red-100 shadow-sm shadow-red-50' 
                      : 'bg-gray-50 border-gray-100'
                  }`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center border ${
                      room.status === 'Occupied' && !room.assignedNurseId ? 'bg-red-100 border-red-200' : 'bg-white border-gray-100'
                    }`}>
                      <User size={14} className={room.status === 'Occupied' && !room.assignedNurseId ? 'text-red-600' : 'text-gray-400'} />
                    </div>
                    <div>
                      <p className={`text-xs font-bold ${
                        room.status === 'Occupied' && !room.assignedNurseId ? 'text-red-700' : 'text-gray-700'
                      }`}>
                        {room.assignedNurseName || (room.status === 'Occupied' ? 'ADMITTED - NO NURSE!' : 'Unassigned')}
                      </p>
                    </div>
                  </div>
                </div>

                {room.roomCategory === 'Consultant' && (
                  <div className="mt-4 p-3 bg-purple-50 rounded-2xl border border-purple-100">
                    <div className="flex items-center gap-2 text-purple-600 mb-1">
                      <Stethoscope size={14} />
                      <span className="text-[10px] font-bold uppercase">Doctor In-Charge</span>
                    </div>
                    <p className="text-xs font-bold text-purple-700">{room.doctorName || 'Awaiting Selection'}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* MODAL: Add Ward */}
      {showAddWardModal && (
        <div className="fixed inset-0 z-50 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] w-full max-w-lg p-10 shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-2xl font-black text-gray-900 mb-8">Create New Ward</h2>
            <form onSubmit={handleCreateWard} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Ward Name</label>
                <input 
                  type="text" 
                  required
                  className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                  value={newWardForm.name}
                  onChange={e => setNewWardForm({...newWardForm, name: e.target.value})}
                  placeholder="e.g. General Ward A"
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Category</label>
                  <select 
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                    value={newWardForm.category}
                    onChange={e => setNewWardForm({...newWardForm, category: e.target.value})}
                  >
                    <option value="General Ward">General Ward</option>
                    <option value="ICU">ICU</option>
                    <option value="Emergency">Emergency</option>
                    <option value="Maternity">Maternity</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Floor</label>
                  <input 
                    type="text" 
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                    value={newWardForm.floor}
                    onChange={e => setNewWardForm({...newWardForm, floor: e.target.value})}
                    placeholder="Floor 4"
                  />
                </div>
              </div>
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowAddWardModal(false)} className="flex-1 py-4 font-bold text-gray-400">Cancel</button>
                <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100">Create Ward</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Add Room */}
      {showAddBedModal && (
        <div className="fixed inset-0 z-50 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] w-full max-w-lg p-10 shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-2xl font-black text-gray-900 mb-8">Configure New Room</h2>
            <form onSubmit={handleCreateBed} className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Room Number</label>
                  <input 
                    type="number" 
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                    value={newBedForm.bedNumber}
                    onChange={e => setNewBedForm({...newBedForm, bedNumber: e.target.value})}
                    placeholder="101"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Room Type</label>
                  <select 
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                    value={newBedForm.roomType}
                    onChange={e => setNewBedForm({...newBedForm, roomType: e.target.value})}
                  >
                    <option value="General">General</option>
                    <option value="Semi-Private">Semi-Private</option>
                    <option value="Private">Private</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Room Category</label>
                <div className="p-4 bg-blue-50 border-2 border-blue-100 rounded-2xl flex items-center gap-3">
                  <BedIcon className="text-blue-600" size={20} />
                  <div>
                    <p className="text-sm font-bold text-blue-700">Inpatient Room</p>
                    <p className="text-[10px] text-blue-500 font-bold uppercase">Dedicated for Hospitalized Patients</p>
                  </div>
                </div>
              </div>
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowAddBedModal(false)} className="flex-1 py-4 font-bold text-gray-400">Cancel</button>
                <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100">Create Room</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Assign Staff */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] w-full max-w-lg p-10 shadow-2xl">
            <div className="flex items-center gap-3 mb-2">
              <Clock className="text-blue-500" />
              <span className="text-xs font-bold text-blue-500 uppercase">Real-time Deployment</span>
            </div>
            <h2 className="text-2xl font-black text-gray-900 mb-2">Staff Assignment</h2>
            <p className="text-sm text-gray-500 mb-8">Room {showAssignModal.bedNumber} • {showAssignModal.roomCategory}</p>

            <form onSubmit={handleAssignNurse} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Start Date</label>
                  <input 
                    type="date"
                    className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 font-bold text-sm"
                    value={assignForm.startDate}
                    onChange={e => setAssignForm({...assignForm, startDate: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">End Date (Optional)</label>
                  <input 
                    type="date"
                    className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 font-bold text-sm"
                    value={assignForm.endDate}
                    onChange={e => setAssignForm({...assignForm, endDate: e.target.value})}
                    placeholder="Till Discharge"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Duty Shift</label>
                <div className="grid grid-cols-2 gap-4">
                  {["Morning Shift", "Night Shift"].map(shift => (
                    <button
                      key={shift}
                      type="button"
                      onClick={() => setAssignForm({...assignForm, shiftLabel: shift})}
                      className={`py-3 rounded-xl border-2 font-bold text-sm transition ${
                        assignForm.shiftLabel === shift ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-gray-50 text-gray-400'
                      }`}
                    >
                      {shift}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-3">Select Nurse</label>
                <div className="space-y-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                  {nurses.map(nurse => (
                    <div 
                      key={nurse.nurseId}
                      onClick={() => setAssignForm({...assignForm, nurseId: nurse.nurseId})}
                      className={`flex items-center justify-between p-4 rounded-2xl border-2 cursor-pointer transition ${
                        assignForm.nurseId === nurse.nurseId ? 'border-blue-500 bg-blue-50' : 'border-gray-50 hover:border-gray-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full border flex items-center justify-center font-bold ${
                          nurse.scheduled ? 'bg-green-50 border-green-200 text-green-600' : 'bg-white border-gray-100 text-blue-600'
                        }`}>
                          {nurse.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-800">{nurse.name}</p>
                          <div className="flex items-center gap-2">
                            <p className="text-[10px] text-gray-400 font-bold uppercase">{nurse.nurseId}</p>
                            {nurse.scheduled && <span className="text-[9px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-bold">ON DUTY</span>}
                          </div>
                        </div>
                      </div>
                      {assignForm.nurseId === nurse.nurseId && <CheckCircle size={20} className="text-blue-500" />}
                    </div>
                  ))}
                  {nurses.length === 0 && <div className="p-4 bg-orange-50 text-orange-600 rounded-2xl text-xs font-bold border border-orange-100 flex items-center gap-2"><AlertCircle size={16} /> No nurses registered in the system. Add nurses via Management → Nurse.</div>}
                </div>
              </div>

              {showAssignModal.roomCategory === 'Consultant' && (
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Assign Consultant Doctor</label>
                  <select 
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold text-sm"
                    value={assignForm.doctorId}
                    onChange={e => setAssignForm({...assignForm, doctorId: e.target.value})}
                  >
                    <option value="">Select a Doctor</option>
                    <option value="DOC-001">Dr. Senthil Kumar (Cardiology)</option>
                    <option value="DOC-002">Dr. Priya (General)</option>
                  </select>
                </div>
              )}

              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowAssignModal(null)} className="flex-1 py-4 font-bold text-gray-400">Close</button>
                <button 
                  type="submit" 
                  disabled={!assignForm.nurseId}
                  className={`flex-1 py-4 rounded-2xl font-bold shadow-lg transition-all ${
                    !assignForm.nurseId 
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                      : 'bg-blue-600 text-white shadow-blue-100 hover:bg-blue-700'
                  }`}
                >
                  Deploy Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminWard;
