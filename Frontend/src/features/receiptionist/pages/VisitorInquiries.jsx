import React, { useState, useEffect, useRef } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import {
  User, Phone, CreditCard, MapPin, Clock, FileText,
  Calendar, Shield, Save, Printer, ChevronRight, Info,
  Search, Building2, ChevronDown, UserPlus, IdCard, PhoneCall,
  X, CheckCircle
} from "lucide-react";
import Swal from "../../../utils/customSwal.js";
import { jsPDF } from "jspdf";
import Pagination from "../../../utils/pagination.jsx";

const DEPARTMENT_CONTACTS = [
  { name: "Clinical Department", phone: "+94 11 234 5678" },
  { name: "Diagnostic Department", phone: "+94 11 234 5679" },
  { name: "Emergency & Critical Care", phone: "+94 11 234 5680" },
  { name: "Pharmacy", phone: "+94 11 234 5681" },
  { name: "Nursing & Patient Care", phone: "+94 11 234 5682" },
  { name: "Rehabilitation", phone: "+94 11 234 5683" },
  { name: "Support Services", phone: "+94 11 234 5684" },
  { name: "Administrative Department", phone: "+94 11 234 5685" },
  { name: "Nursing Administration", phone: "+94 11 234 5686" },
  { name: "Surgical & Theatre Services", phone: "+94 11 234 5687" },
  { name: "Dressing & Wound Care Services", phone: "+94 11 234 5688" },
  { name: "Outpatient & Ambulatory Care", phone: "+94 11 234 5689" },
];

const PURPOSES = ["Patient Visit", "Medical Inquiry", "Document Collection", "Admission Support", "Other"];
const DURATIONS = ["Less than 30 mins", "30 mins - 1 hour", "1 - 2 hours", "More than 2 hours"];

const initialForm = {
  visitorFullName: "",
  idType: "National ID",
  idNumber: "",
  contactNumber: "",
  purposeOfVisit: "Visitor Inquiry",
  expectedDuration: "",
  remarks: "",
  scheduledTime: "",
  visitorPassRequest: true,
};

export default function VisitorInquiries() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [dateType, setDateType] = useState("text");
  const dateInputRef = useRef(null);

  const [patients, setPatients] = useState([]);
  const [patientSearch, setPatientSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showPatientResults, setShowPatientResults] = useState(false);

  const [visitorHistory, setVisitorHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historySearch, setHistorySearch] = useState("");
  const [historyCurrentPage, setHistoryCurrentPage] = useState(1);
  const [historyRowsPerPage, setHistoryRowsPerPage] = useState(10);
  const [showAllDepartments, setShowAllDepartments] = useState(false);

  useEffect(() => {
    setHistoryCurrentPage(1);
  }, [historySearch]);

  const filteredVisitorHistory = React.useMemo(() => {
    return visitorHistory.filter(v =>
      !historySearch ||
      v.visitorFullName?.toLowerCase().includes(historySearch.toLowerCase()) ||
      v.personOrDepartmentToMeet?.toLowerCase().includes(historySearch.toLowerCase()) ||
      v.patientId?.toLowerCase().includes(historySearch.toLowerCase()) ||
      v.patientName?.toLowerCase().includes(historySearch.toLowerCase()) ||
      v.contactNumber?.includes(historySearch) ||
      v.idNumber?.includes(historySearch)
    );
  }, [visitorHistory, historySearch]);

  const totalHistoryPages = Math.ceil(filteredVisitorHistory.length / historyRowsPerPage) || 1;
  const paginatedVisitorHistory = React.useMemo(() => {
    const start = (historyCurrentPage - 1) * historyRowsPerPage;
    return filteredVisitorHistory.slice(start, start + historyRowsPerPage);
  }, [filteredVisitorHistory, historyCurrentPage, historyRowsPerPage]);

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const res = await fetch("/api/visitor-inquiries/current-inpatients", { headers: getAuthHeaders() });
        if (res.ok) {
          const data = await res.json();
          setPatients(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Error fetching current inpatients:", err);
      }
    };
    fetchPatients();
  }, []);

  const fetchVisitorHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch("/api/visitor-inquiries", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        setVisitorHistory(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Error fetching visitor history:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchVisitorHistory();
  }, []);

  const filteredPatients = React.useMemo(() => {
    if (!patientSearch || selectedPatient) return [];
    return patients.filter(p => 
      p.name?.toLowerCase().includes(patientSearch.toLowerCase()) ||
      p.patientId?.toLowerCase().includes(patientSearch.toLowerCase()) ||
      p.nic?.includes(patientSearch)
    );
  }, [patientSearch, patients, selectedPatient]);

  const handleIconClick = () => {
    setDateType("datetime-local");
    setTimeout(() => {
      if (dateInputRef.current) {
        dateInputRef.current.focus();
        if (dateInputRef.current.showPicker) {
          try {
            dateInputRef.current.showPicker();
          } catch (err) {
            console.log("showPicker failed:", err);
          }
        }
      }
    }, 50);
  };

  const today = new Date();
  const formattedDate = today.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  // Real-time contact number validation
  const validateContactNumber = (val) => {
    const digits = (val || "").replace(/\D/g, "");
    if (!digits) return "Contact number is required";
    if (digits.length !== 10) return `Must be exactly 10 digits (${digits.length}/10)`;
    return "";
  };

  // Real-time NIC number validation
  const validateNicNumber = (idNum) => {
    const trimmed = (idNum || "").trim().toUpperCase();
    if (!trimmed) return "NIC number is required";
    const isNew = /^\d{12}$/.test(trimmed);          // 12 digits
    const isOld = /^\d{9}[V]$/.test(trimmed);        // 9 digits + V
    if (!isNew && !isOld)
      return "NIC must be 12 digits or 9 digits ending with 'V' (e.g. 123456789V)";
    return "";
  };

  const getMinDateTime = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const handleChange = (field, value) => {
    let cleanVal = value;
    if (field === "visitorFullName") {
      cleanVal = cleanVal.replace(/[0-9]/g, "");
    }
    if (field === "scheduledTime" && value) {
      const selectedDate = new Date(value);
      const now = new Date();
      if (selectedDate < now) {
        if (dateInputRef.current) dateInputRef.current.blur();
        if (document.activeElement) document.activeElement.blur();
        setForm((prev) => ({ ...prev, scheduledTime: "" }));
        setErrors((prev) => ({ ...prev, scheduledTime: "You cannot select a past date or time." }));
        setTimeout(() => {
          Swal.fire({
            title: "Invalid Scheduled Time",
            text: "You cannot select a past date or time for scheduled visit.",
            icon: "warning",
            confirmButtonColor: "#061E8A"
          });
        }, 100);
        return;
      }
    }
    setForm((prev) => ({ ...prev, [field]: cleanVal }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleBlur = (field) => {
    if (field === "contactNumber") {
      const err = validateContactNumber(form.contactNumber);
      setErrors((prev) => ({ ...prev, contactNumber: err }));
    }
    if (field === "idNumber") {
      const err = validateNicNumber(form.idNumber);
      setErrors((prev) => ({ ...prev, idNumber: err }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!form.visitorFullName.trim()) newErrors.visitorFullName = "Required";
    const idNumErr = validateNicNumber(form.idNumber);
    if (idNumErr) newErrors.idNumber = idNumErr;
    const contactErr = validateContactNumber(form.contactNumber);
    if (contactErr) newErrors.contactNumber = contactErr;
    return newErrors;
  };

  const handleSave = async () => {
    const v = validate();
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    if (!selectedPatient) {
      setErrors(prev => ({ ...prev, patient: "Please search and select a patient first" }));
      return;
    }
    setSaving(true);
    try {
      let passNumber = null;
      let status = "Pending";
      if (form.visitorPassRequest) {
        passNumber = await fetchNextPassNumber();
        status = "Approved";
      }

      const res = await fetch("/api/visitor-inquiries", {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          personOrDepartmentToMeet: selectedPatient?.name || selectedPatient?.patientName || "",
          wardNo: selectedPatient?.ward || selectedPatient?.wardNo || "",
          bedNo: selectedPatient?.bed || selectedPatient?.bedNo || "",
          patientId: selectedPatient?.patientId,
          patientName: selectedPatient?.name || selectedPatient?.patientName || "",
          departmentCategory: selectedPatient?.departmentCategory || "",
          passNumber: passNumber,
          status: status,
        }),
      });
      if (res.ok) {
        Swal.fire({ title: "Inquiry Saved!", icon: "success", timer: 1800, showConfirmButton: false });
        setForm(initialForm);
        setDateType("text");
        setSelectedPatient(null);
        setPatientSearch("");
        setErrors({});
        fetchVisitorHistory();
      } else {
        Swal.fire({ title: "Error", text: "Failed to save inquiry", icon: "error" });
      }
    } catch (err) {
      Swal.fire({ title: "Error", text: "Network error", icon: "error" });
    } finally {
      setSaving(false);
    }
  };

  const generateVisitorPassPDF = (passNumber, formData, patient) => {
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a5" });
    const W = doc.internal.pageSize.getWidth();
    const now = new Date();
    const dateStr = now.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
    const timeStr = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

    // ── Header band ──────────────────────────────────────────────
    doc.setFillColor(6, 30, 138); // #061E8A
    doc.rect(0, 0, W, 28, "F");

    // Hospital name
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont("helvetica", "bold");
    doc.text("HealingNest Care Hospital", W / 2, 11, { align: "center" });

    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("123 Hospital Road, Colombo 03, Sri Lanka  |  Tel: +94 11 234 5600", W / 2, 17, { align: "center" });

    // VISITOR PASS title bar
    doc.setFillColor(255, 200, 0);
    doc.rect(0, 28, W, 10, "F");
    doc.setTextColor(6, 30, 138);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("VISITOR PASS", W / 2, 35, { align: "center" });

    // ── Pass number + barcode block ──────────────────────────────
    doc.setFillColor(240, 244, 255);
    doc.roundedRect(10, 42, W - 20, 18, 3, 3, "F");
    doc.setTextColor(6, 30, 138);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("PASS NUMBER", 18, 49);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(passNumber, 18, 57);

    // Mini barcode simulation (vertical lines)
    const bcX = W - 45;
    const bcY = 44;
    const barWidths = [1.2, 0.6, 1.8, 0.6, 1.2, 0.6, 2.4, 0.6, 1.2, 0.6, 1.8, 0.6, 1.2];
    let bx = bcX;
    barWidths.forEach((bw, idx) => {
      if (idx % 2 === 0) {
        doc.setFillColor(6, 30, 138);
        doc.rect(bx, bcY, bw, 12, "F");
      }
      bx += bw + 0.4;
    });
    doc.setFontSize(6);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(passNumber, bcX + 4, bcY + 15, { align: "center" });

    // ── Section helper ───────────────────────────────────────────
    let y = 66;
    const labelColor  = [100, 116, 139];
    const valueColor  = [15,  23,  42];
    const lineHeight  = 7;

    const drawSection = (title) => {
      doc.setFillColor(238, 242, 255);
      doc.rect(10, y, W - 20, 7, "F");
      doc.setTextColor(6, 30, 138);
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.text(title, 14, y + 5);
      y += 9;
    };

    const drawRow = (label, value, col2Label, col2Value) => {
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...labelColor);
      doc.text(label, 14, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...valueColor);
      doc.text(value || "—", 14, y + 4);
      if (col2Label) {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...labelColor);
        doc.text(col2Label, W / 2 + 5, y);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...valueColor);
        doc.text(col2Value || "—", W / 2 + 5, y + 4);
      }
      y += lineHeight + 2;
    };

    // ── Visitor Information ──────────────────────────────────────
    drawSection("VISITOR INFORMATION");
    drawRow("Full Name", formData.visitorFullName, "Contact Number", formData.contactNumber);
    drawRow("NIC Number", formData.idNumber, "Scheduled Time", formData.scheduledTime ? new Date(formData.scheduledTime).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "Walk-in");

    // ── Visit Details ────────────────────────────────────────────
    drawSection("VISIT DETAILS");
    drawRow("Purpose of Visit", formData.purposeOfVisit, "Expected Duration", formData.expectedDuration || "—");
    drawRow("Person / Department to Meet", formData.personOrDepartmentToMeet || patient?.name || patient?.patientName || "", "Scheduled Time", formData.scheduledTime ? new Date(formData.scheduledTime).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "Walk-in");

    // ── Patient Information (if selected) ────────────────────────
    if (patient) {
      drawSection("PATIENT BEING VISITED");
      drawRow("Patient Name", patient.name || patient.patientName, "Patient ID", patient.patientId);
      drawRow("Ward / Bed", patient.wardNo || patient.ward || "—", "Gender / Age", `${patient.gender || "—"} / ${patient.age || "—"} yrs`);
    }

    // ── Issued info strip ────────────────────────────────────────
    doc.setFillColor(6, 30, 138);
    doc.rect(10, y + 2, W - 20, 10, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text(`Issued: ${dateStr}  ${timeStr}`, 14, y + 9);
    doc.setFont("helvetica", "normal");
    doc.text("Status: APPROVED", W - 14, y + 9, { align: "right" });
    y += 16;

    // ── Rules ────────────────────────────────────────────────────
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.3);
    doc.line(10, y, W - 10, y);
    y += 4;
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(6, 30, 138);
    doc.text("VISITOR RULES & GUIDELINES", 14, y);
    y += 4;
    const rules = [
      "1. This pass is valid for the date and time of issue only.",
      "2. Visitors must wear this pass visibly at all times within the premises.",
      "3. Visiting hours: 8:00 AM – 8:00 PM, Monday to Sunday.",
      "4. A maximum of 2 visitors per patient at a time.",
      "5. Please carry a valid government-issued ID at all times.",
      "6. Do not enter restricted areas. Follow staff instructions.",
    ];
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    rules.forEach(rule => {
      doc.text(rule, 14, y);
      y += 4;
    });

    // ── Signature strip ──────────────────────────────────────────
    y += 2;
    doc.setDrawColor(229, 231, 235);
    doc.line(10, y, W - 10, y);
    y += 6;
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(100, 116, 139);
    doc.text("Security Officer Signature", 22, y);
    doc.text("Issuing Receptionist", W - 22, y, { align: "right" });
    y += 10;
    doc.setDrawColor(6, 30, 138);
    doc.setLineWidth(0.5);
    doc.line(14, y, 60, y);
    doc.line(W - 60, y, W - 14, y);

    // ── Footer ───────────────────────────────────────────────────
    doc.setFillColor(6, 30, 138);
    doc.rect(0, doc.internal.pageSize.getHeight() - 8, W, 8, "F");
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(200, 210, 255);
    doc.text("HealingNest Care Hospital  |  www.healingnestcare.lk  |  Emergency: +94 11 234 5699", W / 2, doc.internal.pageSize.getHeight() - 3, { align: "center" });

    doc.save(`VisitorPass_${passNumber}.pdf`);
  };

  const fetchNextPassNumber = async () => {
    try {
      const res = await fetch("/api/visitor-inquiries/next-pass-number", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.nextPassNumber) return data.nextPassNumber;
      }
    } catch (e) {}
    const passes = (visitorHistory || []).filter(r => r.passNumber && r.passNumber.startsWith("VP-"));
    return `VP-${passes.length + 1}`;
  };

  const handleGeneratePass = async () => {
    const v = validate();
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    if (!selectedPatient) {
      setErrors(prev => ({ ...prev, patient: "Please search and select a patient first" }));
      return;
    }
    setGenerating(true);
    try {
      const passNumber = await fetchNextPassNumber();
      generateVisitorPassPDF(passNumber, form, selectedPatient);

      // Save inquiry to database automatically when generating pass
      const res = await fetch("/api/visitor-inquiries", {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          visitorPassRequest: true,
          personOrDepartmentToMeet: selectedPatient?.name || selectedPatient?.patientName || "",
          wardNo: selectedPatient?.ward || selectedPatient?.wardNo || "",
          bedNo: selectedPatient?.bed || selectedPatient?.bedNo || "",
          patientId: selectedPatient?.patientId,
          patientName: selectedPatient?.name || selectedPatient?.patientName || "",
          departmentCategory: selectedPatient?.departmentCategory || "",
          passNumber: passNumber,
          status: "Approved",
        }),
      });

      if (res.ok) {
        setForm(initialForm);
        setDateType("text");
        setSelectedPatient(null);
        setPatientSearch("");
        setErrors({});
        fetchVisitorHistory();
        Swal.fire({
          title: "Visitor Pass Generated & Saved!",
          html: `<p style="font-size:15px;color:#374151">Pass <strong style="color:#061E8A;letter-spacing:1px">${passNumber}</strong> has been generated and successfully saved to visitor history.</p>`,
          icon: "success",
          confirmButtonColor: "#061E8A",
          confirmButtonText: "OK",
        });
      } else {
        Swal.fire({ title: "Warning", text: "Pass generated, but failed to save inquiry to database.", icon: "warning" });
      }
    } catch (err) {
      Swal.fire({ title: "Error", text: "Failed to generate and save pass", icon: "error" });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="vi-page">
      {/* ───── Header ───── */}
      <div className="vi-header">
        <div>
          <h1 className="vi-title">Visitor inquiry</h1>
          <p className="vi-subtitle">Assist visitors and manage all inquiries and visitor pass requests.</p>
        </div>
      </div>

      {/* ───── Patient Search Section ───── */}
      <div className={`vi-patient-search-card ${errors.patient ? "vi-patient-search-card--error" : ""}`}>
        <div className="vi-form-title-row">
          <div className="vi-form-icon">
            <Search size={20} />
          </div>
          <h2 className="vi-form-heading">Search &amp; Verify Patient</h2>
        </div>
        {errors.patient && (
          <div className="vi-patient-required-banner">
            <span className="vi-required">★</span> {errors.patient}
          </div>
        )}
        
        <div className="vi-search-bar-container">
          <div style={{ position: "relative", flex: 1 }}>
            <div className="vi-search-input-wrap">
              <Search size={18} className="vi-search-input-icon-gray" />
              <input 
                type="text"
                placeholder="Enter Patient ID or Name"
                className="vi-search-input-field"
                value={patientSearch}
                onChange={(e) => {
                  setPatientSearch(e.target.value);
                  setShowPatientResults(true);
                  if (selectedPatient) setSelectedPatient(null);
                  if (errors.patient) setErrors(prev => ({ ...prev, patient: "" }));
                }}
                onFocus={() => setShowPatientResults(true)}
              />
              {patientSearch && (
                <button 
                  onClick={() => {
                    setPatientSearch("");
                    setSelectedPatient(null);
                    setShowPatientResults(false);
                  }}
                  className="vi-search-clear-btn"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {showPatientResults && filteredPatients.length > 0 && (
              <div className="vi-search-results-dropdown">
                {filteredPatients.map(p => (
                  <div 
                    key={p.id} 
                    className="vi-search-result-item"
                    onClick={() => {
                      setSelectedPatient(p);
                      setShowPatientResults(false);
                      setPatientSearch(p.name);
                      setErrors(prev => ({ ...prev, patient: "" }));
                    }}
                  >
                    <div className="vi-patient-avatar">
                      <User size={16} className="text-gray-500" />
                    </div>
                    <div style={{ textAlign: "left" }}>
                      <p className="vi-patient-name-text">{p.name || p.patientName}</p>
                      <p className="vi-patient-meta-text">
                        ID: {p.patientId} • Ward: {p.ward || 'N/A'}{p.bed ? ` (${p.bed})` : ''} • Doc: {p.doctorName || 'N/A'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedPatient && (
            <div className="vi-selected-patient-badge">
              <div className="vi-selected-avatar-wrap">
                <CheckCircle size={14} className="vi-check-icon" />
                <User size={20} className="text-gray-600" />
              </div>
              <div style={{ flex: 1, textAlign: "left" }}>
                <p className="vi-selected-patient-name">{selectedPatient.name || selectedPatient.patientName}</p>
                <p className="vi-selected-patient-meta">
                  ID: {selectedPatient.patientId} • Ward: {selectedPatient.ward || 'N/A'}{selectedPatient.bed ? ` (${selectedPatient.bed})` : ''} • Doctor: {selectedPatient.doctorName || 'N/A'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ───── Body ───── */}
      <div className="vi-body">
        {/* ── Left: Form ── */}
        <div className="vi-form-card">
          {/* Form Title */}
          <div className="vi-form-title-row">
            <div className="vi-form-icon">
              <UserPlus size={20} />
            </div>
            <h2 className="vi-form-heading">New Visitor Inquiry</h2>
          </div>

          <div className="vi-form-grid">
            {/* Visitor Full Name */}
            <div className="vi-field">
              <label className="vi-label">Visitor Full Name <span className="vi-required">*</span></label>
              <div className={`vi-input-wrap ${errors.visitorFullName ? "vi-input-error" : ""}`}>
                <input
                  type="text"
                  className="vi-input"
                  value={form.visitorFullName}
                  onChange={(e) => handleChange("visitorFullName", e.target.value)}
                />
              </div>
              {errors.visitorFullName && <span className="vi-error-msg">{errors.visitorFullName}</span>}
            </div>

            {/* NIC Number */}
            <div className="vi-field">
              <label className="vi-label">NIC Number <span className="vi-required">*</span></label>
              <div className={`vi-input-wrap ${errors.idNumber ? "vi-input-error" : ""}`}>
                <input
                  type="text"
                  maxLength={12}
                  className="vi-input"
                  value={form.idNumber}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase().replace(/[^0-9V]/g, "").slice(0, 12);
                    handleChange("idNumber", val);
                  }}
                  onBlur={() => handleBlur("idNumber")}
                />
              </div>
              {errors.idNumber && <span className="vi-error-msg">{errors.idNumber}</span>}
            </div>

            {/* Contact Number */}
            <div className="vi-field">
              <label className="vi-label">Contact Number <span className="vi-required">*</span></label>
              <div className={`vi-input-wrap ${errors.contactNumber ? "vi-input-error" : ""}`}>
                <input
                  type="text"
                  maxLength={10}
                  className="vi-input"
                  value={form.contactNumber}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                    handleChange("contactNumber", val);
                  }}
                  onBlur={() => handleBlur("contactNumber")}
                />
              </div>
              {errors.contactNumber && <span className="vi-error-msg">{errors.contactNumber}</span>}
            </div>

            {/* Scheduled Time */}
            <div className="vi-field">
              <label className="vi-label">Scheduled Time</label>
              {errors.scheduledTime && (
                <div style={{ color: "#DC2626", fontSize: 12, fontWeight: 600, marginTop: 2, marginBottom: 4, display: "flex", alignItems: "center", gap: 4 }}>
                  <span>⚠️ {errors.scheduledTime}</span>
                </div>
              )}
              <div 
                className={`vi-input-wrap ${errors.scheduledTime ? "vi-input-error" : ""}`}
                style={{ cursor: "pointer", position: "relative" }}
                onClick={() => {
                  if (dateInputRef.current && dateInputRef.current.showPicker) {
                    try { dateInputRef.current.showPicker(); } catch (err) {}
                  }
                }}
              >
                <input
                  type="text"
                  readOnly
                  value={
                    form.scheduledTime 
                      ? new Date(form.scheduledTime).toLocaleString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: true
                        })
                      : ""
                  }
                  className="vi-input"
                  style={{ cursor: "pointer" }}
                />
                <input
                  ref={dateInputRef}
                  type="datetime-local"
                  min={getMinDateTime()}
                  value={form.scheduledTime}
                  onChange={(e) => handleChange("scheduledTime", e.target.value)}
                  style={{ position: "absolute", opacity: 0, width: 0, height: 0, pointerEvents: "none" }}
                />
                {form.scheduledTime && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleChange("scheduledTime", "");
                    }}
                    className="vi-search-clear-btn"
                    style={{ marginRight: 8 }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Expected Duration */}
            <div className="vi-field">
              <label className="vi-label">Expected Duration</label>
              <div className="vi-select-wrap">
                <select
                  className="vi-select"
                  value={form.expectedDuration}
                  onChange={(e) => handleChange("expectedDuration", e.target.value)}
                >
                  <option value="">Select duration</option>
                  {DURATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <ChevronDown size={16} className="vi-select-chevron" />
              </div>
            </div>

            {/* Remarks */}
            <div className="vi-field vi-field-remarks-full">
              <label className="vi-label">Remarks (Optional)</label>
              <textarea
                className="vi-textarea vi-textarea-short"
                maxLength={250}
                value={form.remarks}
                onChange={(e) => handleChange("remarks", e.target.value)}
              />
              <span className="vi-char-count">{form.remarks.length}/250</span>
            </div>

            {/* Visitor Pass Request */}
            <div className="vi-pass-section">
              <label className="vi-label">Visitor Pass Request <span className="vi-required">*</span></label>
              <div className="vi-radio-group">
                <label className="vi-radio-label">
                  <input
                    type="radio"
                    name="visitorPassRequest"
                    checked={form.visitorPassRequest === true}
                    onChange={() => handleChange("visitorPassRequest", true)}
                    className="vi-radio"
                  />
                  <span className="vi-radio-circle"></span>
                  <span>Yes, issue visitor<br />pass</span>
                </label>
                <label className="vi-radio-label">
                  <input
                    type="radio"
                    name="visitorPassRequest"
                    checked={form.visitorPassRequest === false}
                    onChange={() => handleChange("visitorPassRequest", false)}
                    className="vi-radio"
                  />
                  <span className="vi-radio-circle"></span>
                  <span>No pass<br />required</span>
                </label>
              </div>
            </div>

            {/* Action Buttons inside Grid */}
            <div className="vi-actions">
              <button className="vi-btn-save" onClick={handleSave} disabled={saving}>
                <Save size={16} />
                {saving ? "Saving..." : "Save Inquiry"}
              </button>
              <button
                className="vi-btn-generate"
                onClick={handleGeneratePass}
                disabled={generating || !form.visitorPassRequest}
                title={!form.visitorPassRequest ? "Select \"Yes, issue visitor pass\" to enable" : ""}
              >
                <IdCard width={12} height={16} />
                {generating ? "Generating..." : "Generate Pass"}
              </button>
            </div>
          </div>
        </div>

        {/* ── Right: Info Panels ── */}
        <div className="vi-right-col">
          {/* Visiting Hours */}
          <div className="vi-info-card">
            <div className="vi-info-card-header">
              <Clock size={16} className="vi-info-icon" />
              <h3 className="vi-info-title">Visiting Hours</h3>
            </div>
            <p className="vi-hours-label">GENERAL VISITING HOURS</p>
            <div className="vi-hours-row">
              <div>
                <p className="vi-hours-time">8:00 AM - 8:00 PM</p>
                <p className="vi-hours-days">Monday to Sunday</p>
              </div>
              <div className="vi-hours-icon-box">
                <Calendar size={22} className="vi-hours-cal" />
              </div>
            </div>
            <div className="vi-hours-notice">
              <Info size={13} className="vi-notice-icon" />
              <p className="vi-notice-text">
                Please follow hospital visiting guidelines and carry a valid ID.
              </p>
            </div>
          </div>

          {/* Department Contact Directory */}
          <div className="vi-info-card">
            <div className="vi-info-card-header">
              <PhoneCall size={16} className="vi-info-icon" />
              <h3 className="vi-info-title">Department Contact Directory</h3>
            </div>
            <div className="vi-dept-list">
              {(showAllDepartments ? DEPARTMENT_CONTACTS : DEPARTMENT_CONTACTS.slice(0, 5)).map((dept, i) => (
                <div key={i} className="vi-dept-row">
                  <span className="vi-dept-name">{dept.name}</span>
                  <span className="vi-dept-phone">{dept.phone}</span>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="vi-view-all-btn"
              onClick={() => setShowAllDepartments(!showAllDepartments)}
            >
              <span>{showAllDepartments ? "Show less" : "View all departments"}</span>
              <ChevronRight
                size={14}
                style={{
                  transform: showAllDepartments ? "rotate(-90deg)" : "none",
                  transition: "transform 0.2s"
                }}
              />
            </button>
          </div>
        </div>
      </div>

      {/* ───── Visitor History Table ───── */}
      <div className="vh-section">
        <div className="vh-section-header">
          <div className="vh-header-left">
            <div className="vh-header-icon">
              <FileText size={20} />
            </div>
            <div>
              <h2 className="vh-heading">Visitor History</h2>
              <p className="vh-subheading">All recorded visitor inquiries and pass requests</p>
            </div>
          </div>
          <div className="vh-header-right">
            <div className="vh-search-wrap">
              <Search size={15} className="vh-search-icon" />
              <input
                type="text"
                className="vh-search-input"
                placeholder="Search visitor or patient..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
              />
            </div>
            <span className="vh-count-badge">{visitorHistory.length} records</span>
          </div>
        </div>

        <div className="vh-table-wrap">
          <table className="vh-table">
            <thead>
              <tr className="bg-[#061E8A] text-white text-[12px] font-semibold h-[48px]">
                <th className="vh-th-dark">Visitor Name</th>
                <th className="vh-th-dark">NIC</th>
                <th className="vh-th-dark">Contact</th>
                <th className="vh-th-dark">Patient ID</th>
                <th className="vh-th-dark">Patient Name</th>
                <th className="vh-th-dark">Ward / ICU</th>
                <th className="vh-th-dark">Bed No</th>
                <th className="vh-th-dark">Date & Time</th>
              </tr>
            </thead>
            <tbody>
              {historyLoading ? (
                <tr>
                  <td colSpan={8} className="vh-empty-cell">
                    <div className="vh-loading-row">
                      <div className="vh-spinner" />
                      <span>Loading visitor history...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedVisitorHistory.length === 0 ? (
                <tr>
                  <td colSpan={8} className="vh-empty-cell">
                    <div className="vh-empty-state">
                      <FileText size={36} className="vh-empty-icon" />
                      <p className="vh-empty-title">No visitor records found</p>
                      <p className="vh-empty-sub">Saved inquiries will appear here</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedVisitorHistory.map((v, i) => {
                  const dt = v.createdAt ? new Date(v.createdAt) : (v.scheduledTime ? new Date(v.scheduledTime) : null);
                  const dateTimeStr = dt
                    ? dt.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true })
                    : "—";
                  return (
                    <tr key={v.id || i} className="vh-tr">
                      <td className="vh-td"><span className="vh-name-text">{v.visitorFullName || "—"}</span></td>
                      <td className="vh-td vh-td-contact">{v.idNumber || "—"}</td>
                      <td className="vh-td vh-td-contact">{v.contactNumber || "—"}</td>
                      <td className="vh-td vh-td-center">{v.patientId || "—"}</td>
                      <td className="vh-td vh-td-person">{v.patientName || v.personOrDepartmentToMeet || "—"}</td>
                      <td className="vh-td vh-td-center">{v.wardNo || "—"}</td>
                      <td className="vh-td vh-td-center">{v.bedNo || "—"}</td>
                      <td className="vh-td" style={{whiteSpace: "nowrap", fontSize: 11}}>{dateTimeStr}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Visitor History Pagination */}
        <Pagination
          currentPage={historyCurrentPage}
          totalPages={totalHistoryPages}
          totalItems={filteredVisitorHistory.length}
          rowsPerPage={historyRowsPerPage}
          onPageChange={(p) => setHistoryCurrentPage(p)}
          onRowsPerPageChange={(size) => { setHistoryRowsPerPage(size); setHistoryCurrentPage(1); }}
          rowsPerPageOptions={[5, 10, 20, 50]}
          itemLabel="VISITORS"
          className="rounded-b-2xl border-t border-slate-100"
        />
      </div>

      {/* ───── Styles ───── */}
      <style>{`
        /* ─── Page ─── */
        .vi-page {
          background: #F8FAFC;
          min-height: 100vh;
          padding: 32px;
          font-family: 'Inter', sans-serif;
        }

        /* ─── Header ─── */
        .vi-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 28px;
        }
        .vi-breadcrumb {
          color: #061E8A;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 4px;
        }
        .vi-title {
          font-size: 28px;
          font-weight: 800;
          color: #061E8A;
          margin: 0 0 6px 0;
          line-height: 1.2;
        }
        .vi-subtitle {
          color: #6B7280;
          font-size: 13.5px;
          font-weight: 400;
        }
        .vi-date-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #fff;
          padding: 10px 16px;
          border-radius: 12px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.08);
          border: 1px solid #E5E7EB;
          cursor: pointer;
          transition: background 0.2s;
          white-space: nowrap;
        }
        .vi-date-badge:hover { background: #F9FAFB; }
        .vi-date-icon { color: #061E8A; }
        .vi-date-text { font-size: 13px; font-weight: 700; color: #374151; }
        .vi-date-chevron { color: #9CA3AF; }

        /* ─── Body Layout ─── */
        .vi-body {
          display: grid;
          grid-template-columns: 1fr 340px;
          gap: 24px;
          align-items: start;
        }

        /* ─── Form Card ─── */
        .vi-form-card {
          background: #fff;
          border-radius: 20px;
          border: 1px solid #E5E7EB;
          box-shadow: 0 1px 4px rgba(0,0,0,0.06);
          padding: 32px 24px;
        }
        .vi-form-title-row {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 28px;
        }
        .vi-form-icon {
          width: 40px; height: 40px;
          background: #EEF2FF;
          border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          color: #061E8A;
        }
        .vi-form-heading {
          font-size: 17px;
          font-weight: 700;
          color: #111827;
          margin: 0;
        }

        /* ─── Form Grid ─── */
        .vi-form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px 32px;
          max-width: 542px;
          margin-left: auto;
          margin-right: auto;
        }
        .vi-field { display: flex; flex-direction: column; gap: 6px; }
        .vi-field-remarks {
          grid-row: span 2;
          display: flex;
          flex-direction: column;
          position: relative;
          height: 100%;
        }
        .vi-field-remarks-full {
          grid-column: span 2;
          display: flex;
          flex-direction: column;
          position: relative;
        }
        .vi-textarea-short {
          min-height: 72px !important;
        }

        /* ─── Label ─── */
        .vi-label {
          font-size: 14px;
          font-weight: 700;
          line-height: 20px;
          color: #1E293B;
        }
        .vi-required { color: #EF4444; margin-left: 2px; }

        /* ─── Input ─── */
        .vi-input-wrap {
          display: flex;
          align-items: center;
          gap: 10px;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 0 16px;
          height: 44px;
          background: #F8FAFC;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .vi-input-wrap:focus-within {
          border-color: #061E8A;
          box-shadow: 0 0 0 3px rgba(6, 30, 138, 0.08);
          background: #fff;
        }
        .vi-input-wrap.vi-input-error { border-color: #EF4444; }
        .vi-input-wrap-tall {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 12px 16px;
          height: 60px;
          background: #F8FAFC;
          transition: border-color 0.2s, box-shadow 0.2s;
          box-sizing: border-box;
        }
        .vi-input-wrap-tall:focus-within {
          border-color: #061E8A;
          box-shadow: 0 0 0 3px rgba(6, 30, 138, 0.08);
          background: #fff;
        }
        .vi-input-wrap-tall.vi-input-error { border-color: #EF4444; }
        .vi-input-wrap-tall .vi-input-icon {
          margin-top: 2px;
        }
        .vi-textarea-small {
          flex: 1;
          border: none;
          outline: none;
          font-size: 14px;
          color: #111827;
          background: transparent;
          font-family: 'Inter', sans-serif;
          resize: none;
          height: 100%;
          padding: 0;
          margin: 0;
          line-height: 1.3;
          overflow: hidden;
        }
        .vi-textarea-small::placeholder { color: #6B7280; }
        .vi-input-icon {
          color: #061E8A;
          flex-shrink: 0;
          width: 14px;
          height: 14px;
        }
        .vi-input {
          flex: 1;
          border: none;
          outline: none;
          font-size: 14px;
          color: #111827;
          background: transparent;
          font-family: 'Inter', sans-serif;
        }
        .vi-input::placeholder { color: #6B7280; }
        .vi-input::-webkit-calendar-picker-indicator {
          display: none;
          -webkit-appearance: none;
        }

        /* ─── Select ─── */
        .vi-select-wrap {
          position: relative;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          height: 44px;
          overflow: hidden;
          transition: border-color 0.2s, box-shadow 0.2s;
          background: #F8FAFC;
          display: flex;
          align-items: center;
        }
        .vi-select-wrap:focus-within {
          border-color: #061E8A;
          box-shadow: 0 0 0 3px rgba(6, 30, 138, 0.08);
          background: #fff;
        }
        .vi-select-wrap.vi-input-error { border-color: #EF4444; }
        .vi-select {
          width: 100%; height: 100%;
          border: none; outline: none;
          padding: 0 16px;
          padding-right: 36px;
          font-size: 14px;
          color: #111827;
          background: transparent;
          font-family: 'Inter', sans-serif;
          cursor: pointer;
          appearance: none;
        }
        .vi-select-chevron {
          position: absolute;
          right: 14px;
          color: #9CA3AF;
          pointer-events: none;
        }

        /* ─── Textarea ─── */
        .vi-textarea {
          flex: 1;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 12px 16px;
          font-size: 14px;
          color: #111827;
          font-family: 'Inter', sans-serif;
          resize: none;
          min-height: 148px;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
          width: 100%;
          box-sizing: border-box;
          background: #F8FAFC;
        }
        .vi-textarea:focus {
          border-color: #061E8A;
          box-shadow: 0 0 0 3px rgba(6,30,138,0.08);
          background: #fff;
        }
        .vi-textarea::placeholder { color: #6B7280; }
        .vi-char-count {
          position: absolute;
          bottom: 8px; right: 12px;
          font-size: 11px;
          color: #9CA3AF;
        }

        /* ─── Error ─── */
        .vi-error-msg { font-size: 11.5px; color: #EF4444; font-weight: 500; }

        /* ─── Pass Section ─── */
        .vi-pass-section {
          grid-column: span 2;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .vi-radio-group { display: flex; gap: 28px; }
        .vi-radio-label {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 13.5px;
          color: #374151;
          font-weight: 500;
          cursor: pointer;
          position: relative;
        }
        .vi-radio { display: none; }
        .vi-radio-circle {
          width: 18px; height: 18px;
          border-radius: 50%;
          border: 2px solid #D1D5DB;
          display: inline-block;
          transition: border-color 0.2s, background 0.2s;
          flex-shrink: 0;
        }
        .vi-radio:checked + .vi-radio-circle {
          border-color: #061E8A;
          background: #fff;
          position: relative;
        }
        .vi-radio:checked + .vi-radio-circle::after {
          content: "";
          position: absolute;
          width: 8px;
          height: 8px;
          background: #061E8A;
          border-radius: 50%;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
        }

        /* ─── Action Buttons ─── */
        .vi-actions {
          grid-column: span 2;
          display: flex;
          gap: 24px;
          margin-top: 8px;
          justify-content: center;
        }
        .vi-btn-save {
          display: flex; align-items: center; justify-content: center; gap: 8px;
          padding: 0;
          height: 50px;
          width: 200px;
          max-width: 200px;
          border: 1px solid #061E8A;
          border-radius: 8px;
          background: #fff;
          color: #061E8A;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          font-family: 'Inter', sans-serif;
          transition: background 0.2s, color 0.2s;
        }
        .vi-btn-save:hover { background: #EEF2FF; }
        .vi-btn-save:disabled { opacity: 0.6; cursor: not-allowed; }

        .vi-btn-generate {
          display: flex; align-items: center; justify-content: center; gap: 8px;
          padding: 0;
          height: 50px;
          width: 200px;
          max-width: 200px;
          border: none;
          border-radius: 8px;
          background: #061E8A;
          color: #fff;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          font-family: 'Inter', sans-serif;
          transition: opacity 0.2s, transform 0.15s;
          box-shadow: 0 4px 14px rgba(6,30,138,0.25);
        }
        .vi-btn-generate:hover { opacity: 0.88; transform: translateY(-1px); }
        .vi-btn-generate:disabled { opacity: 0.6; cursor: not-allowed; }
        .vi-btn-generate svg {
          width: 12px;
          height: 16px;
        }

        /* ─── Right Column ─── */
        .vi-right-col { display: flex; flex-direction: column; gap: 20px; }

        /* ─── Info Card ─── */
        .vi-info-card {
          background: #fff;
          border-radius: 20px;
          border: 1px solid #E5E7EB;
          box-shadow: 0 1px 4px rgba(0,0,0,0.06);
          padding: 24px;
        }
        .vi-info-card-header {
          display: flex; align-items: center; gap: 10px; margin-bottom: 16px;
        }
        .vi-info-icon { color: #061E8A; }
        .vi-info-title { font-size: 15px; font-weight: 700; color: #061E8A; margin: 0; }

        /* Visiting Hours */
        .vi-hours-label {
          font-size: 10px; font-weight: 700;
          color: #9CA3AF; letter-spacing: 0.08em;
          text-transform: uppercase; margin-bottom: 10px;
        }
        .vi-hours-row {
          display: flex; justify-content: space-between; align-items: center;
          margin-bottom: 14px;
        }
        .vi-hours-time { font-size: 22px; font-weight: 800; color: #061E8A; margin: 0 0 4px; }
        .vi-hours-days { font-size: 12px; color: #6B7280; margin: 0; }
        .vi-hours-icon-box {
          width: 48px; height: 48px;
          background: #EEF2FF;
          border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
        }
        .vi-hours-cal { color: #061E8A; }
        .vi-hours-notice {
          background: #F0F4FF;
          border-radius: 8px;
          padding: 10px 12px;
          display: flex; gap: 8px; align-items: flex-start;
        }
        .vi-notice-icon { color: #061E8A; flex-shrink: 0; margin-top: 1px; }
        .vi-notice-text { font-size: 11.5px; color: #4B5563; line-height: 1.5; margin: 0; }

        /* Department Directory */
        .vi-dept-list { display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; }
        .vi-dept-row {
          display: flex; justify-content: space-between; align-items: center;
        }
        .vi-dept-name { font-size: 13.5px; font-weight: 500; color: #374151; }
        .vi-dept-phone { font-size: 13px; font-weight: 600; color: #111827; }
        .vi-view-all-btn {
          display: flex;
          justify-content: space-between;
          align-items: center;
          width: 100%;
          background: none;
          border: none;
          cursor: pointer;
          font-size: 13px;
          font-weight: 700;
          color: #061E8A;
          font-family: 'Inter', sans-serif;
          padding: 0;
          margin-top: 16px;
          transition: opacity 0.2s;
        }
        .vi-view-all-btn:hover { opacity: 0.7; }

        /* ─── Patient Search Card ─── */
        .vi-patient-search-card {
          background: #fff;
          border-radius: 20px;
          border: 1px solid #E5E7EB;
          box-shadow: 0 1px 4px rgba(0,0,0,0.06);
          padding: 24px;
          margin-bottom: 24px;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .vi-patient-search-card--error {
          border-color: #EF4444;
          box-shadow: 0 0 0 3px rgba(239,68,68,0.10);
        }
        .vi-patient-required-banner {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #FEF2F2;
          border: 1px solid #FECACA;
          border-radius: 10px;
          padding: 9px 14px;
          margin-bottom: 14px;
          font-size: 13px;
          font-weight: 600;
          color: #B91C1C;
        }
        .vi-search-header-row {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 16px;
        }
        .vi-search-icon-blue { color: #061E8A; }
        .vi-search-title { font-size: 15px; font-weight: 700; color: #061E8A; margin: 0; }
        
        .vi-search-bar-container {
          display: flex;
          gap: 16px;
          align-items: center;
        }
        .vi-search-input-wrap {
          display: flex;
          align-items: center;
          gap: 10px;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 0 16px;
          height: 44px;
          background: #F8FAFC;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .vi-search-input-wrap:focus-within {
          border-color: #061E8A;
          box-shadow: 0 0 0 3px rgba(6, 30, 138, 0.08);
          background: #fff;
        }
        .vi-search-input-field {
          flex: 1;
          border: none;
          outline: none;
          font-size: 14px;
          color: #111827;
          background: transparent;
          font-family: 'Inter', sans-serif;
        }
        .vi-search-clear-btn {
          border: none;
          background: none;
          color: #9CA3AF;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
        }
        .vi-search-clear-btn:hover { color: #4B5563; }
        .vi-search-input-icon-gray { color: #9CA3AF; }

        .vi-search-results-dropdown {
          position: absolute;
          z-index: 50;
          width: 100%;
          margin-top: 8px;
          background: #fff;
          border: 1px solid #E5E7EB;
          border-radius: 12px;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
          max-height: 200px;
          overflow-y: auto;
        }
        .vi-search-result-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          cursor: pointer;
          transition: background 0.15s;
          border-bottom: 1px solid #F1F5F9;
        }
        .vi-search-result-item:last-child { border-bottom: none; }
        .vi-search-result-item:hover { background: #EEF2FF; }
        .vi-patient-avatar {
          width: 32px;
          height: 32px;
          background: #F1F5F9;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .vi-patient-name-text {
          font-size: 13.5px;
          font-weight: 700;
          color: #1F2937;
          margin: 0;
        }
        .vi-patient-meta-text {
          font-size: 11px;
          color: #6B7280;
          margin: 2px 0 0 0;
        }

        .vi-selected-patient-badge {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #EEF2FF;
          border: 1px solid #C7D2FE;
          border-radius: 12px;
          padding: 8px 16px;
          height: 44px;
          box-sizing: border-box;
          max-width: 350px;
          flex-shrink: 0;
        }
        .vi-selected-avatar-wrap {
          width: 28px;
          height: 28px;
          background: #fff;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          border: 1px solid #C7D2FE;
          flex-shrink: 0;
        }
        .vi-check-icon {
          position: absolute;
          top: -3px;
          right: -3px;
          color: #10B981;
          background: #fff;
          border-radius: 50%;
        }
        .vi-selected-patient-name {
          font-size: 13px;
          font-weight: 700;
          color: #061E8A;
          margin: 0;
        }
        .vi-selected-patient-meta {
          font-size: 10.5px;
          color: #4B5563;
          margin: 1px 0 0 0;
        }

        /* ─── Visitor History Section ─── */
        .vh-section {
          margin-top: 32px;
          background: #fff;
          border-radius: 20px;
          border: 1px solid #E5E7EB;
          box-shadow: 0 1px 4px rgba(0,0,0,0.06);
          overflow: hidden;
        }
        .vh-section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 24px 28px;
          border-bottom: 1px solid #F1F5F9;
          background: #fff;
          flex-wrap: wrap;
          gap: 14px;
        }
        .vh-header-left {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .vh-header-icon {
          width: 42px; height: 42px;
          background: #EEF2FF;
          border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          color: #061E8A;
          flex-shrink: 0;
        }
        .vh-heading {
          font-size: 17px;
          font-weight: 800;
          color: #111827;
          margin: 0 0 2px 0;
        }
        .vh-subheading {
          font-size: 12px;
          color: #9CA3AF;
          margin: 0;
        }
        .vh-header-right {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .vh-search-wrap {
          display: flex;
          align-items: center;
          gap: 8px;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 0 14px;
          height: 38px;
          background: #F8FAFC;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .vh-search-wrap:focus-within {
          border-color: #061E8A;
          box-shadow: 0 0 0 3px rgba(6,30,138,0.08);
          background: #fff;
        }
        .vh-search-icon { color: #9CA3AF; flex-shrink: 0; }
        .vh-search-input {
          border: none;
          outline: none;
          font-size: 13.5px;
          color: #111827;
          background: transparent;
          font-family: 'Inter', sans-serif;
          width: 200px;
        }
        .vh-search-input::placeholder { color: #9CA3AF; }
        .vh-count-badge {
          background: #EEF2FF;
          color: #061E8A;
          font-size: 12px;
          font-weight: 700;
          padding: 4px 12px;
          border-radius: 999px;
          white-space: nowrap;
        }

        /* Table */
        .vh-table-wrap {
          max-height: 530px;
          overflow-y: auto;
          overflow-x: auto;
          border-radius: 0 0 12px 12px;
        }
        .vh-table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
          font-size: 13.5px;
        }
        .vh-table thead tr {
          position: sticky;
          top: 0;
          z-index: 10;
        }
        .vh-th-dark {
          padding: 14px 24px;
          text-align: left;
          font-size: 12px;
          font-weight: 600;
          color: #fff;
          background: #061E8A;
          white-space: nowrap;
          font-family: 'Inter', sans-serif;
        }
        .vh-tr {
          border-bottom: 1px solid #F1F5F9;
          transition: background 0.15s;
        }
        .vh-tr:last-child { border-bottom: none; }
        .vh-tr:hover { background: #F8FAFC; }
        .vh-td {
          padding: 14px 20px;
          color: #374151;
          font-size: 13.5px;
          vertical-align: middle;
          white-space: nowrap;
        }
        .vh-td-num { color: #9CA3AF; font-size: 12px; width: 40px; }
        .vh-td-contact { font-size: 13.5px; color: #374151; }
        .vh-td-person { max-width: 180px; overflow: hidden; text-overflow: ellipsis; }
        .vh-td-center { text-align: center; }

        /* Name cell */
        .vh-name-cell {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .vh-avatar {
          width: 30px; height: 30px;
          background: linear-gradient(135deg, #EEF2FF, #C7D2FE);
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: 12px;
          font-weight: 800;
          color: #061E8A;
          flex-shrink: 0;
        }
        .vh-name-text { font-weight: 600; color: #111827; }

        /* Status badges */
        .vh-badge {
          display: inline-flex;
          align-items: center;
          padding: 3px 10px;
          border-radius: 999px;
          font-size: 11.5px;
          font-weight: 700;
        }
        .vh-badge-approved { background: #D1FAE5; color: #065F46; }
        .vh-badge-pending  { background: #FEF3C7; color: #92400E; }
        .vh-badge-default  { background: #F1F5F9; color: #475569; }

        /* Empty / Loading */
        .vh-empty-cell {
          padding: 56px 20px;
          text-align: center;
        }
        .vh-empty-state { display: flex; flex-direction: column; align-items: center; gap: 8px; }
        .vh-empty-icon { color: #D1D5DB; }
        .vh-empty-title { font-size: 14px; font-weight: 700; color: #6B7280; margin: 0; }
        .vh-empty-sub { font-size: 12.5px; color: #9CA3AF; margin: 0; }
        .vh-loading-row {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: #6B7280;
          font-size: 13.5px;
        }
        .vh-spinner {
          width: 20px; height: 20px;
          border: 2px solid #E5E7EB;
          border-top-color: #061E8A;
          border-radius: 50%;
          animation: vh-spin 0.75s linear infinite;
        }
        @keyframes vh-spin { to { transform: rotate(360deg); } }

        /* ─── Responsive ─── */
        @media (max-width: 1024px) {
          .vi-body { grid-template-columns: 1fr; }
          .vi-right-col { flex-direction: row; flex-wrap: wrap; }
          .vi-info-card { flex: 1; min-width: 280px; }
        }
        @media (max-width: 768px) {
          .vh-section-header { flex-direction: column; align-items: flex-start; }
          .vh-search-input { width: 140px; }
        }
        @media (max-width: 640px) {
          .vi-page { padding: 20px 16px; }
          .vi-form-grid { grid-template-columns: 1fr; }
          .vi-header { flex-direction: column; gap: 12px; }
        }
      `}</style>
    </div>
  );
}
