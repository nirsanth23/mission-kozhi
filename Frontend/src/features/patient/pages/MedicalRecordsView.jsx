import React, { useState } from "react";
import {
  FileText,
  Lock,
  ShieldCheck,
  Plus,
  Download,
  User,
  Activity,
  Pill,
  Syringe,
  CheckCircle2,
  MoreVertical,
  Clock,
} from "lucide-react";
import Swal from "sweetalert2";

export default function MedicalRecordsView({ patient, setActiveSidebarItem, searchQuery = "" }) {

  const [activeTab, setActiveTab] = useState("Medical Records");

  const [records, setRecords] = useState([
    {
      id: 1,
      date: "Oct 12, 2023",
      type: "Medication",
      doctor: "Dr. Sarah Jenkins",
      facility: "Central Medical Center",
      fileName: "Medication_Oct_2023.pdf"
    },
    {
      id: 2,
      date: "Aug 05, 2023",
      type: "Immunization",
      doctor: "Nurse Practitioner Ray",
      facility: "HealingNest Clinic",
      fileName: "Immunization_Aug_2023.pdf"
    },
    {
      id: 3,
      date: "Jun 21, 2023",
      type: "Condition",
      doctor: "Dr. Aris Varma",
      facility: "Grover Specialists",
      fileName: "Condition_Jun_2023.pdf"
    }
  ]);

  const handleDownloadPDF = (record) => {
    Swal.fire({
      title: "Downloading File",
      text: `Your document "${record.fileName}" is being downloaded.`,
      icon: "success",
      timer: 1500,
      showConfirmButton: false,
      confirmButtonColor: "#002094"
    });
  };

  const handleDownloadFullHistory = () => {
    Swal.fire({
      title: "Preparing History Archive",
      text: "We are compiling all of your medical records and lab results into a secure zip file...",
      icon: "info",
      timer: 2000,
      showConfirmButton: false,
      confirmButtonColor: "#002094"
    }).then(() => {
      Swal.fire({
        title: "Download Ready",
        text: "Your full history archive has been downloaded successfully.",
        icon: "success",
        confirmButtonColor: "#002094"
      });
    });
  };

  const handleRequestExternalRecords = () => {
    Swal.fire({
      title: "Request External Records",
      html: `
        <div class="text-left font-sans space-y-4">
          <p class="text-xs text-slate-500 mb-4">Provide details below to sync medical data from an external facility or provider.</p>
          <div>
            <label class="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">Facility Name</label>
            <input id="swal-facility" class="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm font-semibold text-slate-800 outline-none focus:border-blue-500 transition-all" placeholder="e.g. City General Hospital" />
          </div>
          <div>
            <label class="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">Doctor / Health Professional</label>
            <input id="swal-doctor" class="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm font-semibold text-slate-800 outline-none focus:border-blue-500 transition-all" placeholder="e.g. Dr. Jennifer Lawrence" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">Record Type</label>
              <select id="swal-type" class="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm font-semibold text-slate-800 outline-none focus:border-blue-500 transition-all bg-white cursor-pointer">
                <option value="Medication">Medication</option>
                <option value="Immunization">Immunization</option>
                <option value="Condition">Condition</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">Date</label>
              <input id="swal-date" type="date" class="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm font-semibold text-slate-800 outline-none focus:border-blue-500 transition-all" value="${new Date().toISOString().split('T')[0]}" />
            </div>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Request Sync",
      confirmButtonColor: "#002094",
      cancelButtonColor: "#94a3b8",
      customClass: {
        confirmButton: "px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider shadow-md",
        cancelButton: "px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider"
      },
      preConfirm: () => {
        const facility = document.getElementById("swal-facility").value.trim();
        const doctor = document.getElementById("swal-doctor").value.trim();
        const type = document.getElementById("swal-type").value;
        const dateRaw = document.getElementById("swal-date").value;
        if (!facility || !doctor) {
          Swal.showValidationMessage("Please fill in the Facility Name and Doctor fields");
          return false;
        }
        const dateObj = new Date(dateRaw);
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const formattedDate = `${months[dateObj.getMonth()]} ${String(dateObj.getDate()).padStart(2, "0")}, ${dateObj.getFullYear()}`;
        return { facility, doctor, type, date: formattedDate };
      }
    }).then((result) => {
      if (result.isConfirmed) {
        const newRecord = {
          id: Date.now(),
          date: result.value.date,
          type: result.value.type,
          doctor: result.value.doctor,
          facility: result.value.facility,
          fileName: `${result.value.type}_${result.value.date.replace(/,/g, "").replace(/\s+/g, "_")}.pdf`
        };
        setRecords([newRecord, ...records]);
        Swal.fire({
          title: "Sync Initiated",
          text: `We have requested records from ${result.value.facility}. A temporary entry has been added to your history.`,
          icon: "success",
          confirmButtonColor: "#002094"
        });
      }
    });
  };

  const filteredRecords = records.filter((record) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      record.date.toLowerCase().includes(q) ||
      record.type.toLowerCase().includes(q) ||
      record.doctor.toLowerCase().includes(q) ||
      record.facility.toLowerCase().includes(q)
    );
  });

  const getTypeBadgeStyle = (type) => {
    switch (type) {
      case "Medication": return "bg-blue-50 text-blue-600";
      case "Immunization": return "bg-purple-50 text-purple-600";
      case "Condition": return "bg-rose-50 text-rose-500";
      default: return "bg-slate-100 text-slate-500";
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case "Medication": return <Pill className="w-4 h-4" />;
      case "Immunization": return <Syringe className="w-4 h-4" />;
      case "Condition": return <Activity className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  return (
    <div className="flex flex-col gap-6 text-left">

      {/* ── Breadcrumb ───────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
          Medical Records
        </span>
      </div>

      {/* ── Stat Cards Row ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          {
            label: "AGE",
            value: patient.age ? patient.age.replace("yrs", "") : "32",
            unit: "Yrs",
            color: "text-slate-800"
          },
          {
            label: "WEIGHT",
            value: "64.5",
            unit: "kg",
            color: "text-slate-800"
          },
          {
            label: "BLOOD TYPE",
            value: patient.bloodGroup || "O+",
            unit: null,
            color: "text-rose-500"
          },
          {
            label: "LAST UPDATE",
            value: "Oct 12",
            unit: "2023",
            color: "text-slate-800"
          }
        ].map((stat, i) => (
          <div
            key={i}
            className="bg-white rounded-[20px] p-6 text-center border border-slate-100 flex flex-col justify-center min-h-[105px] shadow-sm"
          >
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">
              {stat.label}
            </span>
            <div className="flex items-baseline justify-center gap-1">
              <span className={`text-3xl font-black leading-none ${stat.color}`}>
                {stat.value}
              </span>
              {stat.unit && (
                <span className="text-sm font-extrabold text-slate-500">{stat.unit}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ── Patient Details Banner ────────────────────────────────────────── */}
      <div className="bg-white rounded-[24px] p-6 border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 mb-5">
          <User className="w-5 h-5 text-[#002094]" />
          <h3 className="font-extrabold text-slate-800 text-sm tracking-wide uppercase">
            Patient Details
          </h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-6 text-sm">
          {[
            { label: "FULL NAME", value: patient.fullName },
            { label: "PATIENT ID", value: patient.patientId },
            { label: "DATE OF BIRTH", value: `${patient.dob} (${patient.age})` },
            { label: "GENDER", value: patient.gender },
            { label: "BLOOD GROUP", value: patient.bloodGroup },
            { label: "PHONE", value: patient.phone }
          ].map((field, idx) => (
            <div key={idx} className="space-y-1">
              <span className="text-[10px] font-extrabold text-slate-400 tracking-wider block">
                {field.label}
              </span>
              <span className="font-extrabold text-slate-800 block break-words">
                {field.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Sub Navigation Tabs ──────────────────────────────────────────── */}
      <div className="flex border-b border-slate-100 -mb-2">
        {["Medical Records", "Lab Results"].map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                if (tab === "Lab Results") setActiveSidebarItem("Lab Results");
              }}
              className={`px-6 py-2.5 text-xs font-bold tracking-wide border-b-2 transition-all cursor-pointer ${isActive
                  ? "border-[#002094] text-[#002094]"
                  : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* ── Section Header Row ───────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mt-2">
        <div className="flex items-center gap-2.5">
          <FileText className="w-5 h-5 text-[#002094]" />
          <h3 className="font-extrabold text-slate-800 text-sm tracking-wide uppercase">
            Recent Medical Documentation
          </h3>
        </div>
        <button
          onClick={handleDownloadFullHistory}
          className="px-5 py-2.5 bg-[#002094] hover:bg-[#001773] text-white font-bold text-xs tracking-wider uppercase rounded-xl flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg cursor-pointer"
        >
          <Download size={15} />
          <span>Download Full History</span>
        </button>
      </div>

      {/* ── Records Table ────────────────────────────────────────────────── */}
      <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-extrabold uppercase tracking-wider bg-slate-50/50">
                <th className="py-4 px-6 text-left">Date</th>
                <th className="py-4 px-6 text-left">Record Type</th>
                <th className="py-4 px-6 text-left">Doctor</th>
                <th className="py-4 px-6 text-left">Facility</th>
                <th className="py-4 px-6 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm font-semibold text-slate-700">
              {filteredRecords.length > 0 ? (
                filteredRecords.map((record) => (
                  <tr
                    key={record.id}
                    className="hover:bg-slate-50/50 transition-colors"
                  >
                    <td className="py-4 px-6 whitespace-nowrap text-slate-800 font-extrabold">
                      {record.date}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider ${getTypeBadgeStyle(record.type)}`}
                      >
                        {getTypeIcon(record.type)}
                        {record.type}
                      </span>
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap font-extrabold text-slate-800">
                      {record.doctor}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap text-slate-400 font-medium">
                      {record.facility}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap text-center">
                      <button
                        onClick={() => handleDownloadPDF(record)}
                        className="inline-flex items-center gap-1.5 text-[#002094] hover:underline font-extrabold text-xs cursor-pointer tracking-wide"
                      >
                        <FileText size={14} />
                        <span>Download PDF</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="py-10 text-center text-slate-400 font-bold text-xs">
                    No medical records found matching your query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Footer Dual Card Layout ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-stretch">

        {/* Security Card — 3/5 */}
        <div className="lg:col-span-3 bg-[#002094] text-white rounded-[24px] p-6 shadow-xl flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none" />
          <div>
            <h4 className="font-extrabold text-base leading-tight mb-2">
              Patient Security Guarantee
            </h4>
            <p className="text-blue-200 text-xs font-semibold leading-relaxed max-w-xl mb-6">
              HealingNestCare uses military-grade end-to-end encryption for all medical data storage
              and transmission. Your privacy is our priority, compliant with the latest global
              healthcare regulations.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 mt-auto">
            <div className="flex items-center gap-2 bg-white/10 border border-white/10 px-4 py-2.5 rounded-xl font-bold text-[10px] uppercase tracking-wider text-white">
              <Lock size={14} />
              <span>AES-256 Encrypted</span>
            </div>
            <div className="flex items-center gap-2 bg-white/10 border border-white/10 px-4 py-2.5 rounded-xl font-bold text-[10px] uppercase tracking-wider text-white">
              <ShieldCheck size={14} />
              <span>HIPAA Compliant</span>
            </div>
          </div>
        </div>

        {/* Missing Record Card — 2/5 */}
        <div className="lg:col-span-2 bg-white rounded-[24px] p-6 border border-slate-100 shadow-sm flex flex-col justify-between items-start">
          <div className="w-full">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3 mb-4">
              <Plus className="w-5 h-5 text-[#002094]" />
              <h3 className="font-extrabold text-slate-800 text-sm tracking-wide uppercase">
                Missing a Record?
              </h3>
            </div>
            <p className="text-xs text-slate-400 font-semibold leading-relaxed mb-6">
              If you had tests at an external facility, you can request an automated sync or
              manually upload the PDF documentation.
            </p>
          </div>
          <button
            onClick={handleRequestExternalRecords}
            className="w-full py-4 border-2 border-dashed border-slate-200 hover:border-blue-500/50 rounded-2xl flex items-center justify-center gap-2 text-slate-400 hover:text-[#002094] font-extrabold text-xs tracking-wide transition-all bg-white hover:bg-slate-50/50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Request External Records</span>
          </button>
        </div>

      </div>
    </div>
  );
}
