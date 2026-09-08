import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import {
  Calendar, ChevronRight, ChevronLeft, User, Search, X,
  QrCode, Clock, Building2, Users, Printer, MessageSquare,
  CheckCircle2, RefreshCw, AlertCircle, BadgeCheck, FileText,
  CreditCard, ChevronDown, FileDown, RotateCcw
} from "lucide-react";
import { jsPDF } from "jspdf";
import "jspdf-autotable";
import Swal from "../../../utils/customSwal.js";
import { useNavigate, useLocation } from "react-router-dom";
import hospitalLogo from "../../../assets/healing_nest_logo.png";
import Pagination from "../../../utils/pagination.jsx";

const TABS = ["Patient ID", "Appointment ID", "Surgical Check-In"];

const STATUS_STYLE = {
  "Checked In": { bg: "#EFF6FF", color: "#1E40AF", label: "CHECKED IN" },
  "Confirmed":  { bg: "#ECFDF5", color: "#166534", label: "CONFIRMED" },
  "Scheduled":  { bg: "#FFF7ED", color: "#C2410C", label: "SCHEDULED" },
  "Waiting":    { bg: "#FEF3C7", color: "#D97706", label: "WAITING" },
  "Cancelled":  { bg: "#FEF2F2", color: "#991B1B", label: "CANCELLED" },
  "Completed":  { bg: "#F3F4F6", color: "#6B7280", label: "COMPLETED" },
  "Arrived":    { bg: "#EFF6FF", color: "#1D4ED8", label: "ARRIVED" },
};

const PAGE_SIZE = 5;

const formatDisplayTime = (timeStr, fallbackDate) => {
  if (!timeStr || timeStr === "—" || timeStr === "-") {
    if (fallbackDate) {
      try {
        const d = new Date(fallbackDate);
        if (!isNaN(d.getTime())) {
          return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        }
      } catch (e) {}
    }
    return "—";
  }
  try {
    const cleaned = String(timeStr).trim();
    if (cleaned.includes("T") || cleaned.includes(" ")) {
      const timePart = cleaned.includes("T") ? cleaned.split("T")[1] : cleaned.split(" ")[1];
      if (timePart && timePart.includes(":")) {
        const parts = timePart.split(":");
        return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
      }
    }
    if (cleaned.includes(":")) {
      const parts = cleaned.split(":");
      const h = parts[0].replace(/\D/g, '').padStart(2, '0');
      const m = parts[1] ? parts[1].replace(/\D/g, '').padStart(2, '0').slice(0, 2) : '00';
      return `${h}:${m}`;
    }
    return cleaned;
  } catch (e) {
    return timeStr;
  }
};

const calculateAppointmentNumbers = (appointmentsList) => {
  const sorted = [...appointmentsList].sort((a, b) => {
    const idA = parseInt(String(a.appointmentId || a.id || "").replace(/\D/g,'')) || 0;
    const idB = parseInt(String(b.appointmentId || b.id || "").replace(/\D/g,'')) || 0;
    return idA - idB;
  });
  const counts = {};
  const idToNo = {};
  sorted.forEach(appt => {
    const docName = appt.doctorName || appt.doctor?.name || "";
    const cleanDoc = docName.replace(/^Dr\.\s+/i, '').trim();
    const date = appt.appointmentDate || "";
    let time = appt.appointmentTime || "";
    if (time.includes(".")) time = time.replace(".", ":");
    
    const key = `${cleanDoc}_${date}_${time}`;
    if (!counts[key]) counts[key] = 0;
    counts[key] += 1;
    
    idToNo[appt.appointmentId || appt.id] = counts[key];
  });
  return idToNo;
};

export default function PatientCheckIn() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab]       = useState(0);
  const [searchVal, setSearchVal]       = useState("");
  const [verifying, setVerifying]       = useState(false);
  const [found, setFound]               = useState(null);   // verified appointment
  const [multiMatch, setMultiMatch]     = useState(null);
  const [notFound, setNotFound]         = useState(false);
  const [todayRows, setTodayRows]       = useState([]);
  const [todaySurgeryRows, setTodaySurgeryRows] = useState([]);
  const [arrivalsSearchQuery, setArrivalsSearchQuery] = useState("");
  const [loadingToday, setLoadingToday] = useState(true);
  const [checkingIn, setCheckingIn]     = useState(false);
  const [isUndoing, setIsUndoing]       = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [fees, setFees] = useState({ doctorFee: 0, hospitalFee: 0, total: 0 });
  const [tokenNo, setTokenNo]           = useState(null);
  const [page, setPage]                 = useState(1);
  const [pageSize, setPageSize]         = useState(10);
  const location = useLocation();
  const [rooms, setRooms]               = useState([]);
  const [selectedSurgery, setSelectedSurgery] = useState(null);
  const [surgicalMatches, setSurgicalMatches] = useState(null);
  const [admittedSurgeryIds, setAdmittedSurgeryIds] = useState(new Set());
  const [admittedSurgeryTimeMap, setAdmittedSurgeryTimeMap] = useState({});
  const [showWardModal, setShowWardModal]     = useState(false);
  const [allWards, setAllWards]               = useState([]);
  const [selectedWard, setSelectedWard]       = useState(null);
  const [allBeds, setAllBeds]                 = useState([]);
  const [selectedBed, setSelectedBed]         = useState(null);
  const [loadingBeds, setLoadingBeds]         = useState(false);
  const [admittingWard, setAdmittingWard]     = useState(false);
  const [suggestions, setSuggestions]         = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchWrapRef                         = useRef(null);
  const verifyCardRef = useRef(null);
  const tokenCardRef  = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchInputChange = async (val) => {
    setSearchVal(val);
    setNotFound(false);
    setFound(null);
    setMultiMatch(null);
    setSelectedSurgery(null);
    setSurgicalMatches(null);
    setFees({ doctorFee: 0, hospitalFee: 0, total: 0 });

    const q = val.trim().toLowerCase();
    if (!q) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    if (activeTab === 2) {
      try {
        const res = await fetch(`/api/admin/surgeries?search=${encodeURIComponent(val.trim())}`, { headers: getAuthHeaders() });
        let list = [];
        if (res.ok) {
          list = await res.json();
        } else {
          const allRes = await fetch("/api/admin/surgeries", { headers: getAuthHeaders() });
          if (allRes.ok) list = await allRes.json();
        }
        const filtered = list.filter(s =>
          (s.patientId && s.patientId.toLowerCase().includes(q)) ||
          (s.patientName && s.patientName.toLowerCase().includes(q)) ||
          (s.procedureName && s.procedureName.toLowerCase().includes(q))
        ).slice(0, 5);
        setSuggestions(filtered);
        setShowSuggestions(filtered.length > 0);
      } catch (e) {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    } else {
      try {
        const res = await fetch("/api/appointments/all", { headers: getAuthHeaders() });
        if (res.ok) {
          const all = await res.json();
          const idToNo = calculateAppointmentNumbers(all);
          const now = new Date();
          const pad = n => String(n).padStart(2, '0');
          const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

          const checkinable = all.filter(a => {
            const isToday = (a.appointmentDate || "").trim() === todayStr;
            const stat = (a.status || "").trim().toLowerCase();
            const isValidStatus = stat === "scheduled" || stat === "confirmed";
            return isToday && isValidStatus;
          });

          let filtered = [];
          if (activeTab === 0) {
            filtered = checkinable.filter(a => 
              (a.patientId || a.patient?.patientId)?.toLowerCase().includes(q) ||
              (a.patientName || a.patient?.name)?.toLowerCase().includes(q)
            );
          } else {
            filtered = checkinable.filter(a => String(a.appointmentId || a.id).toLowerCase().includes(q));
          }
          filtered = filtered.slice(0, 5);
          setSuggestions(filtered.map(item => ({ ...item, _idToNo: idToNo })));
          setShowSuggestions(filtered.length > 0);
        }
      } catch (e) {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }
  };

  const fetchRooms = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/consultation-rooms", { headers: getAuthHeaders() });
      if (res.ok) setRooms(await res.json());
    } catch(e) {}
  }, []);

  useEffect(() => {
    if (location.state?.autoPatientId) {
      setSearchVal(location.state.autoPatientId);
      setActiveTab(0);
    }
  }, [location.state]);

  useEffect(() => {
    if (found && verifyCardRef.current && tokenCardRef.current) {
      const h = verifyCardRef.current.offsetHeight;
      tokenCardRef.current.style.minHeight = h + "px";
    } else if (!found && tokenCardRef.current) {
      tokenCardRef.current.style.minHeight = "auto";
    }
  }, [found]);


  // Date display
  const today = new Date();
  const formattedDate = today.toLocaleDateString("en-GB", {
    day: "2-digit", month: "long", year: "numeric"
  });

  // ── Fetch today's appointments ──────────────────────────────────────
  const fetchToday = useCallback(async () => {
    setLoadingToday(true);
    try {
      const res = await fetch("/api/appointments/today", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        const idToNo = calculateAppointmentNumbers(data);
        const mapped = data.map(a => {
          const isCheckedInOrDone = ["checked in", "completed", "ongoing", "in consultation"].includes((a.status || "").toLowerCase());
          const checkinTimeFormatted = formatDisplayTime(a.checkinTime || (isCheckedInOrDone ? a.updatedAt : null));
          const apptTimeFormatted = formatDisplayTime(a.appointmentTime);
          const displayTime = checkinTimeFormatted !== "—" ? checkinTimeFormatted : apptTimeFormatted;

          return {
            dbId:            a.appointmentId || a.id,
            time:            displayTime,
            checkinTime:     a.checkinTime,
            appointmentTime: a.appointmentTime,
            patientName:     a.patientName || a.patient?.name || "—",
            patientId:       a.patientId || a.patient?.patientId || "—",
            appointmentId:   a.appointmentId || a.id,
            doctor:          a.doctorName || a.doctor?.name || "—",
            department:      a.department || a.doctor?.specialization || "—",
            status:          a.status || "Scheduled",
            arrived:         a.arrived,
            purpose:         a.purpose || "Consultation",
            appointmentNo:   idToNo[a.appointmentId || a.id] || a.appointmentNo,
            gender:          a.patient?.gender || "",
            age:             a.patient?.age || "",
            mobile:          a.patient?.mobileNumber || "",
            paymentStatus:   "—",
          };
        });
        setTodayRows(mapped.filter(r => {
          const st = (r.status || "").trim().toLowerCase();
          return st === "checked in" || st === "completed" || st === "ongoing" || st === "in consultation" || st === "arrived" || Boolean(r.arrived);
        }));
      }

      // 2. Fetch today's surgeries for Surgical Check-In
      const now = new Date();
      const pad = n => String(n).padStart(2, '0');
      const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

      try {
        const [surgRes, inpatRes] = await Promise.all([
          fetch("/api/admin/surgeries", { headers: getAuthHeaders() }),
          fetch("/api/inpatient", { headers: getAuthHeaders() })
        ]);

        let admittedPatientIds = new Set();
        let admittedPatientNames = new Set();
        let inpatTimeMap = {};
        if (inpatRes && inpatRes.ok) {
          const inpatData = await inpatRes.json();
          if (Array.isArray(inpatData)) {
            inpatData.forEach(ip => {
              if (ip.status !== "DISCHARGED") {
                const timeVal = ip.admissionDate || ip.createdAt || ip.updatedAt;
                if (ip.patientId) {
                  const key = String(ip.patientId).trim().toLowerCase();
                  admittedPatientIds.add(key);
                  if (timeVal) inpatTimeMap[key] = timeVal;
                }
                if (ip.patientName) {
                  const nameKey = String(ip.patientName).trim().toLowerCase();
                  admittedPatientNames.add(nameKey);
                  if (timeVal) inpatTimeMap[nameKey] = timeVal;
                }
              }
            });
          }
        }

        if (surgRes && surgRes.ok) {
          const surgData = await surgRes.json();
          const todaySurg = (Array.isArray(surgData) ? surgData : [])
            .filter(s => {
              const sDate = s.surgeryDate ? String(s.surgeryDate).split('T')[0] : '';
              const isToday = sDate === todayStr;
              if (!isToday) return false;

              const st = (s.status || '').trim().toLowerCase();
              const pid = (s.patientId || '').trim().toLowerCase();
              const pname = (s.patientName || '').trim().toLowerCase();

              // Only show in Today's Arrivals if confirmed admitted into ward or already in progress / completed
              const isAdmitted = st === 'admitted' || st === 'in ward' || st === 'in progress' || st === 'completed' ||
                                 admittedSurgeryIds.has(s.id) ||
                                 (pid && admittedPatientIds.has(pid)) ||
                                 (pname && admittedPatientNames.has(pname));
              return isAdmitted;
            })
            .map(s => {
              const docName = s.doctorName || s.surgeonName || "—";
              const cleanDoc = docName.replace(/^Dr\.\s*/i, "");
              const pid = (s.patientId || '').trim().toLowerCase();
              const pname = (s.patientName || '').trim().toLowerCase();
              
              const rawTime = admittedSurgeryTimeMap[s.id] || inpatTimeMap[pid] || inpatTimeMap[pname] || s.updatedAt || s.createdAt;
              const formattedAdmTime = rawTime ? formatDisplayTime(rawTime, rawTime) : "—";
              const displayTime = formattedAdmTime !== "—" ? formattedAdmTime : formatDisplayTime(s.startTime || s.time);

              return {
                dbId:          s.id,
                id:            s.id,
                time:          displayTime,
                patientName:   s.patientName || "—",
                patientId:     s.patientId || "—",
                appointmentId: s.patientId || `SUR-${s.id}`,
                doctor:        cleanDoc,
                doctorFullName: docName,
                department:    s.procedureName || s.primaryDiagnosis || s.otRoom || "Surgery",
                procedureName: s.procedureName || s.primaryDiagnosis || "Surgery",
                status:        (s.status || "").toLowerCase() === "scheduled" ? "Admitted" : (s.status || "Admitted"),
                surgeryDate:   s.surgeryDate,
                startTime:     s.startTime,
                endTime:       s.endTime,
                otRoom:        s.otRoom,
                isSurgery:     true,
                rawSurgery:    s
              };
            });
          setTodaySurgeryRows(todaySurg);
        }
      } catch (err) {
        console.error("Failed to fetch surgeries for today", err);
      }
    } catch (e) { console.error(e); }
    finally { setLoadingToday(false); }
  }, [admittedSurgeryIds, admittedSurgeryTimeMap]);

  useEffect(() => { 
    fetchToday(); 
    fetchRooms(); 
    
    // Auto-refresh today's arrivals every 20 seconds
    const interval = setInterval(() => {
      fetchToday();
    }, 20000);

    // Refresh when user returns to the tab
    const handleFocus = () => fetchToday();
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, [fetchToday, fetchRooms]);

  // Fetch fees when a patient is selected
  useEffect(() => {
    if (found && found.dbId) {
      const getFees = async () => {
        try {
          const res = await fetch(`/api/appointments/${found.dbId}/fees`, { headers: getAuthHeaders() });
          if (res.ok) {
            const data = await res.json();
            setFees(data);
          } else {
            setFees({ doctorFee: 0, hospitalFee: 0, total: 0 });
          }
        } catch (e) {
          console.error("Error fetching fees", e);
          setFees({ doctorFee: 0, hospitalFee: 0, total: 0 });
        }
      };
      getFees();
    }
  }, [found?.dbId]);

  // ── Verify Patient ──────────────────────────────────────────────────
  const processMatch = async (match, idToNo) => {
    let patientAge = match.patient?.age || "—";
    let patientGender = match.patient?.gender || "—";
    let patientMobile = match.patient?.mobileNumber || "—";
    
    const patId = match.patientId || match.patient?.patientId;
    if (patId && patientAge === "—") {
      try {
        const pRes = await fetch(`/api/patients/${patId}`, { headers: getAuthHeaders() });
        if (pRes.ok) {
          const pData = await pRes.json();
          patientAge = pData.age || "—";
          patientGender = pData.gender || "—";
          patientMobile = pData.mobileNumber || "—";
        }
      } catch(e) {}
    }

    setFound({
      dbId:          match.appointmentId || match.id,
      appointmentId: match.appointmentId || match.id,
      patientName:   match.patientName || match.patient?.name || "Unknown",
      patientId:     patId || "—",
      age:           patientAge,
      gender:        patientGender,
      mobile:        patientMobile,
      doctor:        match.doctorName || match.doctor?.name || "—",
      department:    match.department || match.doctor?.specialization || "—",
      date:          match.appointmentDate || "—",
      time:          match.appointmentTime || "—",
      purpose:       match.purpose || "Consultation",
      status:        match.status || "Scheduled",
      arrived:       match.arrived,
      paymentStatus: "Pending",
      appointmentNo: idToNo[match.appointmentId || match.id] || match.appointmentNo,
    });

    if (match.status === "Checked In") {
      const numericPart = String(match.appointmentId || match.id).replace(/\D/g, "");
      setTokenNo(numericPart.padStart(3, "0"));
    } else {
      setTokenNo(null);
    }
  };

  const fetchClinicalWards = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/wards", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        const inpatientWards = (Array.isArray(data) ? data : []).filter(w => {
          const cat = (w.clinicalAreaType || "").toUpperCase();
          const isCategoryMatch = cat === "INPATIENT_WARD" || (!cat && (w.name || "").toLowerCase().includes("ward"));
          const isActive = (w.status || "Active").toLowerCase() !== "inactive" && !w.isDeactivated;
          return isCategoryMatch && isActive;
        });
        setAllWards(inpatientWards);
      }
    } catch (e) {
      console.error("Failed to fetch wards", e);
    }
  }, []);

  const fetchAllBeds = useCallback(async () => {
    setLoadingBeds(true);
    try {
      const res = await fetch("/api/admin/beds", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        setAllBeds(data || []);
      }
    } catch (e) {
      console.error("Failed to fetch beds", e);
    } finally {
      setLoadingBeds(false);
    }
  }, []);

  useEffect(() => {
    fetchClinicalWards();
  }, [fetchClinicalWards]);

  const handleVerify = async () => {
    if (!searchVal.trim()) return;
    setVerifying(true);
    setFound(null);
    setMultiMatch(null);
    setSelectedSurgery(null);
    setSurgicalMatches(null);
    setNotFound(false);

    try {
      const q = searchVal.trim().toLowerCase();

      if (activeTab === 2) {
        // Surgical Check-In
        const res = await fetch(`/api/admin/surgeries?search=${encodeURIComponent(searchVal.trim())}`, { headers: getAuthHeaders() });
        let surgeriesList = [];
        if (res.ok) {
          surgeriesList = await res.json();
        } else {
          // Fallback fetch all surgeries
          const allRes = await fetch("/api/admin/surgeries", { headers: getAuthHeaders() });
          if (allRes.ok) surgeriesList = await allRes.json();
        }

        const filtered = surgeriesList.filter(s => 
          (s.patientId && s.patientId.toLowerCase().includes(q)) ||
          (s.patientName && s.patientName.toLowerCase().includes(q))
        );

        if (filtered.length > 1) {
          setSurgicalMatches(filtered);
        } else if (filtered.length === 1) {
          setSelectedSurgery(filtered[0]);
        } else if (surgeriesList.length === 1) {
          setSelectedSurgery(surgeriesList[0]);
        } else if (surgeriesList.length > 1) {
          setSurgicalMatches(surgeriesList);
        } else {
          setNotFound(true);
        }
        return;
      }

      // Appointment check-in for tab 0 & 1
      const res = await fetch("/api/appointments/all", { headers: getAuthHeaders() });
      if (!res.ok) throw new Error();
      const all = await res.json();
      const idToNo = calculateAppointmentNumbers(all);
      let matches = [];

      const now = new Date();
      const pad = n => String(n).padStart(2, '0');
      const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

      const checkinable = all.filter(a => {
        const isToday = (a.appointmentDate || "").trim() === todayStr;
        const stat = (a.status || "").trim().toLowerCase();
        const isValidStatus = stat === "scheduled" || stat === "confirmed";
        return isToday && isValidStatus;
      });

      if (activeTab === 0) {
        matches = checkinable.filter(a => {
          const pid = ((a.patientId || a.patient?.patientId || "") + "").toLowerCase().trim();
          const pname = ((a.patientName || a.patient?.name || "") + "").toLowerCase().trim();
          return pid === q || pname === q || pid.includes(q) || pname.includes(q);
        });
      } else if (activeTab === 1) {
        matches = checkinable.filter(a => String(a.appointmentId || a.id).toLowerCase().trim() === q);
      }

      if (matches.length > 1) {
        setMultiMatch({ matches, idToNo });
      } else if (matches.length === 1) {
        await processMatch(matches[0], idToNo);
      } else {
        setNotFound(true);
      }
    } catch { setNotFound(true); }
    finally { setVerifying(false); }
  };

  const handleOpenWardModal = () => {
    if (!selectedSurgery) return;
    setSelectedWard(null);
    setSelectedBed(null);
    fetchClinicalWards();
    fetchAllBeds();
    setShowWardModal(true);
  };

  const handleSelectWard = (w) => {
    setSelectedWard(w);
    setSelectedBed(null);
  };

  const availableRooms = (allBeds || []).filter(b => {
    if (!selectedWard) return false;
    const wName = (selectedWard.name || "").trim().toLowerCase();
    const bUnit = (b.wardUnit || "").trim().toLowerCase();
    const isWardMatch = bUnit === wName || (b.wardId && selectedWard.id && String(b.wardId) === String(selectedWard.id));
    const isCatInpatient = (b.roomCategory || "").trim().toLowerCase() === "inpatient";
    const isAvail = (b.status || "").trim().toLowerCase() === "available";
    return isWardMatch && isCatInpatient && isAvail;
  });

  const handleConfirmAdmission = async () => {
    if (!selectedSurgery || !selectedWard || !selectedBed) {
      Swal.fire("Select Ward & Room", "Please select a ward and an available room for admission.", "warning");
      return;
    }
    setAdmittingWard(true);
    try {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      const formattedAdmissionDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

      const payload = {
        patientId: selectedSurgery.patientId,
        patientName: selectedSurgery.patientName,
        doctorId: selectedSurgery.doctorId || "HMS-DOC-001",
        doctorName: selectedSurgery.doctorName || selectedSurgery.surgeonName || "Dr. Assigned",
        ward: selectedWard.name,
        bed: String(selectedBed.bedNumber),
        diagnosis: selectedSurgery.procedureName || selectedSurgery.primaryDiagnosis || "Surgery Admission",
        admissionDate: formattedAdmissionDate,
        status: "In Ward"
      };

      const res = await fetch("/api/doctor/inpatients/admit", {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        setAdmittedSurgeryIds(prev => new Set(prev).add(selectedSurgery.id));
        setAdmittedSurgeryTimeMap(prev => ({ ...prev, [selectedSurgery.id]: nowTime }));
        
        // Also update surgery status in backend
        try {
          await fetch(`/api/admin/surgeries/${selectedSurgery.id}`, {
            method: "PUT",
            headers: {
              ...getAuthHeaders(),
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              ...(selectedSurgery.rawSurgery || selectedSurgery),
              status: "Admitted"
            })
          });
        } catch (e) {
          console.error("Failed to update surgery status to Admitted", e);
        }

        setSelectedSurgery(prev => prev ? { ...prev, status: "Admitted" } : null);
        setShowWardModal(false);
        await fetchToday();

        Swal.fire({
          title: "Admission Successful!",
          html: `Patient <b>${selectedSurgery.patientName}</b> has been admitted to <b>${selectedWard.name}</b> (Room #${selectedBed.bedNumber}) and added to Today's Arrivals.`,
          icon: "success"
        });
      } else {
        Swal.fire("Error", "Failed to admit patient to ward.", "error");
      }
    } catch (err) {
      console.error("Admission error", err);
      Swal.fire("Error", "Network error during admission.", "error");
    } finally {
      setAdmittingWard(false);
    }
  };


  // ── Mark Check-In ───────────────────────────────────────────────────
  const handleCheckIn = async () => {
    if (!found) return;
    setCheckingIn(true);
    try {
      const res = await fetch(`/api/appointments/${found.dbId}/checkin?method=${paymentMethod}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const numericPart = String(found.dbId).replace(/\D/g, '');
        const token = numericPart.padStart(3, "0");
        const now = new Date();
        const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        setTokenNo(token);
        setFound(prev => ({ ...prev, status: "Checked In" }));
        
        // Immediately add/update today's arrivals with check-in time
        setTodayRows(prev => {
          const exists = prev.find(r => String(r.dbId) === String(found.dbId));
          if (exists) {
            return prev.map(r => String(r.dbId) === String(found.dbId) ? { ...r, status: "Checked In", time: nowTime, checkinTime: nowTime } : r);
          } else {
            return [{ ...found, status: "Checked In", time: nowTime, checkinTime: nowTime }, ...prev];
          }
        });



        fetchToday();
        Swal.fire({ title: "Check-In Successful!", text: `Token: ${token}`, icon: "success", timer: 2000, showConfirmButton: false });
      } else {
        Swal.fire({ title: "Error", text: "Check-in failed", icon: "error" });
      }
    } catch { Swal.fire({ title: "Error", text: "Network error", icon: "error" }); }
    finally { setCheckingIn(false); }
  };

  // ── Undo Check-In ───────────────────────────────────────────────────
  const handleUndoCheckIn = async () => {
    if (!found) return;
    setIsUndoing(true);
    try {
      const res = await fetch(`/api/appointments/${found.dbId}/undo-checkin`, {
        method: "PATCH",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setTokenNo(null);
        setFound(prev => ({ ...prev, status: "Scheduled", paymentStatus: "Paid" }));
        fetchToday();
        Swal.fire({ title: "Check-In Reverted", text: "Patient check-in status reverted to Scheduled.", icon: "success", timer: 1800, showConfirmButton: false });
      } else {
        const res2 = await fetch(`/api/appointments/${found.dbId}/status`, {
          method: "PATCH",
          headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({ status: "Scheduled" })
        });
        if (res2.ok) {
          setTokenNo(null);
          setFound(prev => ({ ...prev, status: "Scheduled", paymentStatus: "Paid" }));
          fetchToday();
          Swal.fire({ title: "Check-In Reverted", text: "Patient check-in status reverted.", icon: "success", timer: 1800, showConfirmButton: false });
        } else {
          Swal.fire({ title: "Error", text: "Failed to undo check-in", icon: "error" });
        }
      }
    } catch {
      Swal.fire({ title: "Error", text: "Network error", icon: "error" });
    } finally {
      setIsUndoing(false);
    }
  };

  // ── Print Token (2-Sided PDF) ───────────────────────────────────────
  const handlePrintInvoice = () => {
    if (!found) return;
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Header
    if (hospitalLogo) {
      try { doc.addImage(hospitalLogo, 'PNG', 14, 15, 30, 30); } catch(e){}
    }
    doc.setFontSize(22);
    doc.setTextColor(30, 58, 138);
    doc.text("Healing Nest Care", 50, 25);
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text("123 Health Avenue, Medical District", 50, 32);
    doc.text("Phone: +1 234 567 8900 | Email: contact@healingnest.com", 50, 38);
    
    // Invoice Title
    doc.setFontSize(16);
    doc.setTextColor(15, 23, 42);
    doc.text("PAYMENT INVOICE", pageWidth - 14, 25, { align: 'right' });
    doc.setFontSize(10);
    doc.text(`Date: ${found.date}`, pageWidth - 14, 32, { align: 'right' });
    
    // Large Appointment Number
    doc.setFontSize(18);
    doc.setTextColor(30, 58, 138); // Blue color for emphasis
    doc.text(`Apt No: ${found.appointmentNo || found.dbId}`, pageWidth - 14, 42, { align: 'right' });
    
    doc.line(14, 50, pageWidth - 14, 50);
    
    // Patient Details
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("Billed To:", 14, 60);
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Patient Name: ${found.patientName}`, 14, 66);
    doc.text(`Patient ID: ${found.patientId}`, 14, 72);    
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("Appointment Details:", pageWidth / 2, 60);
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Doctor: Dr. ${found.doctor}`, pageWidth / 2, 66);
    doc.text(`Department: ${found.department}`, pageWidth / 2, 72);
    doc.text(`Time: ${found.time}`, pageWidth / 2, 78);
    
    // Payment Details Table
    doc.autoTable({
      startY: 90,
      head: [['Description', 'Amount (Rs.)']],
      body: [
        ['Doctor Consultation Fee', fees.doctorFee.toFixed(2)],
        ['Hospital Service Fee', fees.hospitalFee.toFixed(2)],
      ],
      foot: [['Total Amount', fees.total.toFixed(2)]],
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138] },
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42] }
    });
    
    // Footer details
    const finalY = doc.lastAutoTable.finalY + 20;
    doc.setFontSize(10);
    doc.text(`Payment Method: ${paymentMethod}`, 14, finalY);
    doc.text(`Payment Status: ${found.paymentStatus === 'Paid' ? 'PAID' : 'PENDING'}`, 14, finalY + 6);
    
    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184);
    doc.text("Thank you for choosing Healing Nest Care.", pageWidth / 2, 280, { align: 'center' });
    
    doc.save(`Invoice_${found.patientName}_${found.dbId}.pdf`);
  };


  // ── Filter Today's Arrivals by Patient Name Only ────────────────────
  const currentArrivalRows = activeTab === 2 ? todaySurgeryRows : todayRows;

  const filteredTodayRows = useMemo(() => {
    if (!arrivalsSearchQuery.trim()) return currentArrivalRows;
    const query = arrivalsSearchQuery.toLowerCase().trim();
    return currentArrivalRows.filter(r => (r.patientName || "").toLowerCase().includes(query) || (r.patientId || "").toLowerCase().includes(query));
  }, [currentArrivalRows, arrivalsSearchQuery]);

  // ── Pagination ──────────────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filteredTodayRows.length / pageSize));
  const pageRows   = filteredTodayRows.slice((page - 1) * pageSize, page * pageSize);

  const isAdmissionTimePassed = (surgery) => {
    if (!surgery || !surgery.surgeryDate) return false;
    try {
      const dateStr = typeof surgery.surgeryDate === 'string' ? surgery.surgeryDate.split('T')[0] : '';
      if (!dateStr) return false;

      let timeStr = surgery.startTime || "00:00:00";
      if (timeStr.includes("AM") || timeStr.includes("PM")) {
        const [t, modifier] = timeStr.split(" ");
        let [hours, minutes] = t.split(":");
        if (hours === "12") hours = "00";
        if (modifier && modifier.toUpperCase() === "PM") hours = parseInt(hours, 10) + 12;
        timeStr = `${String(hours).padStart(2, '0')}:${minutes || '00'}:00`;
      }
      const parts = timeStr.split(":");
      const hh = parts[0]?.padStart(2, '0') || '00';
      const mm = parts[1]?.padStart(2, '0') || '00';
      const ss = parts[2]?.padStart(2, '0') || '00';

      const scheduledDateTime = new Date(`${dateStr}T${hh}:${mm}:${ss}`);
      const now = new Date();
      return scheduledDateTime < now;
    } catch (e) {
      console.error("Failed to check if admission time has passed:", e);
      return false;
    }
  };

  const getStatusStyle = (status, arrived) => {
    const s = (status || "").trim().toLowerCase();
    for (const [key, val] of Object.entries(STATUS_STYLE)) {
      if (key.toLowerCase() === s) {
        return val;
      }
    }
    if (arrived) return STATUS_STYLE["Arrived"];
    return { bg: "#F3F4F6", color: "#6B7280", label: (status || "—").toUpperCase() };
  };

  return (
    <div className="ci-page">

      {/* ── Header ── */}
      <div className="ci-header">
        <div className="ci-header-left">
          {/* Breadcrumbs - Only shown when coming from Appointment Management */}
          {location.state?.source === 'Appointment Management' && (
            <div className="flex items-center gap-2 text-[12px] text-gray-500 mb-2 font-['Poppins',sans-serif] font-medium">
              <span 
                className="cursor-pointer hover:text-[#061E8A]" 
                onClick={() => navigate("/receptionist/appointments")}
              >
                Appointment Management
              </span>
              <span className="text-gray-300 mx-1">›</span>
              <span className="text-gray-400">Patient Check-In</span>
            </div>
          )}
          <h1 className="ci-title">Patient Check-In</h1>
          <p className="ci-subtitle">Verify patient arrivals and issue queue tokens for their appointments.</p>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="ci-body">

        {/* ── LEFT COLUMN ── */}
        <div className="ci-left">

          {/* Find Appointment / Patient */}
          <div className="ci-card">
            <h2 className="ci-card-title">Find Appointment / Patient</h2>
            <p className="ci-card-sub">Search by Appointment ID, Patient ID or scan QR / Barcode.</p>

            {/* Tabs */}
            <div className="ci-tabs">
              {TABS.map((t, i) => (
                <button
                  key={i}
                  className={`ci-tab ${activeTab === i ? "ci-tab-active" : ""}`}
                  onClick={() => { 
                    setActiveTab(i); 
                    setFound(null); 
                    setNotFound(false); 
                    setMultiMatch(null); 
                    setSelectedSurgery(null); 
                    setSurgicalMatches(null); 
                    setSearchVal(""); 
                    setArrivalsSearchQuery("");
                    setPage(1);
                  }}
                >
                  {i === 0 && <User size={14} />}
                  {i === 1 && <Calendar size={14} />}
                  {i === 2 && <Building2 size={14} />}
                  {t}
                </button>
              ))}
            </div>

            {/* Search Row */}
            <div className="ci-search-row">
              <div className="ci-search-wrap" ref={searchWrapRef} style={{ position: "relative" }}>
                <input
                  className="ci-search-input"
                  placeholder={
                    activeTab === 0 ? "e.g. HMS121" :
                    activeTab === 1 ? "e.g. API303" :
                    "Search Patient ID or Patient Name for Surgery"
                  }
                  value={searchVal}
                  onChange={e => handleSearchInputChange(e.target.value)}
                  onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                  onKeyDown={e => {
                    if (e.key === "Enter") {
                      setShowSuggestions(false);
                      handleVerify();
                    }
                  }}
                />

                {/* Live Suggestions Dropdown (Max 5 items) */}
                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute left-0 top-[110%] w-full bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden divide-y divide-slate-100 animate-in fade-in zoom-in-95 duration-150">
                    <div className="bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-500 flex justify-between items-center">
                      <span>Matching Patients (Top {suggestions.length})</span>
                    </div>
                    {suggestions.map((item, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          setShowSuggestions(false);
                          setFound(null);
                          setMultiMatch(null);
                          setSelectedSurgery(null);
                          setSurgicalMatches(null);
                          setFees({ doctorFee: 0, hospitalFee: 0, total: 0 });

                          if (activeTab === 0) {
                            setSearchVal(item.patientId || item.patient?.patientId || item.patientName || item.patient?.name || "");
                          } else if (activeTab === 1) {
                            setSearchVal(String(item.appointmentId || item.id || ""));
                          } else if (activeTab === 2) {
                            setSearchVal(item.patientId || item.patientName || "");
                          }
                        }}
                        className="p-3 hover:bg-indigo-50/80 transition-colors cursor-pointer flex items-center justify-between group"
                      >
                        <div>
                          <div className="text-xs font-medium text-slate-800 group-hover:text-[#061E8A]">
                            {item.patientName} <span className="text-slate-400 font-normal">({item.patientId})</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 font-normal">
                            {activeTab === 2 
                              ? `${item.procedureName || 'Surgery'} • ${item.surgeryDate || ''}`
                              : `Dr. ${item.doctorName || item.doctor?.name || ''} • ${item.appointmentDate || ''}`
                            }
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <button className="ci-verify-btn" onClick={() => { setShowSuggestions(false); handleVerify(); }} disabled={verifying || !searchVal.trim()}>
                {verifying && <RefreshCw size={15} className="ci-spin mr-2" />}
                {verifying ? "Verifying..." : "Verify Patient"}
              </button>
            </div>

            {/* Not found */}
            {notFound && (
              <div className="ci-not-found">
                <AlertCircle size={16} />
                No appointment or surgery record found for this search. Please check the ID and try again.
              </div>
            )}

            {/* Multiple Matches */}
            {multiMatch && multiMatch.matches && multiMatch.matches.length > 1 && (
              <div className="mt-4 border border-[#E2E8F0] rounded-xl overflow-hidden bg-white shadow-sm">
                <div className="bg-[#F8FAFC] px-4 py-3 border-b border-[#E2E8F0] font-semibold text-[#0F172A] flex items-center gap-2">
                  <Users size={16} className="text-[#061E8A]" />
                  Multiple Appointments Found ({multiMatch.matches.length})
                </div>
                <div className="divide-y divide-[#E2E8F0] max-h-[300px] overflow-y-auto">
                  {multiMatch.matches.map((m, idx) => (
                    <div key={idx} className="p-4 flex items-center justify-between hover:bg-[#F8FAFC] transition">
                      <div>
                        <div className="font-bold text-[#0F172A] text-[14px]">Dr. {m.doctorName || m.doctor?.name}</div>
                        <div className="text-[12px] text-[#64748B] mt-0.5">
                          {m.appointmentDate} at {m.appointmentTime} &bull; {m.department || m.doctor?.specialization}
                        </div>
                        <div className="text-[11px] font-semibold text-[#061E8A] mt-1 bg-[#F0F4FF] px-2 py-0.5 rounded-full inline-block border border-blue-100">
                          {m.status || "Scheduled"}
                        </div>
                      </div>
                      <button 
                        onClick={() => {
                          processMatch(m, multiMatch.idToNo);
                          setMultiMatch(null);
                        }}
                        className="px-4 py-2 bg-[#061E8A] hover:bg-[#04155f] text-white text-[13px] font-semibold rounded-lg transition shadow-sm cursor-pointer"
                      >
                        Select
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Surgical Matches */}
            {surgicalMatches && surgicalMatches.length > 1 && (
              <div className="mt-4 border border-[#E2E8F0] rounded-xl overflow-hidden bg-white shadow-sm">
                <div className="bg-[#F8FAFC] px-4 py-3 border-b border-[#E2E8F0] font-semibold text-[#0F172A] flex items-center gap-2">
                  <Users size={16} className="text-[#061E8A]" />
                  Multiple Scheduled Surgeries Found ({surgicalMatches.length})
                </div>
                <div className="divide-y divide-[#E2E8F0] max-h-[300px] overflow-y-auto">
                  {surgicalMatches.map((s, idx) => (
                    <div key={idx} className="p-4 flex items-center justify-between hover:bg-[#F8FAFC] transition">
                      <div>
                        <div className="font-bold text-[#0F172A] text-[14px]">{s.patientName} ({s.patientId})</div>
                        <div className="text-[12px] text-[#64748B] mt-0.5">
                          {s.procedureName} &bull; Surgeon: {s.doctorName || s.surgeonName || "Dr. Assigned"} &bull; {s.otRoom}
                        </div>
                        <div className="text-[11px] font-semibold text-[#061E8A] mt-1 bg-[#F0F4FF] px-2 py-0.5 rounded-full inline-block border border-blue-100">
                          {s.surgeryDate} at {s.startTime}
                        </div>
                      </div>
                      <button 
                        onClick={() => {
                          setSelectedSurgery(s);
                          setSurgicalMatches(null);
                        }}
                        className="px-4 py-2 bg-[#061E8A] hover:bg-[#04155f] text-white text-[13px] font-semibold rounded-lg transition shadow-sm cursor-pointer"
                      >
                        Select Surgery
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* Surgical Check-In Details Card */}
          {activeTab === 2 && selectedSurgery && (
            <div className="ci-card ci-verify-card">
              <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <BadgeCheck size={20} className="text-[#061E8A]" />
                  <span className="ci-section-label" style={{ margin: 0, textTransform: 'none' }}>Surgical Check-In Details</span>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                  (selectedSurgery.status || "").toLowerCase() === "admitted" ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
                }`}>
                  {(selectedSurgery.status || "").toLowerCase() === "admitted" ? "ADMITTED" : (selectedSurgery.status || "SCHEDULED")}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100 mb-6">
                <div>
                  <p className="text-[11px] font-normal text-slate-500">Patient Name</p>
                  <h3 className="text-xs font-medium text-[#061E8A] mt-0.5">{selectedSurgery.patientName}</h3>
                </div>

                <div>
                  <p className="text-[11px] font-normal text-slate-500">Patient ID</p>
                  <p className="text-xs font-medium text-slate-700 mt-0.5">{selectedSurgery.patientId}</p>
                </div>

                <div>
                  <p className="text-[11px] font-normal text-slate-500">Procedure / Surgery Name</p>
                  <h4 className="text-xs font-medium text-slate-700 mt-0.5">{selectedSurgery.procedureName}</h4>
                </div>

                <div>
                  <p className="text-[11px] font-normal text-slate-500">Surgeon Name</p>
                  <p className="text-xs font-medium text-indigo-700 mt-0.5">{selectedSurgery.doctorName || selectedSurgery.surgeonName || "Dr. Assigned"}</p>
                </div>

                <div>
                  <p className="text-[11px] font-normal text-slate-500">Date & Time</p>
                  <p className="text-xs font-medium text-slate-700 mt-0.5">{selectedSurgery.surgeryDate} &bull; {selectedSurgery.startTime} - {selectedSurgery.endTime}</p>
                </div>

                <div>
                  <p className="text-[11px] font-normal text-slate-500">Primary Diagnosis</p>
                  <p className="text-xs font-medium text-slate-700 mt-0.5">
                    {selectedSurgery.primaryDiagnosis && selectedSurgery.primaryDiagnosis !== "N/A" && selectedSurgery.primaryDiagnosis !== "null" ? selectedSurgery.primaryDiagnosis : "-"}
                  </p>
                </div>
              </div>

              {/* Admit to Ward Button or Admitted Badge or Time Expired Notice */}
              <div className="flex justify-end pt-3 border-t border-gray-100">
                {admittedSurgeryIds.has(selectedSurgery.id) || (selectedSurgery.status || "").toLowerCase() === "admitted" ? (
                  <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 px-4 py-2 rounded-xl text-xs font-medium">
                    <CheckCircle2 size={16} className="text-emerald-600" />
                    Patient Admitted to Ward
                  </div>
                ) : isAdmissionTimePassed(selectedSurgery) ? (
                  <div className="flex items-center gap-2.5 bg-amber-50 text-amber-900 border border-amber-200 px-4 py-2.5 rounded-xl text-xs font-medium shadow-2xs">
                    <AlertCircle size={17} className="text-amber-600 flex-shrink-0" />
                    <span>Cannot admit to ward. Please consult the doctor again.</span>
                  </div>
                ) : (
                  <button
                    onClick={handleOpenWardModal}
                    className="flex items-center gap-2 bg-[#061E8A] hover:bg-[#04155f] text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md transition-all cursor-pointer"
                  >
                    <Building2 size={18} />
                    Admit to Ward
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Current Appointment Verification */}
          {found && (
            <div className="ci-card ci-verify-card" ref={verifyCardRef}>
              <p className="ci-section-label">CURRENT APPOINTMENT VERIFICATION</p>
              <div className="ci-patient-row">
                {/* Left Block: Patient Info */}
                <div className="ci-patient-left">
                  {/* Patient Info */}
                  <div className="ci-patient-info">
                    <h3 className="ci-patient-name">{found.patientName}</h3>
                    <span
                      className="ci-status-badge"
                      style={{
                        background: getStatusStyle(found.status, found.arrived).bg,
                        color: getStatusStyle(found.status, found.arrived).color,
                        fontFamily: "'Poppins', sans-serif",
                        fontWeight: 700,
                        fontSize: '10px',
                        lineHeight: '15px',
                        letterSpacing: '0px',
                        textTransform: 'uppercase',
                      }}
                    >
                      {getStatusStyle(found.status, found.arrived).label}
                    </span>
                    <p className="ci-patient-meta">
                      Patient ID: {found.patientId} &nbsp;|&nbsp; {found.age} Y &nbsp;|&nbsp; {found.gender}
                    </p>
                    <p className="ci-patient-meta">📞 {found.mobile}</p>
                  </div>
                </div>

                {/* Detail Grid */}
                <div className="ci-detail-grid">
                  <div className="ci-detail-item">
                    <BadgeCheck size={16} className="ci-detail-icon" />
                    <div className="ci-detail-text">
                      <span className="ci-detail-label">APPOINTMENT NO</span>
                      <span className="ci-detail-val">{(found.appointmentNo || found.appointmentId)?.toString().replace('#', '')}</span>
                    </div>
                  </div>
                  <div className="ci-detail-item">
                    <User size={16} className="ci-detail-icon" />
                    <div className="ci-detail-text">
                      <span className="ci-detail-label">DOCTOR</span>
                      <span className="ci-detail-val">Dr. {found.doctor}</span>
                    </div>
                  </div>
                  <div className="ci-detail-item">
                    <Calendar size={16} className="ci-detail-icon" />
                    <div className="ci-detail-text">
                      <span className="ci-detail-label">DATE &amp; TIME</span>
                      <span className="ci-detail-val">{found.date}, {found.time}</span>
                    </div>
                  </div>
                  <div className="ci-detail-item">
                    <Users size={16} className="ci-detail-icon" />
                    <div className="ci-detail-text">
                      <span className="ci-detail-label">DEPARTMENT</span>
                      <span className="ci-detail-val">{found.department || "N/A"}</span>
                    </div>
                  </div>
                  <div className="ci-detail-item">
                    <FileText size={16} className="ci-detail-icon" />
                    <div className="ci-detail-text">
                      <span className="ci-detail-label">PURPOSE</span>
                      <span className="ci-detail-val">{found.purpose}</span>
                    </div>
                  </div>
                  <div className="ci-detail-item">
                    <Building2 size={16} className="ci-detail-icon" />
                    <div className="ci-detail-text">
                      <span className="ci-detail-label">ASSIGNED ROOM</span>
                      <span className="ci-detail-val">{rooms.find(r => r.assignedDoctor === found.doctor)?.roomNumber || "Room N/A"}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="ci-verify-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {(found.status || "").trim().toLowerCase() === "checked in" && (
                  <button
                    type="button"
                    title="Undo Check-In"
                    onClick={handleUndoCheckIn}
                    disabled={isUndoing}
                    className="flex items-center justify-center bg-white hover:bg-slate-50 text-slate-700 transition cursor-pointer border border-slate-300 shadow-sm disabled:opacity-50"
                    style={{ width: '38px', height: '38px', borderRadius: '8px', flexShrink: 0 }}
                  >
                    <RotateCcw size={16} className={isUndoing ? "animate-spin text-[#061E8A]" : "text-slate-600"} />
                  </button>
                )}
                {(() => {
                  const stLower = (found.status || "").trim().toLowerCase();
                  const isCheckedInOrDone = stLower === "checked in" || stLower === "completed";
                  return (
                    <button
                      className="ci-checkin-btn flex items-center justify-center gap-2"
                      onClick={handleCheckIn}
                      disabled={checkingIn || isUndoing || isCheckedInOrDone || found.paymentStatus !== "Paid"}
                      style={{ opacity: (checkingIn || isUndoing || isCheckedInOrDone || found.paymentStatus !== "Paid") ? 0.6 : 1, cursor: (checkingIn || isUndoing || isCheckedInOrDone || found.paymentStatus !== "Paid") ? "not-allowed" : "pointer" }}
                    >
                      <CheckCircle2 size={15} />
                      {stLower === "completed"
                        ? "Completed"
                        : stLower === "checked in"
                        ? "Already Checked In" 
                        : found.paymentStatus !== "Paid"
                        ? "Payment Pending"
                        : checkingIn 
                        ? "Processing..." 
                        : "Mark Check-In"}
                    </button>
                  );
                })()}
              </div>
            </div>
          )}

          {/* Today's Arrivals */}
          <div className="ci-card" style={{ padding: 0, overflow: "hidden" }}>
            <div className="ci-arrivals-header" style={{ padding: "14px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", borderBottom: "1px solid #F1F5F9" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h2 className="ci-card-title" style={{ margin: 0 }}>Today's Arrivals</h2>
                <span style={{ fontSize: "11px", fontWeight: "700", background: "rgba(6, 30, 138, 0.08)", color: "#061E8A", padding: "2px 8px", borderRadius: "12px" }}>
                  {filteredTodayRows.length}
                </span>
              </div>

              {/* Search Bar: Patient Name only */}
              <div style={{ position: "relative", width: "240px" }}>
                <Search size={14} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "#94A3B8", pointerEvents: "none" }} />
                <input
                  type="text"
                  placeholder="Search by Patient Name..."
                  value={arrivalsSearchQuery}
                  onChange={(e) => {
                    setArrivalsSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  style={{
                    width: "100%",
                    height: "34px",
                    paddingLeft: "32px",
                    paddingRight: arrivalsSearchQuery ? "28px" : "10px",
                    fontSize: "12px",
                    fontFamily: "'Poppins', sans-serif",
                    color: "#0F172A",
                    background: "#F8FAFC",
                    border: "1px solid #CBD5E1",
                    borderRadius: "8px",
                    outline: "none",
                    transition: "all 0.2s"
                  }}
                  className="focus:border-[#061E8A] focus:bg-white"
                />
                {arrivalsSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setArrivalsSearchQuery("");
                      setPage(1);
                    }}
                    style={{
                      position: "absolute",
                      right: "8px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      color: "#94A3B8",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      padding: "2px"
                    }}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            <div className="ci-table-wrap">
              <table className="ci-table">
                <thead>
                  <tr>
                    {(activeTab === 2 
                      ? ["TIME","PATIENT NAME","PATIENT ID","DOCTOR","PROCEDURE"]
                      : ["TIME","PATIENT NAME","APPOINTMENT ID","DOCTOR","DEPARTMENT"]
                    ).map(h => (
                      <th key={h} className="ci-th">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loadingToday ? (
                    <tr><td colSpan={5} className="ci-empty">Loading...</td></tr>
                  ) : pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="ci-empty">
                        {activeTab === 2 
                          ? (arrivalsSearchQuery ? `No surgical arrivals matching "${arrivalsSearchQuery}".` : "No surgical arrivals today.")
                          : (arrivalsSearchQuery ? `No arrivals matching "${arrivalsSearchQuery}".` : "No arrivals today.")}
                      </td>
                    </tr>
                  ) : pageRows.map((r, i) => {
                    const st = getStatusStyle(r.status, r.arrived);
                    return (
                      <tr key={i} className="ci-tr" onClick={() => {
                        if (activeTab === 2) {
                          setSelectedSurgery(r.rawSurgery || r);
                          setSearchVal(r.patientId || r.patientName);
                          setFound(null);
                          setMultiMatch(null);
                          setSurgicalMatches(null);
                          setNotFound(false);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        } else {
                          setFound({
                            dbId: r.dbId, appointmentId: r.appointmentId,
                            patientName: r.patientName, patientId: r.patientId,
                            age: r.age, gender: r.gender, mobile: r.mobile,
                            doctor: r.doctor, department: r.department,
                            date: r.time ? today.toISOString().slice(0,10) : "—",
                            time: r.time, purpose: r.purpose, status: r.status,
                            arrived: r.arrived,
                            paymentStatus: ["checked in", "completed"].includes((r.status || "").toLowerCase()) ? "Paid" : "Pending",
                            appointmentNo: r.appointmentNo,
                          });
                        }
                      }}>
                        <td className="ci-td">{r.time}</td>
                        <td className="ci-td ci-td-bold">{r.patientName}</td>
                        <td className="ci-td">{activeTab === 2 ? r.patientId : r.appointmentId}</td>
                        <td className="ci-td">Dr. {r.doctor}</td>
                        <td className="ci-td">{activeTab === 2 ? r.procedureName : r.department}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={filteredTodayRows.length}
              rowsPerPage={pageSize}
              onPageChange={(p) => setPage(p)}
              onRowsPerPageChange={(size) => { setPageSize(size); setPage(1); }}
              rowsPerPageOptions={[5, 10, 20, 50]}
              itemLabel={activeTab === 2 ? "SURGICAL ARRIVALS" : "ARRIVALS"}
              className="border-t border-slate-100"
            />
          </div>
        </div>

        {/* ── RIGHT COLUMN ── */}
        <div className="ci-right">

          {/* Queue Token */}
          <div className="ci-card ci-token-card" ref={tokenCardRef} style={{ display: "flex", flexDirection: "column" }}>
            <h3 className="ci-right-title" style={{ marginBottom: '20px' }}>Payment Details</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '40px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', fontSize: '14px' }}>
                <span>Doctor Fee</span>
                <span style={{ fontWeight: '500', color: '#0F172A' }}>Rs. {fees.doctorFee.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', fontSize: '14px' }}>
                <span>Hospital Fee</span>
                <span style={{ fontWeight: '500', color: '#0F172A' }}>Rs. {fees.hospitalFee.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0F172A', fontSize: '16px', fontWeight: 'bold', borderTop: '1px dashed #CBD5E1', paddingTop: '12px', marginTop: '4px' }}>
                <span>Total Amount</span>
                <span style={{ color: '#1E3A8A' }}>Rs. {fees.total.toFixed(2)}</span>
              </div>
            </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#64748B', marginBottom: '8px', textTransform: 'uppercase' }}>Payment Method</label>
                <select 
                  value={paymentMethod} 
                  onChange={e => setPaymentMethod(e.target.value)}
                  disabled={["checked in", "completed"].includes((found?.status || "").toLowerCase())}
                  style={{ width: '100%', padding: '10px 12px', paddingRight: '36px', borderRadius: '8px', border: '1px solid #E2E8F0', outline: 'none', color: '#0F172A', fontSize: '14px', backgroundColor: ["checked in", "completed"].includes((found?.status || "").toLowerCase()) ? '#F8FAFC' : 'white', cursor: ["checked in", "completed"].includes((found?.status || "").toLowerCase()) ? 'not-allowed' : 'pointer', WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none', backgroundImage: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 16px center', backgroundSize: '10px auto' }}
                >
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                </select>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#64748B', marginBottom: '8px', textTransform: 'uppercase' }}>Payment Status</label>
                <select 
                  value={found?.paymentStatus || "Pending"} 
                  onChange={e => setFound({ ...found, paymentStatus: e.target.value })}
                  disabled={["checked in", "completed"].includes((found?.status || "").toLowerCase())}
                  style={{ width: '100%', padding: '10px 12px', paddingRight: '36px', borderRadius: '8px', border: '1px solid #E2E8F0', outline: 'none', color: '#0F172A', fontSize: '14px', backgroundColor: ["checked in", "completed"].includes((found?.status || "").toLowerCase()) ? '#F8FAFC' : 'white', cursor: ["checked in", "completed"].includes((found?.status || "").toLowerCase()) ? 'not-allowed' : 'pointer', WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none', backgroundImage: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 16px center', backgroundSize: '10px auto' }}
                >
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>

            <p style={{ fontSize: '12px', color: '#64748B', lineHeight: '1.5', marginBottom: '24px', textAlign: 'center' }}>
              Please ensure the payment is collected via the selected method before completing the check-in process. You can print the invoice below.
            </p>

            <button
              className="ci-print-btn"
              disabled={!found || (found?.paymentStatus || "").toLowerCase() !== "paid"}
              onClick={handlePrintInvoice}
              style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              <FileDown size={16} /> Print Invoice
            </button>
          </div>


          {/* Check-In Tips */}
          <div className="ci-card ci-tips-card">
            <div className="ci-tips-header">
              <span className="ci-tips-icon">💡</span>
              <p className="ci-tips-title">CHECK-IN TIPS</p>
            </div>
            {[
              "Verify patient details before check-in.",
              "Ensure payment is completed, if required.",
              "Issue payment invoice and inform patient.",
            ].map((tip, i) => (
              <div key={i} className="ci-tip-row">
                <CheckCircle2 size={16} className="ci-tip-check" />
                <p className="ci-tip-text">{tip}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Ward & Available Inpatient Room Selection Modal */}
      {showWardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-4">
              <div>
                <h3 className="text-base font-semibold text-[#061E8A]">Select Ward & Room for Inpatient Admission</h3>
                <p className="text-xs text-gray-500 mt-0.5 font-normal">Choose General Ward and select an available inpatient room</p>
              </div>
              <button 
                onClick={() => setShowWardModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-full text-base font-semibold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-1">
              {/* Step 1: Select General Ward */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                    1. Select General Ward
                  </label>
                  {selectedWard && (
                    <span className="text-[11px] font-semibold text-[#061E8A] bg-blue-50 px-2 py-0.5 rounded-md">
                      Selected: {selectedWard.name}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {allWards.length === 0 ? (
                    <p className="text-center col-span-2 py-4 text-xs text-gray-400 italic font-normal">No inpatient wards found.</p>
                  ) : (
                    allWards.map(w => {
                      const isSelected = selectedWard?.id === w.id;
                      return (
                        <div
                          key={w.id}
                          onClick={() => handleSelectWard(w)}
                          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                            isSelected 
                              ? "bg-indigo-50/70 border-2 border-[#061E8A] shadow-sm" 
                              : "bg-white border-gray-200 hover:border-indigo-200 hover:bg-slate-50"
                          }`}
                        >
                          <div>
                            <div className="font-semibold text-xs text-slate-800">{w.name}</div>
                            <div className="text-[11px] text-gray-500 font-normal">
                              {w.departmentName ? `Dept: ${w.departmentName}` : `Code: ${w.wardCode || 'N/A'}`} &bull; Floor: {w.floor || '1'}
                            </div>
                            <div className="text-[10px] font-medium text-[#061E8A] mt-0.5">
                              Category: {w.category || 'General'}
                            </div>
                          </div>
                          <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected ? "border-[#061E8A] bg-[#061E8A] text-white" : "border-gray-300"
                          }`}>
                            {isSelected && <span className="text-[10px]">✓</span>}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Step 2: Select Available Inpatient Room */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                    2. Select Available Inpatient Room
                  </label>
                  {selectedBed && (
                    <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      Selected: Room #{selectedBed.bedNumber}
                    </span>
                  )}
                </div>
                {!selectedWard ? (
                  <div className="p-4 rounded-xl border border-dashed border-gray-200 text-center text-xs text-gray-400 bg-gray-50/80">
                    Please choose a General Ward above to view its available rooms.
                  </div>
                ) : loadingBeds ? (
                  <div className="p-4 rounded-xl border border-gray-100 text-center text-xs text-gray-400 bg-gray-50">
                    Loading available rooms...
                  </div>
                ) : availableRooms.length === 0 ? (
                  <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 text-center text-xs text-amber-800 font-medium">
                    No available Inpatient rooms found in {selectedWard.name}.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {availableRooms.map(b => {
                      const isBedSelected = selectedBed?.id === b.id;
                      return (
                        <div
                          key={b.id}
                          onClick={() => setSelectedBed(b)}
                          className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                            isBedSelected 
                              ? "bg-indigo-50/80 border-2 border-[#061E8A] shadow-sm ring-2 ring-[#061E8A]/20" 
                              : "bg-white border-gray-200 hover:border-indigo-200 hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-xs text-slate-800">
                              Room #{b.bedNumber}
                            </span>
                            <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                              Available
                            </span>
                          </div>
                          <div className="text-[11px] text-gray-500 font-medium">
                            Type: {b.roomType || "General"}
                          </div>
                          <div className="text-[10px] text-gray-400 mt-0.5">
                            Category: {b.roomCategory || "Inpatient"}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
              <button
                onClick={() => setShowWardModal(false)}
                className="px-5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAdmission}
                disabled={admittingWard || !selectedWard || !selectedBed}
                className="px-6 py-2.5 rounded-xl bg-[#061E8A] hover:bg-[#04155f] text-white text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {admittingWard ? "Admitting..." : "Confirm Admission"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Styles ── */}
      <style>{`
        .ci-page {
          background: #F8FAFC;
          min-height: 100vh;
          padding: 32px;
          font-family: 'Poppins', sans-serif;
        }

        /* Header */
        .ci-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 20px;
        }
        .ci-header-left {
          margin-left: 0;
        }
        .ci-breadcrumb { color: #061E8A; font-size: 13px; font-weight: 600; margin-bottom: 4px; }
        .ci-title { font-size: 28px; font-weight: 800; color: #061E8A; margin: 0 0 6px; line-height: 1.2; }
        .ci-subtitle { color: #6B7280; font-size: 13.5px; }
        .ci-date-badge {
          display: flex; align-items: center; gap: 8px;
          background: #fff; padding: 10px 16px; border-radius: 12px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.08); border: 1px solid #E5E7EB;
          cursor: pointer; white-space: nowrap;
        }
        .ci-date-badge:hover { background: #F9FAFB; }
        .ci-date-icon { color: #061E8A; }
        .ci-date-text { font-size: 13px; font-weight: 700; color: #374151; }
        .ci-date-chevron { color: #9CA3AF; }

        /* Body */
        .ci-body {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 349.33px;
          gap: 24px;
          align-items: start;
          max-width: 100%;
        }
        .ci-left {
          display: flex;
          flex-direction: column;
          gap: 24px;
          margin-left: 0;
        }
        .ci-right { display: flex; flex-direction: column; gap: 24px; }

        /* Card */
        .ci-card {
          background: #fff; border-radius: 20px;
          border: 1px solid #E5E7EB; box-shadow: 0 1px 4px rgba(0,0,0,0.05);
          padding: 24px;
        }
        .ci-card-title {
          font-family: 'Poppins', sans-serif;
          font-size: 18px;
          font-weight: 600;
          line-height: 28px;
          letter-spacing: 0px;
          color: #061E8A;
          margin: 0 0 6px;
        }
        .ci-card-sub { font-size: 13px; color: #6B7280; margin: 0 0 14px; }

        /* Tabs */
        .ci-tabs {
          display: flex;
          border: 1px solid #E2E8F0;
          border-radius: 8px;
          background: #fff;
          overflow: hidden;
          margin-bottom: 14px;
        }
        .ci-tab {
          flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px;
          padding: 12px 32px; border: none; background: transparent;
          font-size: 13px; font-weight: 600; color: #6B7280; cursor: pointer;
          transition: all 0.2s; font-family: 'Poppins', sans-serif;
          border-top: 0px solid transparent;
          border-right: 1px solid transparent;
          border-bottom: 2px solid transparent;
          border-left: 0px solid transparent;
        }
        .ci-tab:not(.ci-tab-active):not(:last-child) {
          border-right: 1px solid #E2E8F0;
        }
        .ci-tab-active {
          color: #061E8A;
          background: #F0F4FF;
          border-top: 0px solid #061E8A;
          border-right: 1px solid #061E8A;
          border-bottom: 2px solid #061E8A;
          border-left: 0px solid #061E8A;
        }

        /* Search */
        .ci-search-row { display: flex; gap: 12px; }
        .ci-search-wrap {
          flex: 1; display: flex; align-items: center; gap: 10px;
          border: 1.5px solid #D1D5DB; border-radius: 8px; padding: 0 14px; height: 38px;
          background: #fff; transition: border-color 0.2s;
        }
        .ci-search-wrap:focus-within { border-color: #061E8A; box-shadow: 0 0 0 3px rgba(6,30,138,0.07); }
        .ci-search-input {
          flex: 1; border: none; outline: none; font-size: 13px;
          color: #111827; background: transparent; font-family: 'Poppins', sans-serif;
        }
        .ci-search-input::placeholder { color: #9CA3AF; text-transform: none; }
        .ci-verify-btn {
          display: flex; align-items: center; gap: 6px;
          padding: 0 18px; height: 38px; border: none; border-radius: 8px;
          background: #061E8A; color: #fff; font-size: 13px; font-weight: 700;
          cursor: pointer; font-family: 'Poppins', sans-serif;
          transition: opacity 0.2s; white-space: nowrap;
          box-shadow: 0 2px 8px rgba(6,30,138,0.2);
        }
        .ci-verify-btn:hover { opacity: 0.88; }
        .ci-verify-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .ci-spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* Not found */
        .ci-not-found {
          display: flex; align-items: center; gap: 8px; margin-top: 14px;
          background: #FFF7ED; border: 1px solid #FED7AA; border-radius: 10px;
          padding: 12px 16px; font-size: 13px; color: #92400E; font-weight: 500;
        }

        /* Verify Card */
        .ci-section-label {
          font-family: 'Poppins', sans-serif;
          font-size: 14px;
          font-weight: 600;
          line-height: 20px;
          letter-spacing: 0.7px;
          color: #061E8A;
          text-transform: uppercase;
          margin-bottom: 18px;
        }
        .ci-patient-row { display: flex; gap: 24px; flex-wrap: wrap; align-items: flex-start; }
        .ci-patient-left {
          display: flex;
          gap: 20px;
          border-right: 1px solid #E2E8F0;
          padding-right: 24px;
        }
        .ci-avatar-wrapper {
          width: 80px; height: 80px; border-radius: 50%; overflow: hidden;
          border: 2px solid #E2E8F0; flex-shrink: 0; background: #EEF2FF;
        }
        .ci-avatar-img {
          width: 100%; height: 100%; object-fit: cover;
        }
        .ci-patient-info { min-width: 160px; }
        .ci-patient-name {
          font-family: 'Poppins', sans-serif;
          font-size: 20px;
          font-weight: 700;
          line-height: 28px;
          letter-spacing: 0px;
          color: #061E8A;
          margin: 0 0 6px;
        }
        .ci-status-badge {
          display: inline-block; padding: 4px 12px; border-radius: 20px;
          font-size: 11px; font-weight: 700; margin-bottom: 12px;
        }
        .ci-patient-meta { font-size: 12px; color: #6B7280; margin: 2px 0; }

        .ci-detail-grid {
          flex: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px;
          max-width: 440px;
        }
        .ci-detail-item { display: flex; gap: 12px; align-items: flex-start; }
        .ci-detail-text { display: flex; flex-direction: column; gap: 2px; align-items: flex-start; }
        .ci-detail-icon { color: #061E8A; margin-top: 2px; flex-shrink: 0; }
        .ci-detail-label {
          font-family: 'Poppins', sans-serif;
          font-size: 10px;
          font-weight: 600;
          line-height: 15px;
          letter-spacing: 0px;
          color: #9CA3AF;
          text-transform: uppercase;
        }
        .ci-detail-val { font-size: 13px; font-weight: 600; color: #111827; }
        .ci-payment-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0 8px;
          border-radius: 9999px;
          font-size: 10px;
          font-weight: 700;
          background: #DCFCE7;
          color: #15803D;
          height: 19px;
          box-sizing: border-box;
          line-height: normal;
          letter-spacing: 0px;
        }

        /* Verify Actions */
        .ci-verify-actions { display: flex; gap: 12px; margin-top: 16px; border-top: 1px solid #F3F4F6; padding-top: 16px; justify-content: flex-end; }
        .ci-change-btn {
          display: flex; align-items: center; gap: 6px;
          padding: 0 18px; border: 1px solid #E5E7EB; border-radius: 8px;
          background: #fff; color: #061E8A; font-size: 13px; font-weight: 700;
          cursor: pointer; font-family: 'Poppins', sans-serif; transition: background 0.2s;
          height: 38px; box-sizing: border-box;
        }
        .ci-change-btn:hover { background: #F9FAFB; }
        .ci-checkin-btn {
          display: flex; align-items: center; gap: 6px;
          padding: 0 18px; border: none; border-radius: 8px;
          background: #061E8A; color: #fff; font-size: 13px; font-weight: 700;
          cursor: pointer; font-family: 'Poppins', sans-serif;
          box-shadow: 0 2px 8px rgba(6,30,138,0.2); transition: opacity 0.2s;
          height: 38px; box-sizing: border-box;
        }
        .ci-checkin-btn:hover { opacity: 0.88; }
        .ci-checkin-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        /* Arrivals */
        .ci-arrivals-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
        .ci-view-all-btn {
          display: inline-block;
          background: none;
          border: none;
          color: #061E8A;
          font-family: 'Poppins', sans-serif;
          font-size: 12px;
          font-weight: 600;
          line-height: 16px;
          letter-spacing: 0px;
          cursor: pointer;
          padding: 0;
        }
        .ci-view-all-btn:hover { opacity: 0.7; }

        /* Table */
        .ci-table-wrap { overflow-x: auto; }
        .ci-table { width: 100%; border-collapse: collapse; }
        .ci-th {
          background: #061E8A; color: #FFFFFF; text-align: left;
          padding: 0 24px; font-family: 'Poppins', sans-serif; font-size: 11px; font-weight: 700;
          text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;
          height: 48px;
          vertical-align: middle;
        }
        .ci-tr { border-bottom: 1px solid #F3F4F6; cursor: pointer; transition: background 0.15s; }
        .ci-tr:hover { background: #F8F9FD; }
        .ci-td { padding: 14px 24px; font-size: 13px; color: #374151; white-space: nowrap; }
        .ci-td-bold { font-weight: 700; color: #111827; }
        .ci-empty { padding: 28px; text-align: center; color: #9CA3AF; font-size: 13px; font-style: italic; }
        .ci-status-pill {
          display: inline-flex; align-items: center;
          padding: 0px 8px; border-radius: 4px; height: 16px;
          font-family: 'Poppins', sans-serif; font-size: 10px;
          font-weight: 700; line-height: 16px; letter-spacing: 0px;
        }

        /* Pagination */
        .ci-pagination { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; }
        .ci-page-info { font-size: 12px; color: #9CA3AF; }
        .ci-page-btns { display: flex; gap: 4px; }
        .ci-page-arrow {
          width: 30px; height: 30px; border-radius: 8px; border: 1px solid #E5E7EB;
          background: #fff; display: flex; align-items: center; justify-content: center;
          color: #6B7280; cursor: pointer; transition: all 0.2s;
        }
        .ci-page-arrow:hover:not(:disabled) { background: #F3F4F6; color: #061E8A; }
        .ci-page-arrow:disabled { opacity: 0.4; cursor: not-allowed; }
        .ci-page-num {
          width: 30px; height: 30px; border-radius: 8px; border: 1px solid #E5E7EB;
          background: #fff; font-size: 12.5px; font-weight: 700; color: #6B7280;
          cursor: pointer; transition: all 0.2s; font-family: 'Poppins', sans-serif;
        }
        .ci-page-num:hover { background: #F3F4F6; }
        .ci-page-active { background: #061E8A !important; color: #fff !important; border-color: #061E8A !important; }

        /* Right Panel */
        .ci-right-title {
          font-family: 'Poppins', sans-serif;
          font-size: 18px;
          font-weight: 600;
          line-height: 28px;
          letter-spacing: 0px;
          color: #061E8A;
          margin: 0 0 16px;
        }
        .ci-token-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          background: #F0F4FF;
          border: 1px solid #DBEAFE;
          border-radius: 12px;
          padding: 32px;
          margin-bottom: 16px;
          text-align: center;
          box-sizing: border-box;
        }
        .ci-token-label {
          font-family: 'Poppins', sans-serif;
          font-size: 12px;
          font-weight: 600;
          line-height: 16px;
          letter-spacing: 1.2px;
          color: #061E8A;
          text-transform: uppercase;
          margin: 0;
        }
        .ci-token-number {
          font-family: 'Poppins', sans-serif;
          font-size: 50px;
          font-weight: 900;
          line-height: 60px;
          letter-spacing: 0px;
          color: #061E8A;
          margin: 0;
        }
        .ci-token-sub {
          font-family: 'Poppins', sans-serif;
          font-size: 12px;
          font-weight: 500;
          line-height: 16px;
          letter-spacing: 0px;
          color: #6B7280;
          margin: 0 auto;
          max-width: 180px;
        }

        .ci-meta-row { display: flex; gap: 12px; align-items: flex-start; margin-bottom: 12px; }
        .ci-meta-icon { color: #061E8A; flex-shrink: 0; margin-top: 2px; }
        .ci-meta-label {
          font-family: 'Poppins', sans-serif;
          font-size: 10px;
          font-weight: 600;
          line-height: 15px;
          letter-spacing: 0px;
          color: #9CA3AF;
          text-transform: uppercase;
          margin: 0 0 2px;
        }
        .ci-meta-val { font-size: 14px; font-weight: 700; color: #111827; margin: 0; }
        .ci-meta-live { font-size: 10px; color: #22C55E; font-weight: 600; margin-left: 6px; }
        .ci-meta-sub { font-size: 10px; color: #6B7280; font-weight: 400; margin-top: 2px; margin-bottom: 0; }
        .ci-meta-sub-dept { font-size: 10px; color: #6B7280; font-weight: 400; margin-top: 2px; }

        .ci-print-btn {
          display: flex; align-items: center; justify-content: center; gap: 8px;
          width: 100%; height: 38px; padding: 0 16px; border: none; border-radius: 8px;
          background: #061E8A; color: #fff; font-size: 13px; font-weight: 700;
          cursor: pointer; font-family: 'Poppins', sans-serif; margin-top: 18px; margin-bottom: 8px;
          box-shadow: 0 2px 8px rgba(6,30,138,0.2); transition: opacity 0.2s;
        }
        .ci-print-btn:hover { opacity: 0.88; }
        .ci-print-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        /* Tips */
        .ci-tips-card { padding: 16px 20px; }
        .ci-tips-header { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; }
        .ci-tips-icon { font-size: 16px; }
        .ci-tips-title {
          font-family: 'Poppins', sans-serif;
          font-size: 14px;
          font-weight: 700;
          line-height: 20px;
          letter-spacing: 0px;
          color: #061E8A;
          margin: 0;
          text-transform: uppercase;
        }
        .ci-tip-row { display: flex; gap: 10px; align-items: flex-start; margin-bottom: 8px; }
        .ci-tip-check { color: #061E8A; flex-shrink: 0; margin-top: 2px; }
        .ci-tip-text { font-size: 12.5px; color: #6B7280; margin: 0; line-height: 1.5; }

        /* Responsive */
        @media (max-width: 1024px) {
          .ci-body { grid-template-columns: 1fr; }
        }
        @media (max-width: 640px) {
          .ci-page { padding: 20px 16px; }
          .ci-header { flex-direction: column; gap: 12px; }
          .ci-header-left { margin-left: 0; }
          .ci-search-row { flex-direction: column; }
          .ci-patient-row { flex-direction: column; }
          .ci-patient-left { border-right: none; padding-right: 0; }
          .ci-detail-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
