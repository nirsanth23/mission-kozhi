import React, { useState, useEffect } from "react";
import { 
  Calendar, Clock, User, Stethoscope, Bed, Asterisk, Info, AlertTriangle, ArrowLeft, Zap, UserPlus, ChevronDown, ExternalLink, Filter, BedDouble
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getAuthHeaders } from "../services/receptionistService";
import Swal from "sweetalert2";

export default function Emergency() {
  const navigate = useNavigate();

  // Data lists
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [beds, setBeds] = useState([]);
  const [isLoadingBeds, setIsLoadingBeds] = useState(true);
  const [waitingQueue, setWaitingQueue] = useState([]);
  const [allRegistrations, setAllRegistrations] = useState([]);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [filterDate, setFilterDate] = useState("");
  const [showStatusOptions, setShowStatusOptions] = useState(false);
  const [showAllRegistrations, setShowAllRegistrations] = useState(false);

  // Live timer tick state
  const [timeTick, setTimeTick] = useState(0);

  useEffect(() => {
    const ticker = setInterval(() => {
      setTimeTick(prev => prev + 1);
    }, 1000);
    return () => clearInterval(ticker);
  }, []);

  const getWaitTimeStr = (item) => {
    if (!item.date || !item.time) return { minVal: "00m", secVal: "00s" };
    let createdTime;
    if (item.createdAt) {
      createdTime = new Date(item.createdAt);
    } else {
      createdTime = new Date(`${item.date}T${item.time}:00`);
    }
    const diffMs = Math.max(0, new Date() - createdTime);
    const totalSecs = Math.floor(diffMs / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return {
      minVal: `${String(mins).padStart(2, "0")}m`,
      secVal: `${String(secs).padStart(2, "0")}s`
    };
  };

  // Form inputs (matching Critical Patient Registration)
  const [caseNumber, setCaseNumber] = useState(() => `ER-${new Date().getFullYear()}-1`);
  const [patientName, setPatientName] = useState("");
  const [primaryComplaint, setPrimaryComplaint] = useState("Chest Pain / Cardiac");
  const [triageCategory, setTriageCategory] = useState("RED"); // RED, ORANGE, YELLOW, GREEN
  const [assignedPatientId, setAssignedPatientId] = useState("");

  const generateNewIds = (totalCasesCount = 0) => {
    const yr = new Date().getFullYear();
    setCaseNumber(`ER-${yr}-${totalCasesCount + 1}`);
    setAssignedPatientId("");
  };

  const fetchData = async () => {
    try {
      // Patients
      const pRes = await fetch("/api/patients/all", { headers: getAuthHeaders() });
      if (pRes.ok) setPatients(await pRes.json());

      // Doctors
      const dRes = await fetch("/api/doctors", { headers: getAuthHeaders() });
      if (dRes.ok) setDoctors(await dRes.json());
      
      // Beds in Trauma Unit
      fetchBeds();
    } catch (err) {
      console.error("Error loading data:", err);
    }
  };

  const fetchBeds = async () => {
    setIsLoadingBeds(true);
    try {
      const bRes = await fetch("/api/admin/beds/unit/Trauma Unit", { headers: getAuthHeaders() });
      if (bRes.ok) {
        setBeds(await bRes.json());
      }
    } catch (err) {
      console.error("Error loading beds:", err);
    } finally {
      setIsLoadingBeds(false);
    }
  };

  const fetchWaitingQueue = async () => {
    try {
      const res = await fetch("/api/receptionist/emergency/all", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        // sort by id desc
        const sorted = [...data].sort((a, b) => b.id - a.id);
        setAllRegistrations(sorted);
        // filter emergencies with status = "WAITING"
        setWaitingQueue(data.filter(item => item.status === "WAITING"));
        generateNewIds(data.length);
      }
    } catch (err) {
      console.error("Error loading waiting queue:", err);
    }
  };

  useEffect(() => {
    fetchData();
    fetchWaitingQueue();
  }, []);

  const handleAdmitToTriage = async (e) => {
    e.preventDefault();

    const finalName = patientName.trim() || "Unknown Male";

    if (assignedPatientId.trim()) {
      const trimmed = assignedPatientId.trim();
      const isNew = /^\d{12}$/.test(trimmed);
      const isOld = /^\d{9}[Vv]$/.test(trimmed);
      if (!isNew && !isOld) {
        Swal.fire({
          title: "Validation Error",
          text: "NIC must be 12 digits or 9 digits followed by 'V'",
          icon: "error",
          confirmButtonColor: "#001261"
        });
        return;
      }
    }

    const payload = {
      patientName: finalName,
      doctorName: "Triage Staff", // Placeholder until bed/doctor are assigned
      date: new Date().toISOString().split("T")[0],
      time: new Date().toTimeString().split(" ")[0].slice(0, 5),
      bedNumber: null,
      status: "WAITING",
      caseNumber: caseNumber,
      triageCategory: triageCategory,
      patientId: assignedPatientId.trim(),
      primaryComplaint: primaryComplaint
    };

    try {
      const res = await fetch("/api/receptionist/emergency/create", {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        Swal.fire({
          title: "Admitted to Triage!",
          text: "Patient has been placed in the waiting queue successfully.",
          icon: "success",
          confirmButtonColor: "#001261"
        });
        
        // Reset form
        setPatientName("");
        setTriageCategory("RED");
        setPrimaryComplaint("Chest Pain / Cardiac");
        // Refresh queue
        fetchWaitingQueue();
      } else {
        Swal.fire({
          title: "Error",
          text: "Failed to register critical patient.",
          icon: "error",
          confirmButtonColor: "#001261"
        });
      }
    } catch (err) {
      console.error("Admit error:", err);
      Swal.fire("Connection Error", "Could not reach database.", "error");
    }
  };

  const handleBedClick = async (bed) => {
    if (bed.status === "Occupied") {
      Swal.fire({
        title: `Bed ${formatBedDisplay(bed.bedNumber)}`,
        html: `
          <div class="text-left space-y-2 mt-2">
            <p><strong>Status:</strong> Occupied</p>
            <p><strong>Patient:</strong> ${bed.patientName || "Unknown Patient"}</p>
            <p><strong>Doctor:</strong> ${bed.doctorName || "Unknown Doctor"}</p>
          </div>
        `,
        icon: "info",
        confirmButtonColor: "#001261"
      });
      return;
    }

    // Assigning patient from waiting queue
    const queue = displayQueue;
    if (queue.length === 0) {
      Swal.fire({
        title: "No Waiting Patients",
        text: "There are currently no patients in the triage queue to assign to this bed.",
        icon: "info",
        confirmButtonColor: "#001261"
      });
      return;
    }

    // Build patient selections
    const patientOptions = queue.map(p => 
      `<option value="${p.id}">${p.patientName} (${p.caseNumber}) - [${p.triageCategory}]</option>`
    ).join("");

    // Build doctor selections
    const doctorOptions = doctors.map(d => 
      `<option value="${d.name.startsWith("Dr.") ? d.name : `Dr. ${d.name}`}">${d.name.startsWith("Dr.") ? d.name : `Dr. ${d.name}`} - ${d.specialization}</option>`
    ).join("");

    Swal.fire({
      title: `Assign Bed ${formatBedDisplay(bed.bedNumber)}`,
      html: `
        <div class="flex flex-col gap-4 text-left mt-3">
          <div class="flex flex-col gap-1.5">
            <label class="text-[12px] font-bold text-gray-500 uppercase">Select Triage Patient</label>
            <select id="swal-patient-select" class="w-full border border-gray-300 rounded-[8px] px-3 h-[40px] text-[13px] font-medium outline-none">
              ${patientOptions}
            </select>
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-[12px] font-bold text-gray-500 uppercase">Select Specialist Doctor</label>
            <select id="swal-doctor-select" class="w-full border border-gray-300 rounded-[8px] px-3 h-[40px] text-[13px] font-medium outline-none">
              ${doctorOptions}
            </select>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Assign Bed",
      confirmButtonColor: "#001261",
      cancelButtonColor: "#4B5563",
      preConfirm: () => {
        const patientId = document.getElementById("swal-patient-select").value;
        const doctorName = document.getElementById("swal-doctor-select").value;
        return { patientId, doctorName };
      }
    }).then(async (result) => {
      if (result.isConfirmed) {
        const { patientId, doctorName } = result.value;
        const selectedPatient = queue.find(p => String(p.id) === patientId);
        
        if (!selectedPatient) return;

        // Real patient from DB, update the record
        const payload = {
          bedNumber: `B-${String(bed.bedNumber).padStart(2, "0")}`,
          doctorName: doctorName,
          status: "CONFIRMED"
        };

        try {
          const res = await fetch(`/api/receptionist/emergency/update/${selectedPatient.id}`, {
            method: "PUT",
            headers: {
              ...getAuthHeaders(),
              "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
          });

          if (res.ok) {
            Swal.fire({
              title: "Bed Assigned!",
              text: `Bed ${formatBedDisplay(bed.bedNumber)} assigned to ${selectedPatient.patientName}.`,
              icon: "success",
              confirmButtonColor: "#001261"
            });
            fetchBeds();
            fetchWaitingQueue();
          }
        } catch (err) {
          console.error(err);
        }
      }
    });
  };

  const formatBedDisplay = (bedNo) => {
    if (!bedNo) return "";
    const cleanNo = String(bedNo).replace("B-", "").replace("B", "");
    return `B-${String(cleanNo).padStart(2, "0")}`;
  };

  const formatTime12h = (timeStr) => {
    if (!timeStr) return "";
    try {
      const [hourStr, minStr] = timeStr.split(":");
      const hour = parseInt(hourStr, 10);
      const ampm = hour >= 12 ? "PM" : "AM";
      const hour12 = hour % 12 || 12;
      return `${String(hour12).padStart(2, "0")}:${minStr} ${ampm}`;
    } catch (e) {
      return timeStr;
    }
  };

  const handleShowRegDetails = (reg) => {
    Swal.fire({
      title: `Registration Details: ${reg.caseNumber}`,
      html: `
        <div class="text-left space-y-3 mt-3 text-sm">
          <p><strong>Patient Name:</strong> ${reg.patientName || "Unknown"}</p>
          <p><strong>Case ID:</strong> ${reg.caseNumber}</p>
          <p><strong>NIC:</strong> ${reg.patientId || reg.assignedPatientId || "N/A"}</p>
          <p><strong>Status:</strong> ${reg.status}</p>
          <p><strong>Registration Date:</strong> ${reg.date || "N/A"}</p>
          <p><strong>Registration Time:</strong> ${formatTime12h(reg.time)}</p>
        </div>
      `,
      icon: "info",
      showCloseButton: true,
      showConfirmButton: true,
      confirmButtonText: "Edit",
      confirmButtonColor: "#001261",
      showDenyButton: true,
      denyButtonText: "Delete",
      denyButtonColor: "#BA1A1A",
      showCancelButton: false,
      customClass: {
        actions: 'flex flex-row gap-3 w-full px-6 pb-4 justify-center',
        confirmButton: 'flex-1 !m-0 !py-2.5 !rounded-lg !text-sm !font-bold',
        denyButton: 'flex-1 !m-0 !py-2.5 !rounded-lg !text-sm !font-bold'
      }
    }).then((result) => {
      if (result.isConfirmed) {
        handleEditRegistration(reg);
      } else if (result.isDenied) {
        handleDeleteRegistration(reg);
      }
    });
  };

  const handleDeleteRegistration = async (reg) => {
    Swal.fire({
      title: "Are you sure?",
      text: `You are about to delete emergency case ${reg.caseNumber}. This action cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      confirmButtonColor: "#BA1A1A",
      cancelButtonColor: "#6B7280"
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res = await fetch(`/api/receptionist/emergency/delete/${reg.id}`, {
            method: "DELETE",
            headers: getAuthHeaders()
          });

          if (res.ok) {
            Swal.fire({
              title: "Deleted!",
              text: "Emergency registration has been deleted.",
              icon: "success",
              confirmButtonColor: "#001261"
            });
            fetchWaitingQueue();
            fetchBeds();
          } else {
            Swal.fire("Error", "Failed to delete emergency registration.", "error");
          }
        } catch (err) {
          console.error(err);
          Swal.fire("Error", "Failed to delete registration record.", "error");
        }
      }
    });
  };

  const handleEditRegistration = (reg) => {
    const categories = ["RED", "ORANGE", "YELLOW", "GREEN"];
    const catOptions = categories.map(cat => 
      `<option value="${cat}" ${reg.triageCategory === cat ? "selected" : ""}>${cat}</option>`
    ).join("");

    const complaints = [
      "Chest Pain / Cardiac",
      "Severe Trauma / Bleeding",
      "Respiratory Distress",
      "Loss of Consciousness",
      "Compound Fracture",
      "Other Critical Complaint"
    ];
    const compOptions = complaints.map(comp => 
      `<option value="${comp}" ${reg.primaryComplaint === comp ? "selected" : ""}>${comp}</option>`
    ).join("");

    Swal.fire({
      title: `Edit Triage Case: ${reg.caseNumber}`,
      html: `
        <div class="flex flex-col gap-4 text-left mt-3">
          <div class="flex flex-col gap-1.5">
            <label class="text-[12px] font-bold text-gray-500 uppercase">Patient Name / Identifier</label>
            <input id="swal-edit-name" type="text" class="w-full border border-gray-300 rounded-[8px] px-3 h-[40px] text-[13px] font-medium outline-none" value="${reg.patientName || ""}" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-[12px] font-bold text-gray-500 uppercase">Triage Category</label>
            <select id="swal-edit-category" class="w-full border border-gray-300 rounded-[8px] px-3 h-[40px] text-[13px] font-medium outline-none">
              ${catOptions}
            </select>
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-[12px] font-bold text-gray-500 uppercase">Primary Complaint</label>
            <select id="swal-edit-complaint" class="w-full border border-gray-300 rounded-[8px] px-3 h-[40px] text-[13px] font-medium outline-none">
              ${compOptions}
            </select>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Save Changes",
      confirmButtonColor: "#001261",
      cancelButtonColor: "#6B7280",
      preConfirm: () => {
        const patientName = document.getElementById("swal-edit-name").value.trim();
        const triageCategory = document.getElementById("swal-edit-category").value;
        const primaryComplaint = document.getElementById("swal-edit-complaint").value;
        return { patientName, triageCategory, primaryComplaint };
      }
    }).then(async (result) => {
      if (result.isConfirmed) {
        const updatedFields = result.value;

        try {
          const res = await fetch(`/api/receptionist/emergency/update/${reg.id}`, {
            method: "PUT",
            headers: {
              ...getAuthHeaders(),
              "Content-Type": "application/json"
            },
            body: JSON.stringify(updatedFields)
          });

          if (res.ok) {
            Swal.fire({
              title: "Saved!",
              text: "Emergency registration updated successfully.",
              icon: "success",
              confirmButtonColor: "#001261"
            });
            fetchWaitingQueue();
          } else {
            Swal.fire("Error", "Failed to update emergency case.", "error");
          }
        } catch (err) {
          console.error(err);
          Swal.fire("Error", "Failed to update registration record.", "error");
        }
      }
    });
  };

  const getTriageLevel = (category) => {
    switch (category) {
      case "RED": return { num: 1, color: "text-[#BA1A1A]", bg: "bg-[#BA1A1A]/10", border: "border-l-[#BA1A1A]" };
      case "ORANGE": return { num: 2, color: "text-[#EA580C]", bg: "bg-[#EA580C]/10", border: "border-l-[#EA580C]" };
      case "YELLOW": return { num: 3, color: "text-[#CA8A04]", bg: "bg-[#CA8A04]/10", border: "border-l-[#CA8A04]" };
      case "GREEN": return { num: 4, color: "text-[#16A34A]", bg: "bg-[#16A34A]/10", border: "border-l-[#16A34A]" };
      default: return { num: 1, color: "text-[#BA1A1A]", bg: "bg-[#BA1A1A]/10", border: "border-l-[#BA1A1A]" };
    }
  };

  const displayBeds = beds;

  // Actual queue from DB
  const displayQueue = waitingQueue;

  const rawRegistrations = allRegistrations;

  const dateFilteredList = filterDate 
    ? rawRegistrations.filter(r => r.date === filterDate)
    : rawRegistrations;

  const counts = {
    ALL: dateFilteredList.length,
    EMERGENCY: dateFilteredList.filter(r => r.status === "WAITING").length,
    INTREATMENT: dateFilteredList.filter(r => r.status === "CONFIRMED").length,
    TRIAGED: dateFilteredList.filter(r => r.status === "TRIAGED").length
  };

  const displayRegistrations = dateFilteredList.filter(reg => {
    if (filterStatus === "ALL") return true;
    if (filterStatus === "EMERGENCY") return reg.status === "WAITING";
    if (filterStatus === "IN TREATMENT") return reg.status === "CONFIRMED";
    if (filterStatus === "TRIAGED") return reg.status === "TRIAGED";
    return true;
  });

  return (
    <div className="bg-[#F8FAFC] min-h-screen p-8 font-['Inter',sans-serif]">
      {/* Header Section */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] mb-2 font-['Inter',sans-serif]">Emergency</h1>
          <p className="text-[#454652] text-[16px] font-normal leading-[24px] font-['Inter',sans-serif]">Real-time emergency intake and triage management</p>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6 items-start mb-6">
        {/* Left Card: Critical Patient Registration */}
        <div className="col-span-12 lg:col-span-8 bg-white border border-[#C5C5D4] rounded-[12px] p-6 shadow-sm lg:h-[490px]">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <div className="w-[40px] h-[40px] rounded-[8px] bg-[#BA1A1A]/10 flex items-center justify-center text-[#BA1A1A] flex-shrink-0">
                <Zap size={20} className="fill-[#BA1A1A]" />
              </div>
              <h2 className="text-[20px] font-semibold text-[#0B1C30] font-['Inter',sans-serif]">Critical Patient Registration</h2>
            </div>
            <div className="flex items-center gap-1.5 bg-[#FFDAD6] text-[#BA1A1A] px-3 h-[24px] rounded-full text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#BA1A1A]" />
              HIGH URGENCY MODE
            </div>
          </div>

          <form onSubmit={handleAdmitToTriage} className="grid grid-cols-2 gap-x-6 gap-y-5">
            {/* Column 1 - Row 1: Case Number */}
            <div className="flex flex-col gap-2">
              <label className="text-[12px] font-medium text-[#454652] font-['Inter',sans-serif]">
                Emergency Case Number (Auto)
              </label>
              <input
                type="text"
                value={caseNumber}
                disabled
                className="w-full border border-[#C5C5D4] rounded-[8px] bg-[#EFF6FF] px-3 h-[40px] text-[13px] font-bold text-[#001261] outline-none"
              />
            </div>

            {/* Column 2 - Row 1: Triage Selection */}
            <div className="flex flex-col gap-2">
              <label className="text-[12px] font-medium text-[#454652] font-['Inter',sans-serif]">
                Initial Triage Category
              </label>
              <div className="flex gap-6">
                {/* RED */}
                <div
                  onClick={() => setTriageCategory("RED")}
                  className={`w-[64px] h-[64px] rounded-[8px] flex flex-col items-center justify-center cursor-pointer select-none transition-all gap-[4px] ${
                    triageCategory === "RED"
                      ? "bg-[#BA1A1A]/5 border-2 border-[#BA1A1A]"
                      : "bg-white border border-[#C5C5D4]"
                  }`}
                >
                  <span className="text-[12px] font-bold text-[#BA1A1A] leading-[16px] font-['Inter',sans-serif]">RED</span>
                  <span className="text-[7.5px] font-bold text-[#BA1A1A] uppercase leading-[10px] font-['Inter',sans-serif] tracking-wider text-center">IMMEDIATE</span>
                </div>

                {/* ORANGE */}
                <div
                  onClick={() => setTriageCategory("ORANGE")}
                  className={`w-[64px] h-[64px] rounded-[8px] flex flex-col items-center justify-center cursor-pointer select-none transition-all gap-[4px] ${
                    triageCategory === "ORANGE"
                      ? "bg-[#EA580C]/5 border-2 border-[#EA580C]"
                      : "bg-white border border-[#C5C5D4]"
                  }`}
                >
                  <span className="text-[12px] font-bold text-[#EA580C] leading-[16px] font-['Inter',sans-serif]">ORANGE</span>
                  <span className="text-[7.5px] font-bold text-[#EA580C] uppercase leading-[10px] font-['Inter',sans-serif] tracking-wider text-center">VERY URGENT</span>
                </div>

                {/* YELLOW */}
                <div
                  onClick={() => setTriageCategory("YELLOW")}
                  className={`w-[64px] h-[64px] rounded-[8px] flex flex-col items-center justify-center cursor-pointer select-none transition-all gap-[4px] ${
                    triageCategory === "YELLOW"
                      ? "bg-[#CA8A04]/5 border-2 border-[#CA8A04]"
                      : "bg-white border border-[#C5C5D4]"
                  }`}
                >
                  <span className="text-[12px] font-bold text-[#CA8A04] leading-[16px] font-['Inter',sans-serif]">YELLOW</span>
                  <span className="text-[7.5px] font-bold text-[#CA8A04] uppercase leading-[10px] font-['Inter',sans-serif] tracking-wider text-center">URGENT</span>
                </div>

                {/* GREEN */}
                <div
                  onClick={() => setTriageCategory("GREEN")}
                  className={`w-[64px] h-[64px] rounded-[8px] flex flex-col items-center justify-center cursor-pointer select-none transition-all gap-[4px] ${
                    triageCategory === "GREEN"
                      ? "bg-[#16A34A]/5 border-2 border-[#16A34A]"
                      : "bg-white border border-[#C5C5D4]"
                  }`}
                >
                  <span className="text-[12px] font-bold text-[#16A34A] leading-[16px] font-['Inter',sans-serif]">GREEN</span>
                  <span className="text-[7.5px] font-bold text-[#16A34A] uppercase leading-[10px] font-['Inter',sans-serif] tracking-wider text-center">STANDARD</span>
                </div>
              </div>
            </div>

            {/* Column 1 - Row 2: Patient Name */}
            <div className="flex flex-col gap-2">
              <label className="text-[12px] font-medium text-[#454652] font-['Inter',sans-serif]">
                Patient Name / Identifier
              </label>
              <input
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Unknown Male / Name"
                className="w-full border border-[#C5C5D4] rounded-[8px] bg-white px-3 h-[40px] text-[13px] font-medium text-[#0F172A] outline-none"
              />
            </div>

            {/* Column 2 - Row 2: NIC */}
            <div className="flex flex-col gap-2">
              <label className="text-[12px] font-medium text-[#454652] font-['Inter',sans-serif]">
                NIC (optional)
              </label>
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={assignedPatientId}
                  onChange={(e) => setAssignedPatientId(e.target.value)}
                  placeholder="Enter NIC if available"
                  className="w-full border border-[#C5C5D4] rounded-[8px] bg-white px-3 h-[40px] text-[13px] font-medium text-[#0F172A] outline-none"
                />
              </div>
            </div>

            {/* Column 1 - Row 3: Primary Complaint */}
            <div className="flex flex-col gap-2">
              <label className="text-[12px] font-medium text-[#454652] font-['Inter',sans-serif]">
                Primary Complaint
              </label>
              <div className="relative">
                <select
                  value={primaryComplaint}
                  onChange={(e) => setPrimaryComplaint(e.target.value)}
                  className="appearance-none w-full border border-[#C5C5D4] rounded-[8px] bg-white pl-3 pr-8 h-[40px] text-[13px] font-medium text-[#0F172A] outline-none cursor-pointer"
                >
                  <option value="Chest Pain / Cardiac">Chest Pain / Cardiac</option>
                  <option value="Severe Trauma / Bleeding">Severe Trauma / Bleeding</option>
                  <option value="Respiratory Distress">Respiratory Distress</option>
                  <option value="Loss of Consciousness">Loss of Consciousness</option>
                  <option value="Compound Fracture">Compound Fracture</option>
                  <option value="Other Critical Complaint">Other Critical Complaint</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                  <ChevronDown size={16} />
                </div>
              </div>
            </div>

            {/* Column 2 - Row 3: Submit Button */}
            <div className="flex flex-col justify-end">
              <button
                type="submit"
                className="w-full h-[40px] flex items-center justify-center gap-2 rounded-[8px] bg-[#001261] text-white hover:opacity-90 font-bold transition shadow-sm text-[14px]"
              >
                <UserPlus size={18} />
                <span>ADMIT TO TRIAGE</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Card: Waiting Queue */}
        <div className="col-span-12 lg:col-span-4 bg-white border border-[#C5C5D4] rounded-[12px] p-6 shadow-sm flex flex-col h-[490px]">
          <div className="flex justify-between items-center mb-5 flex-shrink-0">
            <h2 className="text-[20px] font-semibold text-[#001261] font-['Inter',sans-serif]">Waiting Queue</h2>
            <span className="bg-[#EFF6FF] text-[#0058BE] text-[11px] font-bold px-2.5 py-1 rounded-full">
              {displayQueue.length} PATIENTS
            </span>
          </div>

          <div className="space-y-3 overflow-y-auto pr-1 flex-1 flex flex-col">
            {displayQueue.length > 0 ? (
              displayQueue.map((item) => {
                const triage = getTriageLevel(item.triageCategory);
                
                const { minVal, secVal } = getWaitTimeStr(item);

                return (
                  <div
                    key={item.id}
                    className={`flex items-start justify-between border border-[#C5C5D4] border-l-4 ${triage.border} rounded-[8px] p-3.5 bg-white shadow-xs gap-3 flex-shrink-0`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center">
                        <span className="text-[14px] font-bold text-[#001261] tracking-tight whitespace-nowrap">
                          {item.caseNumber}
                        </span>
                        <div className={`flex flex-col items-center justify-center rounded-[6px] ${triage.bg} ${triage.color} w-[42px] h-[32px] flex-shrink-0 select-none mx-auto`}>
                          <span className="text-[7px] font-bold uppercase leading-none">LEVEL</span>
                          <span className="text-[12px] font-bold leading-none mt-[2px]">{triage.num}</span>
                        </div>
                      </div>
                      
                      <div className="text-[13px] font-bold text-[#0F172A] mt-2 leading-tight break-words">
                        {item.patientName}
                      </div>
                      <div className="text-[11px] text-[#454652] font-semibold mt-1 leading-tight break-words">
                        {item.primaryComplaint}
                      </div>
                    </div>

                    <div className="text-right flex flex-col items-end justify-between h-full min-h-[50px] flex-shrink-0">
                      <span className="text-[8px] font-bold text-gray-400 tracking-wider uppercase leading-none">WAITING</span>
                      <div className="flex flex-col leading-none mt-1 items-end">
                        <span className={`text-[14px] font-bold ${triage.color}`}>{minVal}</span>
                        <span className={`text-[14px] font-bold ${triage.color} mt-0.5`}>{secVal}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex-1 flex items-center justify-center text-center text-[14px] text-gray-400 italic">
                No patients are currently in the waiting queue.
              </div>
            )}
          </div>
        </div>
      </div>



      {/* Recent Registrations Table Section */}
      <div className="bg-white border border-[#C5C5D4] rounded-[12px] shadow-sm mt-6 mb-6">
        <div className="flex justify-between items-center px-6 py-5 border-b border-[#C5C5D4] rounded-t-[12px]">
          <h2 className="text-[20px] font-semibold text-[#0B1C30] font-['Inter',sans-serif]">Recent Registrations</h2>
          <div className="relative">
            <button 
              type="button"
              onClick={() => {
                setShowFilterDropdown(!showFilterDropdown);
                setShowStatusOptions(false);
              }}
              className="flex items-center gap-1.5 text-[12px] font-bold text-[#0058BE] hover:underline cursor-pointer bg-transparent border-none outline-none font-['Inter',sans-serif]"
            >
              <svg width="14" height="10" viewBox="0 0 14 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M1 1.5H13M3 5H11M5.5 8.5H8.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
              </svg>
              FILTER LOGS
            </button>
            {showFilterDropdown && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => {
                    setShowFilterDropdown(false);
                    setShowStatusOptions(false);
                  }}
                />
                <div className="absolute right-0 mt-2 w-64 bg-white border border-[#C5C5D4] rounded-lg shadow-lg z-50 p-4 font-['Inter',sans-serif]">
                  <div className="mb-4">
                    <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                      Filter by Date
                    </label>
                    <div className="flex gap-2">
                      <input 
                        type="date"
                        value={filterDate}
                        onChange={(e) => setFilterDate(e.target.value)}
                        className="flex-1 px-3 py-1.5 text-[13px] border border-[#C5C5D4] rounded-md focus:outline-none focus:ring-1 focus:ring-[#001261] text-[#0B1C30]"
                      />
                      {filterDate && (
                        <button
                          type="button"
                          onClick={() => setFilterDate("")}
                          className="px-2 py-1 text-[11px] font-semibold text-[#BA1A1A] hover:bg-[#BA1A1A]/10 rounded border border-[#BA1A1A]/20 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mb-4 relative">
                    <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                      Filter by Status
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowStatusOptions(!showStatusOptions)}
                      className="w-full flex items-center justify-between px-3 py-1.5 text-[13px] border border-[#C5C5D4] rounded-md focus:outline-none focus:ring-1 focus:ring-[#001261] text-[#0B1C30] bg-white font-medium cursor-pointer"
                    >
                      <span>
                        {filterStatus === "ALL" 
                          ? "All Logs" 
                          : filterStatus === "EMERGENCY" 
                            ? "Emergency" 
                            : filterStatus === "IN TREATMENT" 
                              ? "In Treatment" 
                              : "Triaged"}
                      </span>
                      <ChevronDown size={14} className={`text-gray-500 transition-transform ${showStatusOptions ? "rotate-180" : ""}`} />
                    </button>
                    
                    {showStatusOptions && (
                      <div className="absolute left-0 right-0 mt-1 bg-white border border-[#C5C5D4] rounded-md shadow-lg z-50 py-1.5 max-h-48 overflow-y-auto">
                        {[
                          { key: "ALL", label: "All Logs", count: counts.ALL },
                          { key: "EMERGENCY", label: "Emergency", count: counts.EMERGENCY },
                          { key: "IN TREATMENT", label: "In Treatment", count: counts.INTREATMENT },
                          { key: "TRIAGED", label: "Triaged", count: counts.TRIAGED }
                        ].map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => {
                              setFilterStatus(opt.key);
                              setShowStatusOptions(false);
                            }}
                            className={`w-full flex items-center justify-between px-3 py-1.5 text-[13px] text-left transition ${
                              filterStatus === opt.key 
                                ? "bg-[#EFF6FF] text-[#0058BE] font-semibold" 
                                : "text-[#0B1C30] hover:bg-slate-50"
                            }`}
                          >
                            <span>{opt.label}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                              filterStatus === opt.key 
                                ? "bg-[#0058BE]/10 text-[#0058BE]" 
                                : "bg-slate-100 text-slate-500"
                            }`}>
                              {opt.count}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {(filterStatus !== "ALL" || filterDate !== "") && (
                    <div className="pt-2 border-t border-[#C5C5D4]/40 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setFilterStatus("ALL");
                          setFilterDate("");
                          setShowFilterDropdown(false);
                          setShowStatusOptions(false);
                        }}
                        className="text-[12px] font-bold text-[#BA1A1A] hover:underline bg-transparent border-none outline-none cursor-pointer"
                      >
                        Reset All Filters
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        <div className={`overflow-x-auto ${displayRegistrations.length <= 3 ? "rounded-b-[12px]" : ""}`}>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#061E8A] border-b border-[#C5C5D4]">
                <th className="px-6 py-3.5 text-[12px] font-medium text-white tracking-wider font-['Inter',sans-serif]">Time</th>
                <th className="px-6 py-3.5 text-[12px] font-medium text-white tracking-wider font-['Inter',sans-serif]">Case ID</th>
                <th className="px-6 py-3.5 text-[12px] font-medium text-white tracking-wider font-['Inter',sans-serif]">Patient Name</th>
                <th className="px-6 py-3.5 text-[12px] font-medium text-white tracking-wider font-['Inter',sans-serif]">Status</th>
                <th className="px-6 py-3.5 text-[12px] font-medium text-white tracking-wider font-['Inter',sans-serif]">NIC</th>
                <th className="px-6 py-3.5 text-[12px] font-medium text-white tracking-wider font-['Inter',sans-serif] text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C5C5D4]/40">
              {displayRegistrations.length > 0 ? (
                (showAllRegistrations ? displayRegistrations : displayRegistrations.slice(0, 3)).map((reg) => {
                  let badgeClass = "";
                  let statusText = "";
                  const cat = reg.triageCategory ? reg.triageCategory.toUpperCase() : "GREEN";

                  if (cat === "RED") {
                    badgeClass = "bg-[#BA1A1A]/10 text-[#BA1A1A]";
                    statusText = "IMMEDIATE";
                  } else if (cat === "ORANGE") {
                    badgeClass = "bg-[#EA580C]/10 text-[#EA580C]";
                    statusText = "VERY URGENT";
                  } else if (cat === "YELLOW") {
                    badgeClass = "bg-[#CA8A04]/10 text-[#CA8A04]";
                    statusText = "URGENT";
                  } else {
                    badgeClass = "bg-[#16A34A]/10 text-[#16A34A]";
                    statusText = "STANDARD";
                  }

                  return (
                    <tr key={reg.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 text-[12px] font-medium text-[#454652] font-['Inter',sans-serif]">
                        {formatTime12h(reg.time)}
                      </td>
                      <td className="px-6 py-4 text-[13px] font-bold text-[#061E8A] font-['Inter',sans-serif]">
                        {reg.caseNumber}
                      </td>
                      <td className="px-6 py-4 text-[13px] font-medium text-[#0B1C30] font-['Inter',sans-serif]">
                        {reg.patientName}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center justify-center px-2.5 py-1 rounded-[6px] text-[10px] font-bold tracking-wide ${badgeClass}`}>
                          {statusText}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-[13px] font-medium text-[#454652] font-['Inter',sans-serif]">
                        {reg.patientId || reg.assignedPatientId || "—"}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button 
                          type="button"
                          onClick={() => handleShowRegDetails(reg)}
                          className="text-[#454652] hover:text-[#001261] transition cursor-pointer bg-transparent border-none outline-none inline-flex items-center justify-center"
                        >
                          <ExternalLink size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-sm text-gray-400 italic font-['Inter',sans-serif]">
                    No emergency registrations recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {displayRegistrations.length > 3 && (
          <div className="flex justify-center items-center py-4 border-t border-[#C5C5D4]/40 bg-white rounded-b-[12px]">
            <button
              type="button"
              onClick={() => setShowAllRegistrations(!showAllRegistrations)}
              className="text-[13px] font-bold text-[#0058BE] hover:underline cursor-pointer bg-transparent border-none outline-none font-['Inter',sans-serif]"
            >
              {showAllRegistrations ? "COLLAPSE LOGS" : "VIEW FULL REGISTRATIONS"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
