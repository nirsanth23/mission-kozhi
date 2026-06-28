import React, { useState, useEffect } from "react";
import axios from "axios";
import { 
  Plus, 
  Bed as BedIcon, 
  X,
  Calendar,
  Clock
} from "lucide-react";

// Components
import WardSidebar from "../components/ward/WardSidebar";
import RoomCard from "../components/ward/RoomCard";
import AssignmentModal from "../components/ward/AssignmentModal";

// Services
import { getAllBeds, getAllWards, createWard, createBed, deleteWard, getNextRoomNumber } from "../../../services/adminService";

const roomCategories = [
  { id: "Inpatient", name: "Inpatient Room", icon: <BedIcon size={16} /> },
];

const AdminWard = () => {
  const [wards, setWards] = useState([]);
  const [beds, setBeds] = useState([]);
  const [nurses, setNurses] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedWard, setSelectedWard] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddWardModal, setShowAddWardModal] = useState(false);
  const [showAddBedModal, setShowAddBedModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(null);

  // Forms
  const [newWardForm, setNewWardForm] = useState({
    name: "",
    category: "General Ward",
    floor: "",
    capacity: 5,
    description: ""
  });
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

  const [allDoctors, setAllDoctors] = useState([]);
  const getNurseName = (id) => nurses.find(n => n.nurseId === id)?.name || id;
  const getDoctorName = (id) => allDoctors.find(d => d.doctorId === id)?.name || id;

  useEffect(() => {
    fetchInitialData();
  }, []);

  // WHY: This effect re-fetches available staff whenever the Date or Shift changes in the Assignment Modal.
  // This ensures we only assign nurses/doctors who are actually on duty that day.
  useEffect(() => {
    if (showAssignModal && assignForm.startDate) {
      fetchAvailableNurses(assignForm.startDate, assignForm.shiftLabel, showAssignModal.wardCategory);
      fetchAvailableDoctors(assignForm.startDate, assignForm.shiftLabel, showAssignModal.wardCategory);
    }
  }, [assignForm.startDate, assignForm.shiftLabel, showAssignModal]);

  // WHY: Fetches nurses scheduled for a specific date, shift, and ward category (e.g. ICU or General).
  const fetchAvailableNurses = async (date, shift, wardCategory) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/admin/duty-schedule/nurses`, {
        params: { date, shift, mainCategory: "Inpatient (IPD)", unitName: wardCategory },
        headers
      });
      setNurses(response.data);
    } catch (error) {
      console.error("Error fetching nurses:", error);
    }
  };

  const fetchAvailableDoctors = async (date, shift, wardCategory) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/admin/duty-schedule/doctors`, {
        params: { 
          date, 
          shift, 
          mainCategory: "Inpatient (IPD)",
          unitName: wardCategory 
        },
        headers
      });
      setDoctors(response.data);
    } catch (error) {
      console.error("Error fetching doctors:", error);
    }
  };

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const [wardsRes, bedsRes, assignmentsRes, doctorAssignmentsRes, nursesRes, inpatientsRes, allDocsRes] = await Promise.all([
        getAllWards(), 
        getAllBeds(),
        axios.get(`${API_BASE_URL}/api/admin/nurse-room-assignments?date=${today}`, { headers }),
        axios.get(`${API_BASE_URL}/api/admin/doctor-room-assignments?date=${today}`, { headers }),
        axios.get(`${API_BASE_URL}/api/admin/duty-schedule/nurses?date=${today}&mainCategory=Inpatient (IPD)`, { headers }),
        axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers }),
        axios.get(`${API_BASE_URL}/api/doctors`, { headers })
      ]);

      setWards(wardsRes.data);
      setNurses(nursesRes.data);
      setAllDoctors(allDocsRes.data);

      const mergedBeds = bedsRes.data.map(bed => {
        const roomAssignments = assignmentsRes.data.filter(a => 
          a.roomNumber === String(bed.bedNumber) && 
          a.wardUnit === bed.wardUnit && 
          a.status === "Active"
        );
        
        const roomDocAssignments = doctorAssignmentsRes.data.filter(a => 
          a.roomNumber === String(bed.bedNumber) && 
          a.wardUnit === bed.wardUnit && 
          a.status === "Active"
        );
        
        const ward = wardsRes.data.find(w => w.name === bed.wardUnit);
        const patient = inpatientsRes.data.find(p => p.bed === String(bed.bedNumber) && p.room === bed.wardUnit);
        
        return {
          ...bed,
          wardCategory: ward?.category,
          activeAssignments: roomAssignments,
          activeDoctorAssignments: roomDocAssignments,
          patientName: patient?.patientName,
          patientId: patient?.patientId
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
      alert("Please enter a valid room number");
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

  const handleAssignStaff = async (e) => {
    e.preventDefault();
    if (!assignForm.nurseId && !assignForm.doctorId) {
      alert("Please select at least one staff member!");
      return;
    }
    try {
      if (assignForm.nurseId) {
        const existingNurse = showAssignModal.activeAssignments?.find(a => a.shiftLabel === assignForm.shiftLabel);
        if (existingNurse && existingNurse.id) {
          await axios.delete(`${API_BASE_URL}/api/admin/nurse-room-assignments/${existingNurse.id}`, { headers });
        }
        
        const nursePayload = {
          nurseId: assignForm.nurseId,
          roomId: showAssignModal.id,
          roomNumber: String(showAssignModal.bedNumber),
          wardUnit: showAssignModal.wardUnit,
          startDate: assignForm.startDate,
          assignmentDate: assignForm.startDate,
          shiftLabel: assignForm.shiftLabel,
          assignmentCategory: showAssignModal.roomCategory,
          workType: "General Care",
          status: "Active"
        };
        await axios.post(`${API_BASE_URL}/api/admin/nurse-room-assignments`, nursePayload, { headers });
      }

      if (assignForm.doctorId) {
        const existingDoc = showAssignModal.activeDoctorAssignments?.find(a => a.shiftLabel === assignForm.shiftLabel);
        if (existingDoc && existingDoc.id) {
          await axios.delete(`${API_BASE_URL}/api/admin/doctor-room-assignments/${existingDoc.id}`, { headers });
        }
        
        const docPayload = {
          doctorId: assignForm.doctorId,
          roomId: showAssignModal.id,
          roomNumber: String(showAssignModal.bedNumber),
          wardUnit: showAssignModal.wardUnit,
          assignmentDate: assignForm.startDate,
          shiftLabel: assignForm.shiftLabel,
          workType: "In-charge",
          status: "Active"
        };
        await axios.post(`${API_BASE_URL}/api/admin/doctor-room-assignments`, docPayload, { headers });
      }

      alert("Assignments updated successfully!");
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
      alert("Failed to update assignments.");
    }
  };

  const handleOpenAssignModal = (room, shift) => {
    if (room.status !== 'Occupied') {
      alert("Cannot assign staff to an empty room.");
      return;
    }
    setAssignForm({ 
      ...assignForm,
      nurseId: "",
      doctorId: "",
      shiftLabel: shift || "Morning Shift",
      startDate: new Date().toISOString().split('T')[0]
    });
    setShowAssignModal(room);
  };

  const handleDeleteWard = async (id, name) => {
    if (window.confirm(`Delete "${name}"?`)) {
      try {
        await deleteWard(id);
        if (selectedWard?.id === id) setSelectedWard(null);
        fetchInitialData();
      } catch (error) {
        alert("Failed to delete ward.");
      }
    }
  };

  const handleOpenAddRoomModal = async () => {
    if (!selectedWard) return alert("Select a ward first");
    try {
      const res = await getNextRoomNumber(selectedWard.name);
      setNewBedForm({ ...newBedForm, bedNumber: res.data });
      setShowAddBedModal(true);
    } catch (error) {
      setShowAddBedModal(true);
    }
  };

  const filteredBeds = selectedWard ? beds.filter(b => b.wardUnit === selectedWard.name) : [];

  // Derived metrics for summary cards
  const totalWards = wards.length;
  const totalRooms = beds.length;
  const occupiedRooms = beds.filter(b => b.status === 'Occupied').length;
  const availableRooms = beds.filter(b => b.status === 'Available').length;

  if (loading) return <div className="p-8 text-center font-medium text-gray-500">Loading Ward Infrastructure...</div>;

  return (
    <div className="max-w-[1600px] mx-auto min-h-screen pb-12 font-sans bg-gray-50/30 p-2 flex flex-col gap-6">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-3xl font-bold text-[#0A1B44] tracking-tight">Ward Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage wards, rooms, occupancy, and clinical staff assignments</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={handleOpenAddRoomModal}
            className="px-6 py-3 bg-[#0A1B44] text-white rounded-lg font-bold text-sm hover:bg-[#061E8A] transition shadow-md flex items-center gap-2"
          >
            <Plus size={16} /> Add Room
          </button>
        </div>
      </div>

      {/* KPI SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-blue-500 hover:shadow-md transition-shadow group">
          <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Total Wards</div>
          <div className="text-3xl font-black text-gray-900 flex justify-between items-center">
            {totalWards}
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-indigo-500 hover:shadow-md transition-shadow group">
          <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Total Rooms</div>
          <div className="text-3xl font-black text-gray-900 flex justify-between items-center">
            {totalRooms}
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-orange-500 hover:shadow-md transition-shadow group">
          <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Occupied Rooms</div>
          <div className="text-3xl font-black text-gray-900 flex justify-between items-center">
            {occupiedRooms}
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-green-500 hover:shadow-md transition-shadow group">
          <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Available Rooms</div>
          <div className="text-3xl font-black text-gray-900 flex justify-between items-center">
            {availableRooms}
          </div>
        </div>
      </div>

      <div className="flex gap-6 h-[600px] flex-1">
        <WardSidebar 
          wards={wards} 
          beds={beds} 
          selectedWard={selectedWard} 
          setSelectedWard={setSelectedWard} 
          setShowAddWardModal={setShowAddWardModal} 
          handleDeleteWard={handleDeleteWard} 
        />

        <div className="flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
            <div>
              <h2 className="text-xl font-bold text-[#0A1B44]">
                {selectedWard?.name || "Select a Ward"}
              </h2>
              <p className="text-xs text-gray-500 font-medium mt-1">Room Management & Clinical Staff Assignment</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-gray-50/30">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredBeds.map(room => (
                <RoomCard 
                  key={room.id} 
                  room={room} 
                  getNurseName={getNurseName} 
                  getDoctorName={getDoctorName} 
                  handleOpenAssignModal={handleOpenAssignModal} 
                />
              ))}
            </div>
            {filteredBeds.length === 0 && (
              <div className="w-full text-center p-12 text-gray-400 font-medium">
                No rooms configured for this ward yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODALS */}
      {showAddWardModal && (
        <div className="fixed inset-0 z-50 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-10 shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-2xl font-black text-gray-900 mb-8">Create New Ward</h2>
            <form onSubmit={handleCreateWard} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Ward Name</label>
                <input 
                  type="text" required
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
                    <option value="Intensive Care Unit (ICU)">Intensive Care Unit (ICU)</option>
                    <option value="Pediatric Ward">Pediatric Ward</option>
                    <option value="Maternity Ward">Maternity Ward</option>
                    <option value="Surgical Ward">Surgical Ward</option>
                    <option value="Emergency Observation">Emergency Observation</option>
                    <option value="Cardiac Care Unit (CCU)">Cardiac Care Unit (CCU)</option>
                    <option value="Neonatal ICU">Neonatal ICU</option>
                    <option value="Operation Theater">Operation Theater</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Floor Number</label>
                  <input 
                    type="number" required min="1"
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                    value={newWardForm.floor}
                    onChange={e => setNewWardForm({...newWardForm, floor: e.target.value})}
                    placeholder="1"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Number of Rooms</label>
                <input 
                  type="number" required min="1" max="50"
                  className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                  value={newWardForm.capacity}
                  onChange={e => setNewWardForm({...newWardForm, capacity: parseInt(e.target.value) || 0})}
                />
              </div>
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowAddWardModal(false)} className="flex-1 py-4 font-bold text-gray-400">Cancel</button>
                <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddBedModal && (
        <div className="fixed inset-0 z-50 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-10 shadow-2xl animate-in zoom-in-95 duration-200">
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
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowAddBedModal(false)} className="flex-1 py-4 font-bold text-gray-400">Cancel</button>
                <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100">Create Room</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AssignmentModal 
        showAssignModal={showAssignModal}
        setShowAssignModal={setShowAssignModal}
        assignForm={assignForm}
        setAssignForm={setAssignForm}
        nurses={nurses}
        doctors={doctors}
        loading={loading}
        handleAssignStaff={handleAssignStaff}
      />
    </div>
  );
};

export default AdminWard;
