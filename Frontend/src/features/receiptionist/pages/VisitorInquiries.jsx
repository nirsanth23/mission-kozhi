import React, { useState, useEffect, useRef } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import {
  User, Phone, CreditCard, MapPin, Clock, FileText,
  Calendar, Shield, Save, Printer, ChevronRight, Info,
  Search, Building2, ChevronDown, UserPlus, IdCard, PhoneCall
} from "lucide-react";
import Swal from "sweetalert2";

const DEPARTMENT_CONTACTS = [
  { name: "Cardiology", phone: "+94 11 234 5678" },
  { name: "Orthopedics", phone: "+94 11 234 5679" },
  { name: "General Medicine", phone: "+94 11 234 5680" },
  { name: "Dermatology", phone: "+94 11 234 5681" },
  { name: "Administration", phone: "+94 11 234 5682" },
];

const ID_TYPES = ["National ID", "Passport", "Driving License", "Birth Certificate", "Other"];
const PURPOSES = ["Patient Visit", "Medical Inquiry", "Document Collection", "Admission Support", "Other"];
const DURATIONS = ["Less than 30 mins", "30 mins - 1 hour", "1 - 2 hours", "More than 2 hours"];

const initialForm = {
  visitorFullName: "",
  idType: "",
  idNumber: "",
  contactNumber: "",
  purposeOfVisit: "",
  expectedDuration: "",
  personOrDepartmentToMeet: "",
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
    const digits = val.replace(/\s/g, "");
    if (!digits) return "Contact number is required";
    if (!/^\d+$/.test(digits)) return "Only digits are allowed";
    if (digits.length !== 10) return `Must be exactly 10 digits (${digits.length}/10)`;
    return "";
  };

  // Real-time ID number validation based on ID type
  const validateIdNumber = (idType, idNum) => {
    if (!idNum.trim()) return "ID number is required";
    if (idType === "National ID") {
      const trimmed = idNum.trim();
      const isNew = /^\d{12}$/.test(trimmed);          // 12 digits
      const isOld = /^\d{9}[Vv]$/.test(trimmed);       // 9 digits + V/v
      if (!isNew && !isOld)
        return "National ID must be 12 digits or 9 digits ending with 'V' (e.g. 123456789V)";
    }
    return "";
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    // Clear error while typing so user can correct without distraction
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
    // When ID Type is selected, clear the "Please select ID Type first" warning on ID Number
    if (field === "idType" && value) {
      setErrors((prev) => ({ ...prev, idNumber: "" }));
    }
  };

  // Validate only when user leaves the field (blur)
  const handleBlur = (field) => {
    if (field === "contactNumber") {
      const err = validateContactNumber(form.contactNumber);
      setErrors((prev) => ({ ...prev, contactNumber: err }));
    }
    if (field === "idNumber" || field === "idType") {
      if (form.idNumber) {
        const err = validateIdNumber(form.idType, form.idNumber);
        setErrors((prev) => ({ ...prev, idNumber: err }));
      }
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!form.visitorFullName.trim()) newErrors.visitorFullName = "Required";
    if (!form.idType) newErrors.idType = "Required";
    const idNumErr = validateIdNumber(form.idType, form.idNumber);
    if (idNumErr) newErrors.idNumber = idNumErr;
    const contactErr = validateContactNumber(form.contactNumber);
    if (contactErr) newErrors.contactNumber = contactErr;
    if (!form.purposeOfVisit) newErrors.purposeOfVisit = "Required";
    if (!form.personOrDepartmentToMeet.trim()) newErrors.personOrDepartmentToMeet = "Required";
    return newErrors;
  };

  const handleSave = async () => {
    const v = validate();
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/visitor-inquiries", {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        Swal.fire({ title: "Inquiry Saved!", icon: "success", timer: 1800, showConfirmButton: false });
        setForm(initialForm);
        setDateType("text");
        setErrors({});
      } else {
        Swal.fire({ title: "Error", text: "Failed to save inquiry", icon: "error" });
      }
    } catch (err) {
      Swal.fire({ title: "Error", text: "Network error", icon: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePass = async () => {
    const v = validate();
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    setGenerating(true);
    try {
      const passNumber = `VP-${Date.now().toString().slice(-6)}`;
      const res = await fetch("/api/visitor-inquiries", {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, passNumber, status: "Approved" }),
      });
      if (res.ok) {
        Swal.fire({
          title: "Visitor Pass Generated!",
          html: `<p style="font-size:18px;font-weight:bold;color:#061E8A">Pass No: <span style="letter-spacing:2px">${passNumber}</span></p>`,
          icon: "success",
          confirmButtonColor: "#061E8A",
        });
        setForm(initialForm);
        setDateType("text");
        setErrors({});
      } else {
        Swal.fire({ title: "Error", text: "Failed to generate pass", icon: "error" });
      }
    } catch (err) {
      Swal.fire({ title: "Error", text: "Network error", icon: "error" });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="vi-page">
      {/* ───── Header ───── */}
      <div className="vi-header">
        <div>
          <p className="vi-breadcrumb">Dashboard</p>
          <h1 className="vi-title">Visitor inquiry</h1>
          <p className="vi-subtitle">Assist visitors and manage all inquiries and visitor pass requests.</p>
        </div>
        <div className="vi-date-badge">
          <Calendar size={16} className="vi-date-icon" />
          <span className="vi-date-text">Today, {formattedDate}</span>
          <ChevronDown size={14} className="vi-date-chevron" />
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
                <User size={15} className="vi-input-icon" />
                <input
                  type="text"
                  className="vi-input"
                  placeholder="Enter visitor full name"
                  value={form.visitorFullName}
                  onChange={(e) => handleChange("visitorFullName", e.target.value)}
                />
              </div>
              {errors.visitorFullName && <span className="vi-error-msg">{errors.visitorFullName}</span>}
            </div>

            {/* ID Type */}
            <div className="vi-field">
              <label className="vi-label">ID Type <span className="vi-required">*</span></label>
              <div className={`vi-select-wrap ${errors.idType ? "vi-input-error" : ""}`}>
                <select
                  className="vi-select"
                  value={form.idType}
                  onChange={(e) => handleChange("idType", e.target.value)}
                >
                  <option value="">Select ID type</option>
                  {ID_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <ChevronDown size={16} className="vi-select-chevron" />
              </div>
              {errors.idType && <span className="vi-error-msg">{errors.idType}</span>}
            </div>

            {/* Contact Number */}
            <div className="vi-field">
              <label className="vi-label">Contact Number <span className="vi-required">*</span></label>
              <div className={`vi-input-wrap ${errors.contactNumber ? "vi-input-error" : ""}`}>
                <Phone size={15} className="vi-input-icon" />
                <input
                  type="text"
                  className="vi-input"
                  placeholder="Enter 10-digit mobile number"
                  value={form.contactNumber}
                  onChange={(e) => handleChange("contactNumber", e.target.value)}
                  onBlur={() => handleBlur("contactNumber")}
                />
              </div>
              {errors.contactNumber && <span className="vi-error-msg">{errors.contactNumber}</span>}
            </div>

            {/* ID Number */}
            <div className="vi-field">
              <label className="vi-label">ID Number <span className="vi-required">*</span></label>
              <div className={`vi-input-wrap ${errors.idNumber ? "vi-input-error" : ""}`}>
                <input
                  type="text"
                  className="vi-input"
                  placeholder="Enter ID number"
                  value={form.idNumber}
                  onFocus={() => {
                    if (!form.idType)
                      setErrors((prev) => ({ ...prev, idNumber: "Please select ID Type first" }));
                  }}
                  onChange={(e) => {
                    if (!form.idType) return; // block typing if no ID type
                    handleChange("idNumber", e.target.value);
                  }}
                  onBlur={() => handleBlur("idNumber")}
                />
              </div>
              {errors.idNumber && <span className="vi-error-msg">{errors.idNumber}</span>}
            </div>

            {/* Purpose of Visit */}
            <div className="vi-field">
              <label className="vi-label">Purpose of Visit <span className="vi-required">*</span></label>
              <div className={`vi-select-wrap ${errors.purposeOfVisit ? "vi-input-error" : ""}`}>
                <select
                  className="vi-select"
                  value={form.purposeOfVisit}
                  onChange={(e) => handleChange("purposeOfVisit", e.target.value)}
                >
                  <option value="">Select purpose of visit</option>
                  {PURPOSES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <ChevronDown size={16} className="vi-select-chevron" />
              </div>
              {errors.purposeOfVisit && <span className="vi-error-msg">{errors.purposeOfVisit}</span>}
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

            {/* Person / Department to Meet */}
            <div className="vi-field">
              <label className="vi-label">Person / Department to Meet <span className="vi-required">*</span></label>
              <div className={`vi-input-wrap-tall ${errors.personOrDepartmentToMeet ? "vi-input-error" : ""}`}>
                <Search size={15} className="vi-input-icon" />
                <textarea
                  className="vi-textarea-small"
                  placeholder={"Search doctor name or\ndepartment"}
                  value={form.personOrDepartmentToMeet}
                  onChange={(e) => handleChange("personOrDepartmentToMeet", e.target.value.replace(/\n/g, ""))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                    }
                  }}
                />
              </div>
              {errors.personOrDepartmentToMeet && <span className="vi-error-msg">{errors.personOrDepartmentToMeet}</span>}
            </div>

            {/* Remarks */}
            <div className="vi-field vi-field-remarks">
              <label className="vi-label">Remarks (Optional)</label>
              <textarea
                className="vi-textarea"
                placeholder="Any additional information"
                maxLength={250}
                value={form.remarks}
                onChange={(e) => handleChange("remarks", e.target.value)}
              />
              <span className="vi-char-count">{form.remarks.length}/250</span>
            </div>

            {/* Scheduled Time */}
            <div className="vi-field">
              <label className="vi-label">Scheduled Time</label>
              <div className="vi-input-wrap">
                <Calendar
                  size={15}
                  className="vi-input-icon"
                  style={{ cursor: "pointer" }}
                  onClick={handleIconClick}
                />
                <input
                  ref={dateInputRef}
                  type={dateType}
                  placeholder="Select date and time"
                  value={form.scheduledTime}
                  onFocus={(e) => {
                    setDateType("datetime-local");
                    if (e.target.showPicker) {
                      try {
                        e.target.showPicker();
                      } catch (err) {
                        console.log(err);
                      }
                    }
                  }}
                  onBlur={() => {
                    if (!form.scheduledTime) {
                      setDateType("text");
                    }
                  }}
                  onChange={(e) => handleChange("scheduledTime", e.target.value)}
                  className="vi-input"
                />
              </div>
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
              <button className="vi-btn-generate" onClick={handleGeneratePass} disabled={generating}>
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
              {DEPARTMENT_CONTACTS.map((dept, i) => (
                <div key={i} className="vi-dept-row">
                  <span className="vi-dept-name">{dept.name}</span>
                  <span className="vi-dept-phone">{dept.phone}</span>
                </div>
              ))}
            </div>
            <button className="vi-view-all-btn">
              <span>View all departments</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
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
          padding: 32px;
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

        /* ─── Responsive ─── */
        @media (max-width: 1024px) {
          .vi-body { grid-template-columns: 1fr; }
          .vi-right-col { flex-direction: row; flex-wrap: wrap; }
          .vi-info-card { flex: 1; min-width: 280px; }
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
