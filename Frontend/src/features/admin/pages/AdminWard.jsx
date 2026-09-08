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
  Scissors,
  RotateCcw
} from "lucide-react";

import WardSidebar from "../components/ward/WardSidebar";
import RoomCard from "../components/ward/RoomCard";
import AdminConfirmModal from "../components/AdminConfirmModal";
import customSwal from "../../../utils/customSwal.js";

// Services
import { getAllBeds, getAllWards, createWard, createBed, deleteWard, reactivateWard, reactivateBed, getNextRoomNumber } from "../../../services/adminService";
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
  const [deleteRoomTarget, setDeleteRoomTarget] = useState(null);
  const [deleteWardTarget, setDeleteWardTarget] = useState(null);
  const [reactivateWardTarget, setReactivateWardTarget] = useState(null);
  const [reactivateRoomTarget, setReactivateRoomTarget] = useState(null);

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
    const interval = setInterval(() => {
      fetchInitialData(true);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchInitialData = async (silent = false) => {
    if (!silent) setLoading(true);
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
      setDepartments(deptsRes.data || []);
      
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
          wardCategory: ward?.category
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
        status: d.status,
        isDepartment: true,
        clinicalAreaType: currentClinicalAreaType
      }));
    } else {
      return filteredWards.map(w => ({
        id: w.id,
        realId: w.id,
        name: w.name,
        category: w.category,
        floor: w.floor,
        status: w.status,
        isDepartment: false,
        clinicalAreaType: w.clinicalAreaType
      }));
    }
  }, [isRoomBased, filteredDepartments, filteredWards]);

  // Set selected area on tab change and update sync
  useEffect(() => {
    if (displayAreas.length === 0) {
      setSelectedArea(null);
      return;
    }
    
    const categoryMismatch = selectedArea && (
       (!isRoomBased && selectedArea.clinicalAreaType !== currentClinicalAreaType) || 
       (isRoomBased && selectedArea.category !== getRequiredDepartmentType())
    );

    if (!selectedArea || categoryMismatch) {
      setSelectedArea(displayAreas[0]);
    } else {
      const updatedArea = displayAreas.find(a => a.id === selectedArea.id);
      if (updatedArea) {
         if (JSON.stringify(updatedArea) !== JSON.stringify(selectedArea)) {
            setSelectedArea(updatedArea);
         }
      } else {
         setSelectedArea(displayAreas[0]);
      }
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
       customSwal.error("Please select a department");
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
      customSwal.success(`${entityName} created successfully`);
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || "Unknown error";
      customSwal.error(`Failed to create ${entityName}: ${errorMsg}`);
    }
  };

  const handleCreateBed = async (e) => {
    e.preventDefault();
    const roomNum = parseInt(newBedForm.bedNumber);
    if (!roomNum || roomNum <= 0) {
      customSwal.error(`Please enter a valid ${roomEntityName} number`);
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
        await axios.post(`${API_BASE_URL}/api/admin/consultation-rooms`, { roomNumber: roomNum, departmentId: selectedArea.realId, floor: newBedForm.floor }, { headers });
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
      customSwal.success(`${roomEntityName} created successfully`);
    } catch (error) {
      customSwal.error(`Failed to create ${roomEntityName}`);
    }
  };

  const handleDeleteWard = (id, name, isDepartment) => {
    setDeleteWardTarget({ id, name, isDepartment });
  };

  const executeDeleteWard = async () => {
    if (!deleteWardTarget) return;
    const { id, name, isDepartment } = deleteWardTarget;
    setDeleteWardTarget(null);

    try {
      if (isDepartment) {
        await axios.patch(`${API_BASE_URL}/api/admin/settings/departments/${id}/status`, { status: 'Inactive' }, { headers });
      } else {
        await deleteWard(id);
      }
      if (selectedArea?.realId === id) {
        // Do not setSelectedArea(null). Let the useEffect sync it on fetchInitialData.
      }
      customSwal.success(`${isDepartment ? 'Department' : entityName} deactivated successfully`);
      fetchInitialData();
    } catch (error) {
      customSwal.error(error.response?.data?.message || `Failed to deactivate ${isDepartment ? 'Department' : entityName}.`);
    }
  };

  const handleDeleteRoom = (roomOrId, roomCategory) => {
    if (roomOrId && typeof roomOrId === "object") {
      setDeleteRoomTarget(roomOrId);
    } else {
      const allRooms = [...beds, ...consultationRooms];
      const found = allRooms.find(r => r.id === roomOrId);
      setDeleteRoomTarget(found || { id: roomOrId, roomCategory });
    }
  };

  const executeDeleteRoom = async () => {
    if (!deleteRoomTarget) return;
    const roomId = deleteRoomTarget.id;
    const roomCategory = deleteRoomTarget.roomCategory;
    const roomLabel = deleteRoomTarget.bedNumber 
      ? (String(deleteRoomTarget.bedNumber).toLowerCase().startsWith("room") ? deleteRoomTarget.bedNumber : `Room ${deleteRoomTarget.bedNumber}`)
      : roomEntityName;
    setDeleteRoomTarget(null);

    try {
      if (roomCategory === "CONSULTATION_ROOM" || (typeof roomId === "string" && roomId.startsWith("consult_"))) {
        const actualId = String(roomId).replace("consult_", "");
        await axios.delete(`${API_BASE_URL}/api/admin/consultation-rooms/${actualId}`, { headers });
      } else {
        await axios.delete(`${API_BASE_URL}/api/admin/beds/${roomId}`, { headers });
      }
      customSwal.success(`${roomLabel} deactivated successfully`);
      fetchInitialData();
    } catch (error) {
      customSwal.error(error.response?.data?.message || "Failed to deactivate room. It might be occupied.");
    }
  };

  const handleReactivateWard = (id, name, isDepartment) => {
    setReactivateWardTarget({ id, name, isDepartment });
  };

  const executeReactivateWard = async () => {
    if (!reactivateWardTarget) return;
    try {
      if (reactivateWardTarget.isDepartment) {
        await axios.patch(`${API_BASE_URL}/api/admin/settings/departments/${reactivateWardTarget.id}/status`, { status: 'Active' }, { headers });
      } else {
        await reactivateWard(reactivateWardTarget.id);
      }
      customSwal.success(`${reactivateWardTarget.isDepartment ? 'Department' : entityName} "${reactivateWardTarget.name}" reactivated successfully`);
      setReactivateWardTarget(null);
      fetchInitialData();
    } catch (error) {
      customSwal.error(`Failed to reactivate ${entityName}.`);
    }
  };

  const handleReactivateRoom = (roomOrId) => {
    if (roomOrId && typeof roomOrId === "object") {
      setReactivateRoomTarget(roomOrId);
    } else {
      const allRooms = [...beds, ...consultationRooms];
      const found = allRooms.find(r => r.id === roomOrId);
      setReactivateRoomTarget(found || { id: roomOrId });
    }
  };

  const executeReactivateRoom = async () => {
    if (!reactivateRoomTarget) return;
    const roomId = reactivateRoomTarget.id;
    const roomCategory = reactivateRoomTarget.roomCategory;
    const roomLabel = reactivateRoomTarget.bedNumber
      ? (String(reactivateRoomTarget.bedNumber).toLowerCase().startsWith("room") ? reactivateRoomTarget.bedNumber : `Room ${reactivateRoomTarget.bedNumber}`)
      : roomEntityName;
    setReactivateRoomTarget(null);

    try {
      if (roomCategory === "CONSULTATION_ROOM" || (typeof roomId === "string" && roomId.startsWith("consult_"))) {
        const actualId = String(roomId).replace("consult_", "");
        await axios.put(`${API_BASE_URL}/api/admin/consultation-rooms/${actualId}/reactivate`, {}, { headers });
      } else {
        await reactivateBed(roomId);
      }
      customSwal.success(`${roomLabel} reactivated successfully`);
      fetchInitialData();
    } catch (error) {
      customSwal.error(error.response?.data?.message || "Failed to reactivate room.");
    }
  };

  const handleOpenAddRoomModal = async () => {
    if (!selectedArea) return customSwal.error(`Select a ${entityName} first`);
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
  const availableRooms = currentAreaBeds.filter(b => {
    if (b.status !== 'Available') return false;
    const parent = displayAreas.find(w => w.name === b.wardUnit || w.realId === b.wardId || w.realId === b.departmentId);
    return !(parent && parent.status === 'Inactive');
  }).length;

  if (loading) return <div className="p-8 text-center text-xs font-bold text-slate-400">Loading Clinical Areas...</div>;

  return (
    <div className="max-w-[1600px] mx-auto min-h-screen pb-12 font-sans bg-[#F8FAFC]/50 p-6 flex flex-col gap-6">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight">Clinical Area Management</h1>
          <p className="text-xs text-slate-500 mt-1">Manage inpatient wards, ICU units, and clinical service rooms</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleOpenAddRoomModal}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <Plus size={15} /> Add {roomEntityName}
          </button>
        </div>
      </div>

      {/* TABS */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-1.5 flex gap-1.5">
        <button
          onClick={() => setActiveTab("INPATIENT_WARD")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            activeTab === "INPATIENT_WARD" ? "bg-[#061E8A] text-white shadow-xs" : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          Inpatient Wards
        </button>
        <button
          onClick={() => setActiveTab("ICU_UNIT")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            activeTab === "ICU_UNIT" ? "bg-[#061E8A] text-white shadow-xs" : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          ICU Units
        </button>
        <button
          onClick={() => setActiveTab("SERVICE_ROOMS")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            activeTab === "SERVICE_ROOMS" ? "bg-[#061E8A] text-white shadow-xs" : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          Service Rooms
        </button>
      </div>

      {/* SUB-TABS FOR SERVICE ROOMS */}
      {activeTab === "SERVICE_ROOMS" && (
        <div className="flex gap-2 border-b border-slate-200/80 pb-2">
          <button
            onClick={() => setActiveServiceRoomTab("OPERATION_THEATRE_ROOM")}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeServiceRoomTab === "OPERATION_THEATRE_ROOM" ? "bg-[#061E8A] text-white shadow-xs" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            Operation Theatre Rooms
          </button>
          <button
            onClick={() => setActiveServiceRoomTab("DRESSING_ROOM")}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeServiceRoomTab === "DRESSING_ROOM" ? "bg-[#061E8A] text-white shadow-xs" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            Dressing Rooms
          </button>
          <button
            onClick={() => setActiveServiceRoomTab("OPD_ROOM")}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeServiceRoomTab === "OPD_ROOM" ? "bg-[#061E8A] text-white shadow-xs" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            OPD Rooms
          </button>
          <button
            onClick={() => setActiveServiceRoomTab("CONSULTATION_ROOM")}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeServiceRoomTab === "CONSULTATION_ROOM" ? "bg-[#061E8A] text-white shadow-xs" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            Consultation Rooms
          </button>
        </div>
      )}

      {/* KPI SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 border-l-4 border-l-[#061E8A] hover:shadow-sm transition-all group">
          <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Total {entityName}s</div>
          <div className="text-2xl font-black text-slate-800 flex justify-between items-center">
            {totalWards}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 border-l-4 border-l-blue-600 hover:shadow-sm transition-all group">
          <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Total {roomEntityName}s</div>
          <div className="text-2xl font-black text-slate-800 flex justify-between items-center">
            {totalRooms}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 border-l-4 border-l-amber-500 hover:shadow-sm transition-all group">
          <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Occupied {roomEntityName}s</div>
          <div className="text-2xl font-black text-slate-800 flex justify-between items-center">
            {occupiedRooms}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 border-l-4 border-l-emerald-500 hover:shadow-sm transition-all group">
          <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Available {roomEntityName}s</div>
          <div className="text-2xl font-black text-slate-800 flex justify-between items-center">
            {availableRooms}
          </div>
        </div>
      </div>

      <div className="flex gap-5 h-[600px] flex-1">
        <WardSidebar 
          wards={displayAreas} 
          beds={beds} 
          selectedWard={selectedArea} 
          setSelectedWard={setSelectedArea} 
          setShowAddWardModal={setShowAddWardModal} 
          handleDeleteWard={handleDeleteWard}
          handleReactivateWard={handleReactivateWard}
          titleOverride={isRoomBased ? "Departments" : `${entityName}s`}
          addBtnOverride={isRoomBased ? addActionName : addActionName}
          onAddClick={isRoomBased ? handleOpenAddRoomModal : null}
        />

        <div className="flex-1 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                {selectedArea?.name || `Select a ${entityName}`}
                {selectedArea?.status === 'Inactive' && (
                  <span className="text-[9px] bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded-sm font-bold uppercase tracking-wider">Inactive</span>
                )}
              </h2>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">{roomEntityName} Management</p>
            </div>
            {selectedArea?.status === 'Inactive' && (
              <button 
                onClick={() => handleReactivateWard(selectedArea.realId, selectedArea.name, selectedArea.isDepartment)}
                className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCcw size={14} /> Reactivate {entityName}
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-[#F8FAFC]/30">
            {selectedArea?.status === 'Inactive' && (
              <div className="mb-4 p-3 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-600 font-medium flex items-center gap-2">
                This {entityName.toLowerCase()} is inactive. Its {roomEntityName.toLowerCase()}s are unavailable for new admissions until the {entityName.toLowerCase()} is reactivated.
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredBeds.map(room => (
                  <RoomCard 
                    key={room.id} 
                    room={room} 
                    onDelete={handleDeleteRoom}
                    onReactivate={handleReactivateRoom}
                    parentStatus={selectedArea?.status}
                  />
                ))}
            </div>
            {filteredBeds.length === 0 && (
              <div className="w-full text-center p-12 text-slate-400 font-medium text-xs">
                No {roomEntityName.toLowerCase()}s configured for this {entityName.toLowerCase()} yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODALS */}
      {showAddWardModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <h2 className="text-base font-extrabold text-slate-900 mb-5">{addActionName}</h2>
            <form onSubmit={handleCreateWard} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Department <span className="text-red-500">*</span></label>
                  <select 
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px] cursor-pointer"
                    value={newWardForm.departmentId}
                    onChange={e => setNewWardForm({...newWardForm, departmentId: e.target.value})}
                    required
                  >
                    <option value="">-- Select --</option>
                    {filteredDepartments.filter(d => d.status !== 'Inactive').map(dept => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name} - {dept.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">{entityName} Name</label>
                  <input 
                    type="text"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px]"
                    value={newWardForm.name}
                    onChange={e => setNewWardForm({...newWardForm, name: e.target.value})}
                    placeholder="Auto-generated if empty"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Floor Number <span className="text-red-500">*</span></label>
                  <input 
                    type="number" required min="1"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px]"
                    value={newWardForm.floor}
                    onChange={e => setNewWardForm({...newWardForm, floor: e.target.value})}
                    placeholder="1"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Capacity ({roomEntityName}s) <span className="text-red-500">*</span></label>
                  <input 
                    type="number" required min="1" max="50"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px]"
                    value={newWardForm.capacity}
                    onChange={e => setNewWardForm({...newWardForm, capacity: parseInt(e.target.value) || 0})}
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowAddWardModal(false)} className="flex-1 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-[#061E8A] hover:bg-[#04155f] text-white rounded-xl text-xs font-bold shadow-md shadow-[#061E8A]/15 transition-colors cursor-pointer">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddBedModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <h2 className="text-base font-extrabold text-slate-900 mb-5">Create {roomEntityName}</h2>
            <form onSubmit={handleCreateBed} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Floor</label>
                  <input 
                    type="number" min="1"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px]"
                    value={newBedForm.floor}
                    onChange={e => handleBedFloorChange(e.target.value)}
                    placeholder="1"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">{roomEntityName} Number <span className="text-red-500">*</span></label>
                  <input 
                    type="number"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px]"
                    value={newBedForm.bedNumber}
                    onChange={e => setNewBedForm({...newBedForm, bedNumber: e.target.value})}
                    placeholder="101"
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowAddBedModal(false)} className="flex-1 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-[#061E8A] hover:bg-[#04155f] text-white rounded-xl text-xs font-bold shadow-md shadow-[#061E8A]/15 transition-colors cursor-pointer">Create {roomEntityName}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Delete Room Confirmation Modal */}
      <AdminConfirmModal
        open={!!deleteRoomTarget}
        title={`Deactivate ${deleteRoomTarget?.bedNumber ? (String(deleteRoomTarget.bedNumber).toLowerCase().startsWith('room') ? deleteRoomTarget.bedNumber : `Room ${deleteRoomTarget.bedNumber}`) : roomEntityName}`}
        message={`Are you sure you want to deactivate ${deleteRoomTarget?.bedNumber ? (String(deleteRoomTarget.bedNumber).toLowerCase().startsWith('room') ? deleteRoomTarget.bedNumber : `Room ${deleteRoomTarget.bedNumber}`) : 'this room'}? It will no longer be available for assignment.`}
        confirmText="Confirm Deactivate"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        onConfirm={executeDeleteRoom}
        onCancel={() => setDeleteRoomTarget(null)}
      />

      {/* Delete Ward/Department Confirmation Modal */}
      <AdminConfirmModal
        open={!!deleteWardTarget}
        title={`${deleteWardTarget?.isDepartment ? 'Deactivate Department' : 'Deactivate ' + entityName}`}
        message={`Are you sure you want to deactivate "${deleteWardTarget?.name}"? ${deleteWardTarget?.isDepartment ? 'All associated rooms will become operationally unavailable.' : 'It will no longer accept new admissions.'}`}
        confirmText={'Confirm Deactivate'}
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        onConfirm={executeDeleteWard}
        onCancel={() => setDeleteWardTarget(null)}
      />

      {/* Reactivate Ward Confirmation Modal */}
      <AdminConfirmModal
        open={!!reactivateWardTarget}
        title={`Reactivate ${entityName}`}
        message={`Are you sure you want to reactivate "${reactivateWardTarget?.name}"? It will become available for new admissions.`}
        confirmText="Confirm Reactivate"
        cancelText="Cancel"
        confirmColor="bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500/20"
        iconType="warning"
        onConfirm={executeReactivateWard}
        onCancel={() => setReactivateWardTarget(null)}
      />

      {/* Reactivate Room Confirmation Modal */}
      <AdminConfirmModal
        open={!!reactivateRoomTarget}
        title={`Reactivate ${reactivateRoomTarget?.bedNumber ? (String(reactivateRoomTarget.bedNumber).toLowerCase().startsWith('room') ? reactivateRoomTarget.bedNumber : `Room ${reactivateRoomTarget.bedNumber}`) : roomEntityName}`}
        message={`Are you sure you want to reactivate this room? It will become available for assignment.`}
        confirmText="Confirm Reactivate"
        cancelText="Cancel"
        confirmColor="bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500/20"
        iconType="warning"
        onConfirm={executeReactivateRoom}
        onCancel={() => setReactivateRoomTarget(null)}
      />
    </div>
  );
};

export default AdminWard;


