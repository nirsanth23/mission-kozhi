import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { 
  Plus, 
  Bed as BedIcon, 
  X,
  Calendar,
  Clock,
  Activity,
  Layers,
  Scissors
} from "lucide-react";

import WardSidebar from "../components/ward/WardSidebar";
import RoomCard from "../components/ward/RoomCard";

// Services
import { getAllBeds, getAllWards, createWard, createBed, deleteWard, getNextRoomNumber } from "../../../services/adminService";
import Swal from 'sweetalert2';

const AdminWard = () => {
  const [wards, setWards] = useState([]);
  const [beds, setBeds] = useState([]);
  const [consultationRooms, setConsultationRooms] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedArea, setSelectedArea] = useState(null);
  const [loading, setLoading] = useState(true);

  // Tabs state
  const [activeTab, setActiveTab] = useState("INPATIENT_WARD"); // INPATIENT_WARD, ICU_UNIT, SERVICE_ROOMS
  const [activeServiceRoomTab, setActiveServiceRoomTab] = useState("OPERATION_THEATRE_ROOM");

  // Modals
  const [showAddWardModal, setShowAddWardModal] = useState(false);
  const [showAddBedModal, setShowAddBedModal] = useState(false);

  // Forms
  const [newWardForm, setNewWardForm] = useState({
    name: "",
    departmentId: "",
    category: "General",
    floor: "",
    capacity: 5,
    description: "",
    clinicalAreaType: ""
  });
  const [newBedForm, setNewBedForm] = useState({ bedNumber: "", roomCategory: "Inpatient", floor: "1" });
  
  const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
  const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
  const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [wardsRes, deptsRes, inpatientsRes, consultRes] = await Promise.all([
          getAllWards(), 
          axios.get(`${API_BASE_URL}/api/admin/settings/departments`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/admin/consultation-rooms`, { headers }).catch(() => ({ data: [] }))
        ]);

      const allWardsData = wardsRes.data || [];
      // Normalize existing wards that have no clinicalAreaType to INPATIENT_WARD
      const normalizedWards = allWardsData.map(w => ({
        ...w,
        clinicalAreaType: w.clinicalAreaType || "INPATIENT_WARD"
      }));

      setWards(normalizedWards);
      setDepartments((deptsRes.data || []).filter(d => d.status === "Active"));
      
      let allRooms = [];
      try {
        const bedsRes = await getAllBeds();
        allRooms = bedsRes.data || [];
      } catch (err) {
         console.warn("Could not fetch beds");
      }

      const mergedBeds = allRooms.map(bed => {
        const ward = normalizedWards.find(w => w.name === bed.wardUnit || w.id === bed.wardId);
        const patient = inpatientsRes.data?.find(p => p.bed === String(bed.bedNumber) && p.room === bed.wardUnit);
        
        return {
          ...bed,
          wardCategory: ward?.category,
          patientName: patient?.patientName,
          patientId: patient?.patientId
        };
      });
      setBeds(mergedBeds);
      const defaultOpdDeptId = (deptsRes.data || []).find(d => d.type === "Outpatient & Ambulatory Care")?.id;
      setConsultationRooms((consultRes.data || []).map(r => ({ id: `consult_${r.id}`, bedNumber: r.roomNumber, status: r.status || "Available", roomCategory: "CONSULTATION_ROOM", departmentId: r.departmentId || defaultOpdDeptId, wardUnit: "Consultation" })));
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Derive current view context
  const currentClinicalAreaType = activeTab === "SERVICE_ROOMS" ? activeServiceRoomTab : activeTab;
  const isRoomBased = activeTab === "SERVICE_ROOMS";

  const filteredWards = useMemo(() => {
    return wards.filter(w => w.clinicalAreaType === currentClinicalAreaType);
  }, [wards, currentClinicalAreaType]);

  const getRequiredDepartmentType = () => {
    switch (currentClinicalAreaType) {
      case "INPATIENT_WARD": return "Clinical Department";
      case "ICU_UNIT": return "Emergency & Critical Care";
      case "OPERATION_THEATRE_ROOM": return "Surgical & Theatre Services";
      case "DRESSING_ROOM": return "Dressing & Wound Care Services";
      case "OPD_ROOM": return "Outpatient & Ambulatory Care";
      case "CONSULTATION_ROOM": return "Outpatient & Ambulatory Care";
      default: return "Clinical Department";
    }
  };

  const filteredDepartments = useMemo(() => {
    const requiredType = getRequiredDepartmentType();
    return departments.filter(d => d.type === requiredType);
  }, [departments, currentClinicalAreaType]);

  const displayAreas = useMemo(() => {
    if (isRoomBased) {
      return filteredDepartments.map(d => ({
        id: `dept_${d.id}`,
        realId: d.id,
        name: d.name,
        category: d.type,
        floor: d.floor,
        isDepartment: true
      }));
    } else {
      return filteredWards.map(w => ({
        id: w.id,
        realId: w.id,
        name: w.name,
        category: w.category,
        floor: w.floor,
        isDepartment: false
      }));
    }
  }, [isRoomBased, filteredDepartments, filteredWards]);

  // Set selected area on tab change
  useEffect(() => {
    if (displayAreas.length > 0 && (!selectedArea || selectedArea.category !== getRequiredDepartmentType() && !isRoomBased || isRoomBased && selectedArea.category !== getRequiredDepartmentType())) {
      setSelectedArea(displayAreas[0]);
    } else if (displayAreas.length === 0) {
      setSelectedArea(null);
    }
  }, [currentClinicalAreaType, displayAreas]);



  const getEntityNames = () => {
    switch (currentClinicalAreaType) {
      case "INPATIENT_WARD": return { entity: "Ward", add: "Create Ward", room: "Room" };
      case "ICU_UNIT": return { entity: "ICU Unit", add: "Create ICU Unit", room: "ICU Bed" };
      case "OPERATION_THEATRE_ROOM": return { entity: "OT Department", add: "Add Room", room: "OT Room" };
      case "DRESSING_ROOM": return { entity: "Dressing Dept", add: "Add Room", room: "Dressing Room" };
      case "OPD_ROOM": return { entity: "OPD Dept", add: "Add Room", room: "OPD Room" };
      case "CONSULTATION_ROOM": return { entity: "Consultation Dept", add: "Add Consultation Room", room: "Consultation Room" };
      default: return { entity: "Area", add: "Create Area", room: "Room" };
    }
  };

  const { entity: entityName, add: addActionName, room: roomEntityName } = getEntityNames();

  const handleCreateWard = async (e) => {
    e.preventDefault();
    if (!newWardForm.departmentId) {
       Swal.fire("Please select a department");
       return;
    }
    try {
      const payload = {
        ...newWardForm,
        clinicalAreaType: currentClinicalAreaType
      };
      await axios.post(`${API_BASE_URL}/api/admin/wards`, payload, { headers });
      await fetchInitialData();
      setShowAddWardModal(false);
      setNewWardForm({
        name: "", 
        departmentId: "",
        category: "General",
        floor: "",
        capacity: 5,
        description: "",
        clinicalAreaType: ""
      });
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || "Unknown error";
      Swal.fire(`Failed to create ${entityName}: ${errorMsg}`);
    }
  };

  const handleCreateBed = async (e) => {
    e.preventDefault();
    const roomNum = parseInt(newBedForm.bedNumber);
    if (!roomNum || roomNum <= 0) {
      Swal.fire(`Please enter a valid ${roomEntityName} number`);
      return;
    }
    try {
      const payload = {
        ...newBedForm,
        bedNumber: roomNum,
        wardId: selectedArea.isDepartment ? null : selectedArea.realId,
        wardUnit: selectedArea.name,
        status: "Available",
        roomCategory: isRoomBased ? activeServiceRoomTab : "Inpatient",
      };
      
      if (activeServiceRoomTab === "CONSULTATION_ROOM") {
        await axios.post(`${API_BASE_URL}/api/admin/consultation-rooms`, { roomNumber: roomNum, departmentId: selectedArea.realId }, { headers });
      } else if (selectedArea.isDepartment) {
        // Direct room in department
        const { createDepartmentRoom } = await import('../../../services/adminService');
        await createDepartmentRoom(selectedArea.realId, payload);
      } else {
        // Room in ward
        await axios.post(`${API_BASE_URL}/api/admin/wards/${selectedArea.realId}/rooms`, payload, { headers });
      }
      
      await fetchInitialData();
      setShowAddBedModal(false);
      setNewBedForm({ bedNumber: "", roomCategory: "Inpatient", floor: "1" });
    } catch (error) {
      Swal.fire(`Failed to create ${roomEntityName}`);
    }
  };

    const handleDeleteWard = async (id, name, isDepartment) => {
      if (window.confirm(`Are you sure you want to delete "${name}"?`)) {
        try {
          if (isDepartment) {
            await axios.delete(`${API_BASE_URL}/api/admin/settings/departments/${id}`, { headers });
          } else {
            await deleteWard(id);
          }
          if (selectedArea?.realId === id) setSelectedArea(null);
          fetchInitialData();
        } catch (error) {
          Swal.fire(`Failed to delete ${isDepartment ? 'Department' : entityName}.`);
        }
      }
    };

    const handleDeleteRoom = async (roomId, roomCategory) => {
      if (window.confirm("Are you sure you want to delete this room?")) {
        try {
          if (roomCategory === "CONSULTATION_ROOM") {
            // It has `consult_` prefix in UI
            const actualId = String(roomId).replace("consult_", "");
            await axios.delete(`${API_BASE_URL}/api/admin/consultation-rooms/${actualId}`, { headers });
          } else {
            await axios.delete(`${API_BASE_URL}/api/admin/beds/${roomId}`, { headers });
          }
          fetchInitialData();
        } catch (error) {
          Swal.fire("Failed to delete room. It might be occupied.");
        }
      }
    };

  const handleOpenAddRoomModal = async () => {
    if (!selectedArea) return Swal.fire(`Select a ${entityName} first`);
    try {
      const defaultFloor = selectedArea.floor || "1";
      const res = await axios.get(`${API_BASE_URL}/api/admin/settings/next-room-number?floor=${defaultFloor}`, { headers });
      setNewBedForm({ ...newBedForm, bedNumber: res.data, floor: defaultFloor });
      setShowAddBedModal(true);
    } catch (error) {
      setShowAddBedModal(true);
    }
  };
  
  const handleBedFloorChange = async (floorVal) => {
    setNewBedForm({ ...newBedForm, floor: floorVal });
    if (floorVal) {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/admin/settings/next-room-number?floor=${floorVal}`, { headers });
        setNewBedForm(prev => ({ ...prev, bedNumber: res.data }));
      } catch (e) {}
    }
  };

  const filteredBeds = selectedArea ? (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => (b.wardUnit === selectedArea.name || b.wardId === selectedArea.realId || b.departmentId === selectedArea.realId) && (isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true)) : [];

  // Derived metrics for summary cards based on the active tab context
  const totalWards = displayAreas.length;
  const currentAreaBeds = (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => displayAreas.some(w => w.name === b.wardUnit || w.realId === b.wardId || w.realId === b.departmentId) && (isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true));
  const totalRooms = currentAreaBeds.length;
  const occupiedRooms = currentAreaBeds.filter(b => b.status === 'Occupied').length;
  const availableRooms = currentAreaBeds.filter(b => b.status === 'Available').length;

  if (loading) return <div className="p-8 text-center font-medium text-gray-500">Loading Clinical Areas...</div>;

  return (
    <div className="max-w-[1600px] mx-auto min-h-screen pb-12 font-sans bg-gray-50/30 p-2 flex flex-col gap-6">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-3xl font-bold text-[#0A1B44] tracking-tight">Clinical Area Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage inpatient wards, ICU units, and clinical service rooms</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={handleOpenAddRoomModal}
            className="px-6 py-3 bg-[#0A1B44] text-white rounded-lg font-bold text-sm hover:bg-[#061E8A] transition shadow-md flex items-center gap-2"
          >
            <Plus size={16} /> Add {roomEntityName}
          </button>
        </div>
      </div>

      {/* TABS */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-2 flex gap-2">
        <button
          onClick={() => setActiveTab("INPATIENT_WARD")}
          className={`flex-1 py-3 text-sm font-bold rounded-lg transition-all ${
            activeTab === "INPATIENT_WARD" ? "bg-blue-50 text-blue-700" : "text-gray-500 hover:bg-gray-50"
          }`}
        >
          Inpatient Wards
        </button>
        <button
          onClick={() => setActiveTab("ICU_UNIT")}
          className={`flex-1 py-3 text-sm font-bold rounded-lg transition-all ${
            activeTab === "ICU_UNIT" ? "bg-red-50 text-red-700" : "text-gray-500 hover:bg-gray-50"
          }`}
        >
          ICU Units
        </button>
        <button
          onClick={() => setActiveTab("SERVICE_ROOMS")}
          className={`flex-1 py-3 text-sm font-bold rounded-lg transition-all ${
            activeTab === "SERVICE_ROOMS" ? "bg-purple-50 text-purple-700" : "text-gray-500 hover:bg-gray-50"
          }`}
        >
          Service Rooms
        </button>
      </div>

      {/* SUB-TABS FOR SERVICE ROOMS */}
      {activeTab === "SERVICE_ROOMS" && (
        <div className="flex gap-4 border-b border-gray-200 pb-2">
          <button
            onClick={() => setActiveServiceRoomTab("OPERATION_THEATRE_ROOM")}
            className={`px-4 py-2 text-sm font-bold rounded-full transition-all ${
              activeServiceRoomTab === "OPERATION_THEATRE_ROOM" ? "bg-purple-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            Operation Theatre Rooms
          </button>
          <button
            onClick={() => setActiveServiceRoomTab("DRESSING_ROOM")}
            className={`px-4 py-2 text-sm font-bold rounded-full transition-all ${
              activeServiceRoomTab === "DRESSING_ROOM" ? "bg-purple-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            Dressing Rooms
          </button>
          <button
            onClick={() => setActiveServiceRoomTab("OPD_ROOM")}
            className={`px-4 py-2 text-sm font-bold rounded-full transition-all ${
              activeServiceRoomTab === "OPD_ROOM" ? "bg-purple-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            OPD Rooms
          </button>
          <button
            onClick={() => setActiveServiceRoomTab("CONSULTATION_ROOM")}
            className={`px-4 py-2 text-sm font-bold rounded-full transition-all ${
              activeServiceRoomTab === "CONSULTATION_ROOM" ? "bg-purple-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            Consultation Rooms
          </button>
        </div>
      )}

      {/* KPI SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-blue-500 hover:shadow-md transition-shadow group">
          <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Total {entityName}s</div>
          <div className="text-3xl font-black text-gray-900 flex justify-between items-center">
            {totalWards}
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-indigo-500 hover:shadow-md transition-shadow group">
          <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Total {roomEntityName}s</div>
          <div className="text-3xl font-black text-gray-900 flex justify-between items-center">
            {totalRooms}
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-orange-500 hover:shadow-md transition-shadow group">
          <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Occupied {roomEntityName}s</div>
          <div className="text-3xl font-black text-gray-900 flex justify-between items-center">
            {occupiedRooms}
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-green-500 hover:shadow-md transition-shadow group">
          <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Available {roomEntityName}s</div>
          <div className="text-3xl font-black text-gray-900 flex justify-between items-center">
            {availableRooms}
          </div>
        </div>
      </div>

      <div className="flex gap-6 h-[600px] flex-1">
        <WardSidebar 
          wards={displayAreas} 
          beds={beds} 
          selectedWard={selectedArea} 
          setSelectedWard={setSelectedArea} 
          setShowAddWardModal={setShowAddWardModal} 
          handleDeleteWard={handleDeleteWard}
          titleOverride={isRoomBased ? "Departments" : `${entityName}s`}
          addBtnOverride={isRoomBased ? addActionName : addActionName}
          onAddClick={isRoomBased ? handleOpenAddRoomModal : null}
        />

        <div className="flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
            <div>
              <h2 className="text-xl font-bold text-[#0A1B44]">
                {selectedArea?.name || `Select a ${entityName}`}
              </h2>
              <p className="text-xs text-gray-500 font-medium mt-1">{roomEntityName} Management</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-gray-50/30">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredBeds.map(room => (
                  <RoomCard 
                    key={room.id} 
                    room={room} 
                    onDelete={handleDeleteRoom}
                  />
                ))}
            </div>
            {filteredBeds.length === 0 && (
              <div className="w-full text-center p-12 text-gray-400 font-medium">
                No {roomEntityName.toLowerCase()}s configured for this {entityName.toLowerCase()} yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODALS */}
      {showAddWardModal && (
        <div className="fixed inset-0 z-[100] bg-black/40  flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-10 shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-2xl font-black text-gray-900 mb-8">{addActionName}</h2>
            <form onSubmit={handleCreateWard} className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Department</label>
                  <select 
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                    value={newWardForm.departmentId}
                    onChange={e => setNewWardForm({...newWardForm, departmentId: e.target.value})}
                    required
                  >
                    <option value="">-- Select --</option>
                    {filteredDepartments.map(dept => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name} - {dept.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">{entityName} Name (Optional)</label>
                  <input 
                    type="text"
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                    value={newWardForm.name}
                    onChange={e => setNewWardForm({...newWardForm, name: e.target.value})}
                    placeholder="Auto-generated if empty"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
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
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Number of {roomEntityName}s</label>
                  <input 
                    type="number" required min="1" max="50"
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                    value={newWardForm.capacity}
                    onChange={e => setNewWardForm({...newWardForm, capacity: parseInt(e.target.value) || 0})}
                  />
                </div>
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
        <div className="fixed inset-0 z-[100] bg-black/40  flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-10 shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-2xl font-black text-gray-900 mb-8">Create {roomEntityName}</h2>
            <form onSubmit={handleCreateBed} className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Floor</label>
                  <input 
                    type="number" min="1"
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                    value={newBedForm.floor}
                    onChange={e => handleBedFloorChange(e.target.value)}
                    placeholder="1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">{roomEntityName} Number</label>
                  <input 
                    type="number"
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                    value={newBedForm.bedNumber}
                    onChange={e => setNewBedForm({...newBedForm, bedNumber: e.target.value})}
                    placeholder="101"
                  />
                </div>
              </div>
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowAddBedModal(false)} className="flex-1 py-4 font-bold text-gray-400">Cancel</button>
                <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100">Create {roomEntityName}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminWard;
