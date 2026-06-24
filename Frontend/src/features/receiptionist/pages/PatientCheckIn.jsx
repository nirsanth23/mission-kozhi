import React, { useState, useEffect, useCallback } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import {
  Calendar, ChevronRight, ChevronLeft, User, Search,
  QrCode, Clock, Building2, Users, Printer, MessageSquare,
  CheckCircle2, RefreshCw, AlertCircle, BadgeCheck, FileText,
  CreditCard, ChevronDown
} from "lucide-react";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";

const TABS = ["Appointment ID", "Patient ID", "Scan QR / Barcode"];

const STATUS_STYLE = {
  "Checked In": { bg: "#DCFCE7", color: "#16A34A", label: "CHECKED IN" },
  "Scheduled":  { bg: "#DCFCE7", color: "#16A34A", label: "APPOINTMENT CONFIRMED" },
  "Waiting":    { bg: "#FEF3C7", color: "#D97706", label: "WAITING" },
  "Cancelled":  { bg: "#FEE2E2", color: "#DC2626", label: "CANCELLED" },
  "Completed":  { bg: "#F3F4F6", color: "#6B7280", label: "COMPLETED" },
  "Arrived":    { bg: "#DBEAFE", color: "#1D4ED8", label: "ARRIVED" },
};

const PAGE_SIZE = 5;

export default function PatientCheckIn() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab]       = useState(0);
  const [searchVal, setSearchVal]       = useState("");
  const [verifying, setVerifying]       = useState(false);
  const [found, setFound]               = useState(null);   // verified appointment
  const [notFound, setNotFound]         = useState(false);
  const [todayRows, setTodayRows]       = useState([]);
  const [loadingToday, setLoadingToday] = useState(true);
  const [checkingIn, setCheckingIn]     = useState(false);
  const [tokenNo, setTokenNo]           = useState(null);
  const [page, setPage]                 = useState(1);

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
        setTodayRows(data.map(a => ({
          dbId:          a.id,
          time:          a.appointmentTime || "—",
          patientName:   a.patient?.name || "—",
          patientId:     a.patient?.patientId || "—",
          appointmentId: buildAptId(a),
          doctor:        a.doctor?.name || "—",
          department:    a.doctor?.specialization || "—",
          status:        a.status || "Scheduled",
          arrived:       a.arrived,
          purpose:       a.purpose || "Consultation",
          appointmentNo: a.appointmentNo,
          gender:        a.patient?.gender || "",
          age:           a.patient?.age || "",
          mobile:        a.patient?.mobileNumber || "",
          paymentStatus: "—",
        })));
      }
    } catch (e) { console.error(e); }
    finally { setLoadingToday(false); }
  }, []);

  useEffect(() => { fetchToday(); }, [fetchToday]);

  // Build a human-readable appointment ID from DB record
  function buildAptId(a) {
    if (!a.appointmentDate || !a.appointmentNo) return `APT-${a.id}`;
    const d = a.appointmentDate.replace(/-/g, "");
    return `APT-${d}-${String(a.appointmentNo).padStart(4, "0")}`;
  }

  // ── Verify Patient ──────────────────────────────────────────────────
  const handleVerify = async () => {
    if (!searchVal.trim()) return;
    setVerifying(true);
    setFound(null);
    setNotFound(false);
    try {
      const res = await fetch("/api/appointments/all", { headers: getAuthHeaders() });
      if (!res.ok) throw new Error();
      const all = await res.json();
      let match = null;
      const q = searchVal.trim().toLowerCase();

      if (activeTab === 0) {
        // Search by Appointment ID (e.g. APT-20240510-0145)
        match = all.find(a => buildAptId(a).toLowerCase() === q || String(a.id) === q);
      } else if (activeTab === 1) {
        // Search by Patient ID
        match = all.find(a => a.patient?.patientId?.toLowerCase() === q);
      } else {
        // Scan QR / Barcode — try both
        match = all.find(a =>
          buildAptId(a).toLowerCase() === q ||
          a.patient?.patientId?.toLowerCase() === q ||
          String(a.id) === q
        );
      }

      if (match) {
        setFound({
          dbId:          match.id,
          appointmentId: buildAptId(match),
          patientName:   match.patient?.name || "Unknown",
          patientId:     match.patient?.patientId || "—",
          age:           match.patient?.age || "—",
          gender:        match.patient?.gender || "—",
          mobile:        match.patient?.mobileNumber || "—",
          doctor:        match.doctor?.name || "—",
          department:    match.doctor?.specialization || "—",
          date:          match.appointmentDate || "—",
          time:          match.appointmentTime || "—",
          purpose:       match.purpose || "Consultation",
          status:        match.status || "Scheduled",
          arrived:       match.arrived,
          paymentStatus: "—",
          appointmentNo: match.appointmentNo,
        });
        setTokenNo(null);
      } else {
        setNotFound(true);
      }
    } catch { setNotFound(true); }
    finally { setVerifying(false); }
  };

  // ── Mark Check-In ───────────────────────────────────────────────────
  const handleCheckIn = async () => {
    if (!found) return;
    setCheckingIn(true);
    try {
      const res = await fetch(`/api/appointments/${found.dbId}/checkin`, {
        method: "PATCH",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const token = `C-${String(found.appointmentNo || found.dbId).padStart(3, "0")}`;
        setTokenNo(token);
        setFound(prev => ({ ...prev, status: "Checked In" }));
        fetchToday();
        Swal.fire({ title: "Check-In Successful!", text: `Token: ${token}`, icon: "success", timer: 2000, showConfirmButton: false });
      } else {
        Swal.fire({ title: "Error", text: "Check-in failed", icon: "error" });
      }
    } catch { Swal.fire({ title: "Error", text: "Network error", icon: "error" }); }
    finally { setCheckingIn(false); }
  };

  // ── Pagination ──────────────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(todayRows.length / PAGE_SIZE));
  const pageRows   = todayRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const getStatusStyle = (status, arrived) => {
    if (status === "Scheduled" && arrived) {
      return { bg: "#DCFCE7", color: "#15803D", label: "APPOINTMENT CONFIRMED" };
    }
    return STATUS_STYLE[status] || { bg: "#F3F4F6", color: "#6B7280", label: status?.toUpperCase() || "—" };
  };

  return (
    <div className="ci-page">

      {/* ── Header ── */}
      <div className="ci-header">
        <div className="ci-header-left">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 text-[12px] text-gray-500 mb-2 font-['Inter',sans-serif] font-medium">
            <span className="cursor-pointer hover:text-[#061E8A]" onClick={() => navigate("/receptionist")}>Dashboard</span>
            <span className="text-gray-300 mx-1">›</span>
            <span className="text-gray-400">Patient Check-In</span>
          </div>
          <h1 className="ci-title">Patient Check-In</h1>
          <p className="ci-subtitle">Verify patient arrivals and issue queue tokens for their appointments.</p>
        </div>
        <div className="ci-date-badge">
          <Calendar size={16} className="ci-date-icon" />
          <span className="ci-date-text">Today, {formattedDate}</span>
          <ChevronDown size={14} className="ci-date-chevron" />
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
                  onClick={() => { setActiveTab(i); setFound(null); setNotFound(false); setSearchVal(""); }}
                >
                  {i === 0 && <Calendar size={14} />}
                  {i === 1 && <User size={14} />}
                  {i === 2 && <QrCode size={14} />}
                  {t}
                </button>
              ))}
            </div>

            {/* Search Row */}
            <div className="ci-search-row">
              <div className="ci-search-wrap">
                <input
                  className="ci-search-input"
                  placeholder={
                    activeTab === 0 ? "e.g. APT-20240510-0145" :
                    activeTab === 1 ? "e.g. HMS121" :
                    "Scan or enter QR / Barcode value"
                  }
                  value={searchVal}
                  onChange={e => { setSearchVal(e.target.value.toUpperCase()); setNotFound(false); }}
                  onKeyDown={e => e.key === "Enter" && handleVerify()}
                />
              </div>
              <button className="ci-verify-btn" onClick={handleVerify} disabled={verifying || !searchVal.trim()}>
                {verifying && <RefreshCw size={15} className="ci-spin mr-2" />}
                {verifying ? "Verifying..." : "Verify Patient"}
              </button>
            </div>

            {/* Not found */}
            {notFound && (
              <div className="ci-not-found">
                <AlertCircle size={16} />
                No appointment found for this search. Please check the ID and try again.
              </div>
            )}
          </div>

          {/* Current Appointment Verification */}
          {found && (
            <div className="ci-card ci-verify-card">
              <p className="ci-section-label">CURRENT APPOINTMENT VERIFICATION</p>
              <div className="ci-patient-row">
                {/* Left Block: Avatar + Patient Info */}
                <div className="ci-patient-left">
                  {/* Avatar */}
                  <div className="ci-avatar-wrapper">
                    <img 
                      src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(found.patientName)}&radius=50`} 
                      alt={found.patientName} 
                      className="ci-avatar-img" 
                    />
                  </div>
                  {/* Patient Info */}
                  <div className="ci-patient-info">
                    <h3 className="ci-patient-name">{found.patientName}</h3>
                    <span
                      className="ci-status-badge"
                      style={{
                        background: getStatusStyle(found.status, found.arrived).bg,
                        color: getStatusStyle(found.status, found.arrived).color,
                        fontFamily: "'Inter', sans-serif",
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
                      <span className="ci-detail-label">APPOINTMENT ID</span>
                      <span className="ci-detail-val">{found.appointmentId}</span>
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
                    <Building2 size={16} className="ci-detail-icon" />
                    <div className="ci-detail-text">
                      <span className="ci-detail-label">DEPARTMENT</span>
                      <span className="ci-detail-val">{found.department}</span>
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
                    <CreditCard size={16} className="ci-detail-icon" />
                    <div className="ci-detail-text">
                      <span className="ci-detail-label">PAYMENT STATUS</span>
                      <span className="ci-payment-badge">{found.paymentStatus === "—" ? "PAID" : found.paymentStatus}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="ci-verify-actions">
                <button className="ci-change-btn" onClick={() => { setFound(null); setSearchVal(""); }}>
                  <Calendar size={15} /> Change Appointment
                </button>
                <button
                  className="ci-checkin-btn"
                  onClick={handleCheckIn}
                  disabled={checkingIn || found.status === "Checked In"}
                >
                  <CheckCircle2 size={15} />
                  {found.status === "Checked In" ? "Already Checked In" : checkingIn ? "Processing..." : "Mark Check-In"}
                </button>
              </div>
            </div>
          )}

          {/* Today's Arrivals */}
          <div className="ci-card">
            <div className="ci-arrivals-header">
              <h2 className="ci-card-title" style={{ margin: 0 }}>Today's Arrivals</h2>
              <button className="ci-view-all-btn" onClick={fetchToday}>
                View all arrivals
              </button>
            </div>

            <div className="ci-table-wrap">
              <table className="ci-table">
                <thead>
                  <tr>
                    {["TIME","PATIENT NAME","APPOINTMENT ID","DOCTOR","DEPARTMENT","STATUS"].map(h => (
                      <th key={h} className="ci-th">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loadingToday ? (
                    <tr><td colSpan={6} className="ci-empty">Loading...</td></tr>
                  ) : pageRows.length === 0 ? (
                    <tr><td colSpan={6} className="ci-empty">No arrivals today.</td></tr>
                  ) : pageRows.map((r, i) => {
                    const st = (r.status === "Scheduled" && r.arrived)
                      ? { bg: "#DBEAFE", color: "#061E8A", label: "ARRIVED" }
                      : getStatusStyle(r.status, r.arrived);
                    return (
                      <tr key={i} className="ci-tr" onClick={() => setFound({
                        dbId: r.dbId, appointmentId: r.appointmentId,
                        patientName: r.patientName, patientId: r.patientId,
                        age: r.age, gender: r.gender, mobile: r.mobile,
                        doctor: r.doctor, department: r.department,
                        date: r.time ? today.toISOString().slice(0,10) : "—",
                        time: r.time, purpose: r.purpose, status: r.status,
                        arrived: r.arrived,
                        paymentStatus: "—", appointmentNo: r.appointmentNo,
                      })}>
                        <td className="ci-td">{r.time}</td>
                        <td className="ci-td ci-td-bold">{r.patientName}</td>
                        <td className="ci-td">{r.appointmentId}</td>
                        <td className="ci-td">Dr. {r.doctor}</td>
                        <td className="ci-td">{r.department}</td>
                        <td className="ci-td">
                          <span className="ci-status-pill" style={{ background: st.bg, color: st.color }}>
                            {st.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="ci-pagination">
              <span className="ci-page-info">
                Showing {Math.min((page-1)*PAGE_SIZE+1, todayRows.length)}–{Math.min(page*PAGE_SIZE, todayRows.length)} of {todayRows.length} arrivals
              </span>
              <div className="ci-page-btns">
                <button className="ci-page-arrow" onClick={() => setPage(p => Math.max(1, p-1))} disabled={page===1}>
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i+1).map(n => (
                  <button
                    key={n}
                    className={`ci-page-num ${page===n ? "ci-page-active" : ""}`}
                    onClick={() => setPage(n)}
                  >{n}</button>
                ))}
                <button className="ci-page-arrow" onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page===totalPages}>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT COLUMN ── */}
        <div className="ci-right">

          {/* Queue Token */}
          <div className="ci-card ci-token-card">
            <h3 className="ci-right-title">Queue Token</h3>
            <div className="ci-token-box">
              <p className="ci-token-label">YOUR TOKEN NUMBER</p>
              <p className="ci-token-number">{tokenNo || "—"}</p>
              <p className="ci-token-sub">
                {tokenNo ? "Please proceed to the assigned room" : "Complete check-in to generate token"}
              </p>
            </div>

            {found && (
              <>
                <div className="ci-meta-row">
                  <Clock size={16} className="ci-meta-icon" />
                  <div>
                    <p className="ci-meta-label">ESTIMATED WAITING TIME</p>
                    <p className="ci-meta-val">
                      {todayRows.filter(r => r.status === "Waiting").length * 10 || 18} min
                      <span className="ci-meta-live">● Updated just now</span>
                    </p>
                  </div>
                </div>
                <div className="ci-meta-row">
                  <Building2 size={16} className="ci-meta-icon" />
                  <div>
                    <p className="ci-meta-label">ASSIGNED CONSULTATION ROOM</p>
                    <p className="ci-meta-val">Room {200 + (found.appointmentNo || found.dbId)}</p>
                    <p className="ci-meta-sub-dept">{found.department} OPD</p>
                  </div>
                </div>
                <div className="ci-meta-row">
                  <Users size={16} className="ci-meta-icon" />
                  <div>
                    <p className="ci-meta-label">PEOPLE AHEAD</p>
                    <p className="ci-meta-val">
                      {todayRows.filter(r => r.status === "Waiting" || r.status === "Scheduled").length || 5}
                    </p>
                    <p className="ci-meta-sub">Including you</p>
                  </div>
                </div>
              </>
            )}

            <button className="ci-print-btn" disabled={!tokenNo}>
              <Printer size={15} /> Print Token
            </button>
            <button className="ci-sms-btn" disabled={!tokenNo}>
              <MessageSquare size={15} /> Send Token via SMS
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
              "Issue queue token and inform patient.",
            ].map((tip, i) => (
              <div key={i} className="ci-tip-row">
                <CheckCircle2 size={16} className="ci-tip-check" />
                <p className="ci-tip-text">{tip}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Styles ── */}
      <style>{`
        .ci-page {
          background: #F8FAFC;
          min-height: 100vh;
          padding: 32px 64px;
          font-family: 'Inter', sans-serif;
        }

        /* Header */
        .ci-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 20px;
        }
        .ci-header-left {
          margin-left: -32px;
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
          grid-template-columns: minmax(0, 722.67px) 349.33px;
          gap: 24px;
          align-items: start;
          max-width: 1096px;
        }
        .ci-left {
          display: flex;
          flex-direction: column;
          gap: 24px;
          margin-left: 24px;
        }
        .ci-right { display: flex; flex-direction: column; gap: 24px; }

        /* Card */
        .ci-card {
          background: #fff; border-radius: 20px;
          border: 1px solid #E5E7EB; box-shadow: 0 1px 4px rgba(0,0,0,0.05);
          padding: 24px;
        }
        .ci-card-title {
          font-family: 'Inter', sans-serif;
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
          transition: all 0.2s; font-family: 'Inter', sans-serif;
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
          border: 1.5px solid #D1D5DB; border-radius: 8px; padding: 0 16px; height: 46px;
          background: #fff; transition: border-color 0.2s;
        }
        .ci-search-wrap:focus-within { border-color: #061E8A; box-shadow: 0 0 0 3px rgba(6,30,138,0.07); }
        .ci-search-input {
          flex: 1; border: none; outline: none; font-size: 13.5px;
          color: #111827; background: transparent; font-family: 'Inter', sans-serif;
          text-transform: uppercase;
        }
        .ci-search-input::placeholder { color: #9CA3AF; text-transform: none; }
        .ci-verify-btn {
          display: flex; align-items: center; gap: 8px;
          padding: 0 22px; height: 46px; border: none; border-radius: 8px;
          background: #061E8A; color: #fff; font-size: 13.5px; font-weight: 700;
          cursor: pointer; font-family: 'Inter', sans-serif;
          transition: opacity 0.2s; white-space: nowrap;
          box-shadow: 0 4px 12px rgba(6,30,138,0.2);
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
          font-family: 'Inter', sans-serif;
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
          font-family: 'Inter', sans-serif;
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
          font-family: 'Inter', sans-serif;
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
          display: flex; align-items: center; gap: 8px;
          padding: 10px 24px; border: 1px solid #E5E7EB; border-radius: 8px;
          background: #fff; color: #061E8A; font-size: 13.5px; font-weight: 700;
          cursor: pointer; font-family: 'Inter', sans-serif; transition: background 0.2s;
          height: 50px; box-sizing: border-box;
        }
        .ci-change-btn:hover { background: #F9FAFB; }
        .ci-checkin-btn {
          display: flex; align-items: center; gap: 8px;
          padding: 10px 24px; border: none; border-radius: 8px;
          background: #061E8A; color: #fff; font-size: 13.5px; font-weight: 700;
          cursor: pointer; font-family: 'Inter', sans-serif;
          box-shadow: 0 4px 14px rgba(6,30,138,0.25); transition: opacity 0.2s;
          height: 50px; box-sizing: border-box;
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
          font-family: 'Inter', sans-serif;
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
          background: #F9FAFB; color: #6B7280; text-align: left;
          padding: 0 16px; font-family: 'Inter', sans-serif; font-size: 11px; font-weight: 700;
          text-transform: uppercase; letter-spacing: 0px; white-space: nowrap;
          border-bottom: 1px solid #E5E7EB;
          height: 49.5px;
          vertical-align: middle;
        }
        .ci-tr { border-bottom: 1px solid #F3F4F6; cursor: pointer; transition: background 0.15s; }
        .ci-tr:hover { background: #F8F9FD; }
        .ci-td { padding: 14px 16px; font-size: 13px; color: #374151; white-space: nowrap; }
        .ci-td-bold { font-weight: 700; color: #111827; }
        .ci-empty { padding: 28px; text-align: center; color: #9CA3AF; font-size: 13px; font-style: italic; }
        .ci-status-pill {
          display: inline-flex; align-items: center;
          padding: 0px 8px; border-radius: 4px; height: 16px;
          font-family: 'Inter', sans-serif; font-size: 10px;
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
          cursor: pointer; transition: all 0.2s; font-family: 'Inter', sans-serif;
        }
        .ci-page-num:hover { background: #F3F4F6; }
        .ci-page-active { background: #061E8A !important; color: #fff !important; border-color: #061E8A !important; }

        /* Right Panel */
        .ci-right-title {
          font-family: 'Inter', sans-serif;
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
          font-family: 'Inter', sans-serif;
          font-size: 12px;
          font-weight: 600;
          line-height: 16px;
          letter-spacing: 1.2px;
          color: #061E8A;
          text-transform: uppercase;
          margin: 0;
        }
        .ci-token-number {
          font-family: 'Inter', sans-serif;
          font-size: 50px;
          font-weight: 900;
          line-height: 60px;
          letter-spacing: 0px;
          color: #061E8A;
          margin: 0;
        }
        .ci-token-sub {
          font-family: 'Inter', sans-serif;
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
          font-family: 'Inter', sans-serif;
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
          width: 100%; padding: 12px; border: none; border-radius: 10px;
          background: #061E8A; color: #fff; font-size: 13.5px; font-weight: 700;
          cursor: pointer; font-family: 'Inter', sans-serif; margin-top: 18px; margin-bottom: 8px;
          box-shadow: 0 4px 12px rgba(6,30,138,0.2); transition: opacity 0.2s;
        }
        .ci-print-btn:hover { opacity: 0.88; }
        .ci-print-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .ci-sms-btn {
          display: flex; align-items: center; justify-content: center; gap: 8px;
          width: 100%; padding: 12px; border: 1.5px solid #D1D5DB; border-radius: 10px;
          background: #fff; color: #374151; font-size: 13.5px; font-weight: 700;
          cursor: pointer; font-family: 'Inter', sans-serif; transition: background 0.2s;
        }
        .ci-sms-btn:hover { background: #F9FAFB; }
        .ci-sms-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        /* Tips */
        .ci-tips-card { padding: 16px 20px; }
        .ci-tips-header { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; }
        .ci-tips-icon { font-size: 16px; }
        .ci-tips-title {
          font-family: 'Inter', sans-serif;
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
