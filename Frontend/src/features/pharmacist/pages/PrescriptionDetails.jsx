import React, { useMemo, useState, useEffect } from "react";
import { useNavigate, useParams, useSearchParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  User,
  Stethoscope,
  Hash,
  Calendar,
  Clock,
  AlertTriangle,
  Printer,
  CheckCircle,
  FileText,
  Info,
  ShieldCheck,
  AlertCircle,
  CreditCard,
  Banknote
} from "lucide-react";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import { resolvePrescriptionDetailsData } from "../utils/prescriptionViewModels.js";
import { calculatePrescriptionBill } from "../utils/prescriptionBilling.js";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import customSwal from "../../../utils/customSwal.js";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import ConfirmDisposalModal from "../components/ConfirmDisposalModal.jsx";
import Breadcrumbs from "../components/Breadcrumbs.jsx";

const formatDosageInstructions = (item) => {
  const doses = [];
  if (item.morningDose && item.morningDose !== "0") doses.push(`${item.morningDose} in the morning`);
  if (item.afternoonDose && item.afternoonDose !== "0") doses.push(`${item.afternoonDose} in the afternoon`);
  if (item.nightDose && item.nightDose !== "0") doses.push(`${item.nightDose} at night`);

  if (doses.length === 0) {
    return "As directed by physician";
  }

  let base = doses.join(", ");
  if (item.mealTime) {
    base += ` (${item.mealTime})`;
  }
  return base;
};

const formatDateTime = (isoString) => {
  if (!isoString) return "-";
  try {
    return new Date(isoString).toLocaleString("en-GB", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit", hour12: true
    });
  } catch (e) {
    return "-";
  }
};

const labelCls = "block text-[10px] font-black text-slate-400 uppercase tracking-widest";
const valCls = "text-xs font-black text-slate-800";

export default function PrescriptionDetails() {
  const { pid } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { pendingPrescriptions, getPendingByPid, patientHistory, submitDispense, cancelPrescription } = usePrescription();
  const { medicines } = useMedicines();

  const [patientDetails, setPatientDetails] = useState(null);
  const [doctorDetails, setDoctorDetails] = useState(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  const source = searchParams.get("source");
  const historyIdParam = searchParams.get("id");
  const historyId = historyIdParam ? Number(historyIdParam) : null;

  const { data, isDispensed, isCancelled } = useMemo(
    () =>
      resolvePrescriptionDetailsData({
        pid,
        source,
        historyId,
        getPendingByPid,
        patientHistory,
        pendingPrescriptions,
      }),
    [pid, source, historyId, getPendingByPid, patientHistory, pendingPrescriptions]
  );

  const subtotal = useMemo(() => {
    if (!data?.items) return 0;
    return data.items.reduce((sum, item) => sum + (item.lineTotal || 0), 0);
  }, [data?.items]);

  const hasAmoxicillin = useMemo(() => {
    if (!data?.items) return false;
    return data.items.some(item =>
      item.medicine && item.medicine.toLowerCase().includes("amoxicillin")
    );
  }, [data?.items]);

  const displayTotal = useMemo(() => {
    if (isDispensed || isCancelled) {
      return data?.billedAmount || 0;
    }
    return subtotal;
  }, [isDispensed, isCancelled, data?.billedAmount, subtotal]);

  const bill = useMemo(() => {
    if (!data?.items) return { lineItems: [], total: 0, outOfStockItems: [], hasInsufficientStock: false };
    const computed = calculatePrescriptionBill(data.items, medicines);
    return {
      ...computed,
      total: (isDispensed || isCancelled) ? (data?.billedAmount ?? computed.total) : computed.total
    };
  }, [data?.items, data?.billedAmount, medicines, isDispensed, isCancelled]);

  const [isVerified, setIsVerified] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("Cash");

  useEffect(() => {
    if (isDispensed || isCancelled) {
      if (data?.paymentMethod || data?.paymentType) {
        setPaymentMethod(data.paymentMethod || data.paymentType);
      }
    }
  }, [data?.id, data?.dbId, isDispensed, isCancelled]);

  useEffect(() => {
    if (isDispensed || isCancelled) {
      setIsVerified(true);
      setIsPaid(true);
    }
  }, [isDispensed, isCancelled]);

  useEffect(() => {
    if (!data) return;

    const getAuthHeader = () => {
      try {
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
        return session?.token ? { Authorization: `Bearer ${session.token}` } : null;
      } catch (e) {
        return null;
      }
    };

    const fetchDetails = async () => {
      const headers = getAuthHeader();
      if (!headers) return;

      // Fetch Patient Details
      if (data.pid) {
        try {
          const res = await fetch(`/api/patients/${data.pid}`, { headers });
          if (res.ok) {
            const pData = await res.json();
            setPatientDetails(pData);
          }
        } catch (e) {
          console.error("Error fetching patient details:", e);
        }
      }

      // Fetch Doctor Details
      if (data.doctorId) {
        try {
          const res = await fetch(`/api/doctors`, { headers });
          if (res.ok) {
            const docs = await res.json();
            const matchingDoc = docs.find((d) => d.doctorId === data.doctorId || d.name === data.doctorName);
            if (matchingDoc) {
              setDoctorDetails(matchingDoc);
            }
          }
        } catch (e) {
          console.error("Error fetching doctor details:", e);
        }
      }

      // Fetch Prescription Details (to sync latest server state like paymentMethod for dispensed records)
      const rxId = data.dbId || historyId;
      if (rxId && (isDispensed || isCancelled)) {
        try {
          const res = await fetch(`/api/pharmacist/prescriptions/${rxId}`, { headers });
          if (res.ok) {
            const rxData = await res.json();
            if (rxData?.paymentMethod || rxData?.paymentType) {
              setPaymentMethod(rxData.paymentMethod || rxData.paymentType);
            }
          }
        } catch (e) {
          console.error("Error fetching prescription details:", e);
        }
      }
    };

    fetchDetails();
  }, [data?.pid, data?.doctorId, data?.doctorName, data?.dbId, historyId, isDispensed, isCancelled]);

  const getInitials = (name) => {
    if (!name) return "";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white p-10 rounded-[32px] shadow-xl border border-slate-100 text-center max-w-md">
          <h2 className="text-2xl font-black text-slate-900">Prescription Not Found</h2>
          <button onClick={() => navigate(-1)} className="mt-6 font-bold text-[#061E8A] underline">Go Back</button>
        </div>
      </div>
    );
  }

  const handleSubmit = async () => {
    if (bill.hasInsufficientStock) {
      const shortageNames = bill.outOfStockItems.map(i => `${i.medicine || i.medicineName} (${i.availableStock} avail)`).join(", ");
      customSwal.error("Insufficient Stock", `Cannot dispense: Insufficient stock for ${shortageNames}. Please replenish inventory.`);
      return;
    }

    try {
      await submitDispense(data.pid, bill.total, paymentMethod);
      await customSwal.success("Prescription Dispensed", `Prescription has been dispensed successfully via ${paymentMethod}.`);
      navigate("/prescriptions?tab=finished");
    } catch (err) {
      const errMsg = err?.response?.data?.message || err?.response?.data?.error || err?.message || "Failed to dispense prescription.";
      customSwal.error("Dispense Failed", errMsg);
    }
  };

  const handlePrintPDF = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });

    // --- HEADER ---
    // Top primary accent bar
    doc.setFillColor(15, 46, 107); // #061E8A
    doc.rect(0, 0, 595, 15, "F");

    // Hospital Name & Contact Info
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(15, 46, 107);
    doc.text("HEALING NEST HOSPITAL", 40, 45);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139); // Slate-500
    doc.text("123 Healthcare Boulevard, Sector 4, Wellness City", 40, 58);
    doc.text("Phone: +91 98765 43210 | Email: contact@healingnest.com", 40, 70);

    // Document Title (Right-aligned)
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(15, 46, 107);
    doc.text("PRESCRIPTION RECEIPT", 555, 45, { align: "right" });

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(29, 78, 216); // Blue-700
    doc.text(`RX ID: RX-${data.dbId || data.pid || "-"}`, 555, 58, { align: "right" });

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    const currentDate = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    doc.text(`Date: ${currentDate}`, 555, 70, { align: "right" });

    // Divider Line
    doc.setDrawColor(226, 232, 240); // Slate-200
    doc.setLineWidth(1);
    doc.line(40, 80, 555, 80);

    // --- PATIENT & PRESCRIBER DETAILS ---
    // Column 1: Patient Details
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 46, 107);
    doc.text("PATIENT DETAILS", 40, 100);
    doc.line(40, 103, 130, 103); // mini underline

    const patientAllergies = data.allergies || patientDetails?.allergies || "";
    const patientInfo = [
      { label: "Name:", val: data.patientName || patientDetails?.name || "-" },
      { label: "Patient ID:", val: data.pid || patientDetails?.patientId || "-" },
      { label: "Gender:", val: patientDetails?.gender || "Not Provided" },
      { label: "Contact:", val: patientDetails?.mobileNumber || "Not Provided" },
      { label: "Allergies:", val: patientAllergies || "No known allergies" },
    ];

    let patientY = 118;
    patientInfo.forEach((info) => {
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(148, 163, 184); // Slate-400
      doc.text(info.label, 40, patientY);

      doc.setFont("Helvetica", "normal");
      if (info.label === "Allergies:" && data.allergies && data.allergies.toLowerCase() !== "none") {
        doc.setTextColor(220, 38, 38); // Red-600 for active allergies
      } else {
        doc.setTextColor(51, 65, 85); // Slate-700
      }
      doc.setFontSize(9);
      doc.text(String(info.val), 100, patientY);
      patientY += 14;
    });

    // Column 2: Prescriber Details
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 46, 107);
    doc.text("PRESCRIBER DETAILS", 320, 100);
    doc.line(320, 103, 430, 103); // mini underline

    const docInfo = [
      { label: "Physician:", val: data.doctorName || doctorDetails?.name || "-" },
      { label: "Qualifications:", val: doctorDetails?.qualifications || "Not Provided" },
      { label: "Designation:", val: doctorDetails?.specialization || "Not Provided" },
      { label: "Contact:", val: doctorDetails?.phone || "Not Provided" },
      { label: "Status:", val: isDispensed ? "Dispensed" : "Pending" },
    ];

    let docY = 118;
    docInfo.forEach((info) => {
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(148, 163, 184); // Slate-400
      doc.text(info.label, 320, docY);

      doc.setFont("Helvetica", "normal");
      if (info.label === "Status:") {
        const [r, g, b] = isDispensed ? [16, 185, 129] : [245, 158, 11];
        doc.setTextColor(r, g, b); // Green vs Amber
      } else {
        doc.setTextColor(51, 65, 85); // Slate-700
      }
      doc.setFontSize(9);
      doc.text(String(info.val), 395, docY);
      docY += 14;
    });

    // Divider Line before table
    doc.line(40, 195, 555, 195);

    // --- MEDICINES TABLE ---
    autoTable(doc, {
      startY: 205,
      head: [["Medicine", "Form", "Qty", "Duration", "Unit Price (Rs)", "Total (Rs)"]],
      body: (bill.lineItems || []).map((item) => [
        item.medicine || "-",
        item.dosageForm || "Capsule",
        item.qty || "-",
        item.duration || "-",
        `Rs ${Number(item.unitPrice || 0).toFixed(2)}`,
        `Rs ${Number(item.lineTotal || 0).toFixed(2)}`,
      ]),
      styles: {
        fontSize: 8.5,
        cellPadding: 5,
        font: "Helvetica",
      },
      headStyles: {
        fillColor: [15, 46, 107], // #061E8A
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      columnStyles: {
        4: { halign: "right" },
        5: { halign: "right" },
      },
      theme: "striped",
      margin: { left: 40, right: 40 },
    });

    const finalY = doc.lastAutoTable.finalY;

    // --- PRICING SUMMARY & NOTES ---
    const summaryY = finalY + 25;

    // Additional Notes (Left side)
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(15, 46, 107);
    doc.text("Dosage Instructions & Notes:", 40, summaryY);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);

    const notesText = data.notes || "No additional notes provided.";
    const splitNotes = doc.splitTextToSize(notesText, 260);
    doc.text(splitNotes, 40, summaryY + 12);

    const notesHeight = splitNotes.length * 9.5;
    const instructions = [
      "• Take medicines exactly as prescribed by your doctor.",
      "• Do not skip doses and complete the full course.",
      "• Store in a cool, dry place away from direct sunlight."
    ];
    doc.text(instructions, 40, summaryY + 15 + notesHeight + 5);

    // Pricing Summary (Right side)
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Payment Mode: ${paymentMethod}`, 380, summaryY + 2);

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15, 46, 107);
    doc.text("Grand Total:", 380, summaryY + 16);

    // Pricing Values (Right-aligned)
    doc.setFontSize(10.5);
    doc.setTextColor(29, 78, 216);
    doc.text(`Rs ${bill.total.toFixed(2)}`, 555, summaryY + 16, { align: "right" });

    // --- SIGNATURES ---
    let sigY = Math.max(summaryY + 15 + notesHeight + 5 + 40, summaryY + 85);
    if (sigY + 40 > 800) {
      doc.addPage();
      sigY = 60;
    }

    doc.setDrawColor(203, 213, 225); // Slate-300
    doc.setLineWidth(0.75);
    doc.line(40, sigY, 180, sigY);
    doc.line(415, sigY, 555, sigY);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("Doctor's Signature", 110, sigY + 12, { align: "center" });
    doc.text("Pharmacist's Signature", 485, sigY + 12, { align: "center" });

    // --- PAGE FOOTER & NUMBERS ---
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184); // Slate-400
      doc.text("Healing Nest Hospital • Automated Prescription & Invoice Receipt", 40, 820);
      doc.text(`Page ${i} of ${pageCount}`, 555, 820, { align: "right" });
    }

    // Save File
    const fileName = `prescription-receipt-RX-${data.dbId || data.pid || "unknown"}.pdf`;
    doc.save(fileName);
  };

  const handleCancelPrescription = () => {
    setIsCancelModalOpen(true);
  };

  const labelCls = "text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-0.5";
  const valCls = "text-xs font-bold text-slate-800";

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">

        {/* TOP BREADCRUMB / GO BACK ROW */}
        <div className="flex justify-between items-center bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
          <Link
            to={isCancelled ? "/prescriptions?tab=cancelled" : isDispensed ? "/prescriptions?tab=finished" : "/prescriptions"}
            className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors text-xs font-bold"
          >
            <ArrowLeft size={16} /> Back to Prescription list
          </Link>
          <div className="flex gap-3">
            {!isDispensed && !isCancelled && (
              <button
                type="button"
                onClick={handleCancelPrescription}
                className="px-4 py-2 border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                Cancel Prescription
              </button>
            )}
            <button
              onClick={() => navigate(-1)}
              className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold transition-all shadow-sm"
            >
              Go Back
            </button>
          </div>
        </div>

        {/* Breadcrumb Header Nav */}
        <Breadcrumbs
          items={[
            { label: "Prescriptions", to: isCancelled ? "/prescriptions?tab=cancelled" : isDispensed ? "/prescriptions?tab=finished" : "/prescriptions" },
            { label: `RX-${data?.dbId || data?.pid || "Record"}` },
          ]}
        />

        {/* Prescription Metadata Sub-header Bar */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold text-[#061E8A]">Prescription Details</h1>
              <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded border ${
                isCancelled
                  ? 'bg-red-50 text-red-600 border-red-100'
                  : isDispensed
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                    : 'bg-amber-50 text-amber-600 border-amber-100'
                }`}>
                {isCancelled ? "Cancelled" : isDispensed ? "Dispensed" : "Pending"}
              </span>
            </div>
            <p className="text-slate-500 text-xs font-medium mt-1">Prescribed on {data.date || "Today"}</p>
          </div>

          <div className="bg-white px-6 py-3 rounded-xl shadow-sm border border-slate-100 grid grid-cols-4 gap-8">
            <div>
              <span className={labelCls}>RX ID</span>
              <span className="text-xs font-extrabold text-blue-700">RX-{data.dbId || data.pid}</span>
            </div>
            <div>
              <span className={labelCls}>STATUS</span>
              <span className={`text-xs font-extrabold ${
                isCancelled ? 'text-red-600' : isDispensed ? 'text-emerald-600' : 'text-amber-600'
              }`}>
                {isCancelled ? "Cancelled" : isDispensed ? "Dispensed" : "Pending"}
              </span>
            </div>
            <div><span className={labelCls}>ISSUE DATE</span><span className={valCls}>{data.date || "Today, 10 May 2024"}</span></div>
            <div><span className={labelCls}>PRESCRIPTION TYPE</span><span className="text-xs font-extrabold text-slate-800">New Prescription</span></div>
          </div>
        </div>

        {/* Master Column Blueprint */}
        <div className="grid grid-cols-12 gap-6 items-start">

          {/* LEFT 8-COLUMNS MAIN GRID CANVAS */}
          <div className="col-span-12 lg:col-span-8 space-y-6">

            {/* Patient & Doctor Demographic Split Card Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Patient Block */}
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xs font-extrabold text-[#061E8A] uppercase tracking-wider flex items-center gap-1.5">
                    <User size={14} /> Patient Details
                  </h3>
                </div>
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 shrink-0 border border-slate-200">
                    {getInitials(data.patientName || patientDetails?.name) || "AS"}
                  </div>
                  <div className="grid grid-cols-2 gap-y-3 gap-x-4 w-full">
                    <div><span className={labelCls}>Name</span><span className="text-xs font-extrabold text-slate-800">{data.patientName || patientDetails?.name || "-"}</span></div>
                    <div><span className={labelCls}>Contact</span><span className={valCls}>{patientDetails?.mobileNumber || "Not Provided"}</span></div>
                    <div><span className={labelCls}>Patient ID</span><span className={valCls}>{data.pid || patientDetails?.patientId || "-"}</span></div>
                    <div><span className={labelCls}>Gender</span><span className="text-xs font-extrabold text-slate-800">{patientDetails?.gender || "Not Provided"}</span></div>
                  </div>
                </div>
              </div>

              {/* Doctor Block */}
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xs font-extrabold text-[#061E8A] uppercase tracking-wider flex items-center gap-1.5">
                    <Stethoscope size={14} /> Doctor Details
                  </h3>
                </div>
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 shrink-0 border border-slate-200">
                    {getInitials(data.doctorName || doctorDetails?.name) || "PN"}
                  </div>
                  <div className="grid grid-cols-2 gap-y-3 gap-x-4 w-full">
                    <div><span className={labelCls}>Name</span><span className="text-xs font-extrabold text-slate-800">{data.doctorName || doctorDetails?.name || "-"}</span></div>
                    <div><span className={labelCls}>Contact</span><span className={valCls}>{doctorDetails?.phone || "Not Provided"}</span></div>
                    <div><span className={labelCls}>Designation</span><span className={valCls}>{doctorDetails?.specialization || "Not Provided"}</span></div>
                    <div><span className={labelCls}>Qualifications</span><span className={valCls}>{doctorDetails?.qualifications || "Not Provided"}</span></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Medicine Items Data Table Sheet */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/40">
                <h3 className="text-xs font-extrabold text-[#061E8A] uppercase tracking-wider flex items-center gap-1.5">
                  <FileText size={14} /> Medicine List
                </h3>
              </div>
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/50 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-3">Medicine</th>
                    <th className="px-4 py-3">Form</th>
                    <th className="px-4 py-3">Prescribed Qty</th>
                    <th className="px-4 py-3">Available Stock</th>
                    <th className="px-4 py-3">Stock Status</th>
                    <th className="px-4 py-3">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-slate-700 font-bold">
                  {bill.lineItems.map((item, idx) => (
                    <tr
                      key={idx}
                      className={`transition-colors ${
                        item.isOutOfStock && !isDispensed
                          ? "bg-rose-50/60 hover:bg-rose-50"
                          : "hover:bg-slate-50/50"
                      }`}
                    >
                      <td className="px-6 py-4">
                        <p className="text-slate-900 font-bold">{item.medicine || item.medicineName}</p>
                        {item.strength && (
                          <p className="text-[10px] text-slate-400 font-normal mt-0.5">{item.strength}</p>
                        )}
                      </td>
                      <td className="px-4 py-4 text-slate-500 font-medium">{item.dosageForm || "Capsule"}</td>
                      <td className="px-4 py-4 text-slate-900 font-extrabold">{item.qty}</td>
                      <td className="px-4 py-4">
                        <span
                          className={`font-black ${
                            item.isOutOfStock && !isDispensed
                              ? "text-rose-600 font-extrabold"
                              : "text-emerald-600 font-bold"
                          }`}
                        >
                          {item.availableStock !== undefined ? `${item.availableStock} Units` : "-"}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        {item.isOutOfStock && !isDispensed ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-black uppercase bg-rose-100 text-rose-700 border border-rose-200">
                            <AlertCircle size={10} /> Insufficient Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-50 text-emerald-600 border border-emerald-100">
                            <CheckCircle size={10} /> In Stock
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-slate-600">{item.duration || "4 Days"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Instruction Panels Split Deck */}
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h4 className="text-xs font-extrabold text-[#061E8A] uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <Info size={14} /> Dosage Instructions
                </h4>
                <ul className="space-y-3 text-xs text-slate-500 font-semibold">
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500">✔</span>
                    <span>Take medicines exactly as prescribed by your doctor.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500">✔</span>
                    <span>Do not skip doses and complete the full course.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500">✔</span>
                    <span>Store in a cool, dry place away from direct sunlight.</span>
                  </li>
                </ul>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h4 className="text-xs font-extrabold text-[#061E8A] uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <FileText size={14} /> Additional Notes
                </h4>
                <p className="text-xs text-slate-600 font-medium leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                  {data.notes || "No additional notes provided."}
                </p>
              </div>
            </div>

          </div>

          {/* RIGHT 4-COLUMNS SYSTEM SIDEBAR TRACK: Timeline & Billing */}
          <div className="col-span-12 lg:col-span-4 space-y-6">

            {/* Context Cancelled Notice Window */}
            {isCancelled && (
              <div className="p-5 rounded-2xl border bg-red-50 border-red-200 text-red-900 space-y-2.5">
                <div className="flex gap-2.5 items-start">
                  <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={18} />
                  <div className="w-full">
                    <h4 className="text-xs font-black uppercase tracking-wider text-red-800">
                      Prescription Cancelled
                    </h4>
                    <p className="text-[11px] font-semibold mt-1 leading-relaxed text-red-700">
                      This prescription was cancelled and removed from the active dispensing queue.
                    </p>
                    {(data.cancellationReason || data.notes) && (
                      <div className="mt-2.5 bg-white/80 p-2.5 rounded-xl border border-red-200/80 text-xs font-medium text-red-900">
                        <span className="font-bold text-red-800">Cancellation Note / Reason: </span>
                        <span>{data.cancellationReason || data.notes}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Context Stock Shortage Warning Window */}
            {bill.hasInsufficientStock && !isDispensed && !isCancelled && (
              <div className="p-5 rounded-2xl border bg-rose-50 border-rose-200 text-rose-900 space-y-2.5">
                <div className="flex gap-2.5 items-start">
                  <AlertCircle className="text-rose-600 shrink-0 mt-0.5" size={18} />
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-rose-800">
                      Inventory Shortage Detected
                    </h4>
                    <p className="text-[11px] font-semibold mt-1 leading-relaxed text-rose-700">
                      Prescribed quantity exceeds available pharmacy inventory. Dispensing is locked until stock is replenished.
                    </p>
                    <ul className="mt-2 space-y-1 text-[11px] font-bold text-rose-800">
                      {bill.outOfStockItems.map((item, i) => (
                        <li key={i} className="flex items-center justify-between bg-white/80 px-2.5 py-1 rounded-lg border border-rose-200/60">
                          <span>{item.medicine || item.medicineName}</span>
                          <span>Need: <strong>{item.quantity}</strong> | In Stock: <span className="text-rose-700 font-black">{item.availableStock}</span></span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Dispensing Checklist Module */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-xs font-black text-[#061E8A] uppercase tracking-wider mb-5 flex items-center gap-1.5">
                <Clock size={14} /> Dispensing Checklist
              </h3>
              <div className="space-y-2">

                {/* 1. Prescription Created */}
                <div className="flex gap-3 items-center p-1">
                  <input
                    type="checkbox"
                    checked={true}
                    onChange={() => { }}
                    onClick={(e) => e.preventDefault()}
                    className="w-4 h-4 text-emerald-600 accent-emerald-600 bg-white border-slate-300 rounded cursor-default focus:ring-emerald-500"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800">Prescription Created</p>
                    <p className="text-[10px] text-slate-400 font-medium">{data.date || "10 May 2024"}</p>
                  </div>
                </div>

                {/* 2. Verified by Pharmacist */}
                <div className="flex gap-3 items-center p-1">
                  <input
                    type="checkbox"
                    id="verify-rx"
                    checked={isCancelled ? false : isVerified}
                    disabled={isDispensed || isCancelled}
                    onChange={(e) => setIsVerified(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 accent-emerald-600 bg-white border-slate-400 rounded focus:ring-emerald-500 cursor-pointer disabled:cursor-not-allowed"
                  />
                  <label htmlFor="verify-rx" className="cursor-pointer disabled:cursor-not-allowed">
                    <p className={`text-xs font-bold ${isCancelled ? 'text-slate-400 line-through' : isVerified ? 'text-emerald-700' : 'text-slate-800'}`}>
                      {isCancelled ? "Verification Cancelled" : isVerified ? "Prescription Verified" : "Verify prescription details"}
                    </p>
                  </label>
                </div>

                {/* 3. Bill Paid */}
                <div className="flex gap-3 items-center p-1">
                  <input
                    type="checkbox"
                    id="pay-bill"
                    checked={isCancelled ? false : isPaid}
                    disabled={isDispensed || isCancelled}
                    onChange={(e) => setIsPaid(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 accent-emerald-600 bg-white border-slate-400 rounded focus:ring-emerald-500 cursor-pointer disabled:cursor-not-allowed"
                  />
                  <label htmlFor="pay-bill" className="cursor-pointer disabled:cursor-not-allowed">
                    <p className={`text-xs font-bold ${isCancelled ? 'text-slate-400 line-through' : isPaid ? 'text-emerald-700' : 'text-slate-800'}`}>
                      {isCancelled ? "Payment Voided" : isPaid ? "Bill Paid" : "Mark bill as paid"}
                    </p>
                  </label>
                </div>

                {/* 4. Payment Method Selection (Card / Cash) */}
                {!isCancelled && (
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">
                      Payment Mode
                    </label>
                    {isDispensed ? (
                      <div className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                        <span className="text-xs font-bold text-slate-500">Paid Via</span>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                          paymentMethod === "Card"
                            ? "bg-blue-50 text-[#061E8A] border border-blue-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}>
                          {paymentMethod === "Card" ? <CreditCard size={13} /> : <Banknote size={13} />}
                          {paymentMethod}
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentMethod("Cash");
                            if (!isPaid) setIsPaid(true);
                          }}
                          className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                            paymentMethod === "Cash"
                              ? "bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs ring-1 ring-emerald-500"
                              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          <Banknote size={15} className={paymentMethod === "Cash" ? "text-emerald-600" : "text-slate-400"} />
                          <span>Cash</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentMethod("Card");
                            if (!isPaid) setIsPaid(true);
                          }}
                          className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                            paymentMethod === "Card"
                              ? "bg-blue-50 border-[#061E8A] text-[#061E8A] shadow-xs ring-1 ring-[#061E8A]"
                              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          <CreditCard size={15} className={paymentMethod === "Card" ? "text-[#061E8A]" : "text-slate-400"} />
                          <span>Card</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>

            {/* Context Clinical Alert Warning Window */}
            {(() => {
              const allergiesVal = data.allergies || patientDetails?.allergies || "";
              const hasAllergies = allergiesVal && allergiesVal.trim().toLowerCase() !== "none" && allergiesVal.trim() !== "";
              return (
                <div className={`p-5 rounded-2xl border space-y-3 ${hasAllergies ? "bg-red-50 border-red-100" : "bg-emerald-50 border-emerald-100"}`}>
                  <div className="flex gap-3 items-start">
                    {hasAllergies
                      ? <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={16} />
                      : <CheckCircle className="text-emerald-500 shrink-0 mt-0.5" size={16} />}
                    <div>
                      <h4 className={`text-xs font-black uppercase tracking-wider ${hasAllergies ? "text-red-700" : "text-emerald-700"}`}>
                        Allergy Status
                      </h4>
                      <p className={`text-[11px] font-semibold mt-1 leading-relaxed ${hasAllergies ? "text-red-600" : "text-emerald-600"}`}>
                        {hasAllergies
                          ? `Patient is allergic to ${allergiesVal}.`
                          : "No known allergies recorded."}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Invoiced Accounting Summary Panel Box */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-xs font-black text-[#061E8A] uppercase tracking-wider mb-4">Prescription Summary</h3>
              <div className="space-y-2 text-xs font-medium text-slate-600 pb-3 border-b border-slate-100">
                <div className="flex justify-between">
                  <span>Total Items</span>
                  <span className="font-bold text-slate-800">{bill.lineItems.length} {bill.lineItems.length === 1 ? 'Item' : 'Items'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Payment Mode</span>
                  <span className="font-extrabold text-[#061E8A] bg-blue-50 px-2 py-0.5 rounded text-[11px] border border-blue-100 flex items-center gap-1">
                    {paymentMethod === "Card" ? <CreditCard size={12} /> : <Banknote size={12} />}
                    {paymentMethod}
                  </span>
                </div>
              </div>
              <div className="pt-4 flex justify-between items-baseline">
                <span className="text-xs font-extrabold text-slate-800">Total Amount</span>
                <span className="text-xl font-black text-[#061E8A]">Rs {bill.total.toFixed(2)}</span>
              </div>
            </div>

          </div>
        </div>

        {/* BOTTOM GLOBAL FORM DISPATCH FOOTER ROW */}
        <div className="mt-8 flex flex-col sm:flex-row justify-between items-center bg-white border border-slate-100 rounded-2xl p-4 gap-4 shadow-sm">
          <button
            type="button"
            onClick={handlePrintPDF}
            className="flex items-center gap-2 border border-slate-200 px-4 py-2 bg-white rounded-xl text-xs font-bold text-slate-600 shadow-sm hover:bg-slate-50 transition-all"
          >
            <Printer size={16} /> Print Prescription
          </button>
          {isCancelled ? (
            <div className="flex items-center gap-2 px-5 py-2.5 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-600 shadow-sm animate-fade-in-up">
              <AlertTriangle size={16} className="text-red-500" />
              Prescription Cancelled
            </div>
          ) : isDispensed ? (
            <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-100 rounded-xl text-xs font-bold text-emerald-600 shadow-sm animate-fade-in-up">
              <CheckCircle size={16} className="text-emerald-500" />
              Dispensed Successfully
            </div>
          ) : (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleCancelPrescription}
                className="px-5 py-2.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-xl text-xs font-bold transition-all border border-red-100"
              >
                Cancel Prescription
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!isVerified || !isPaid || bill.hasInsufficientStock}
                className={`px-6 py-2.5 text-white rounded-xl text-xs font-bold shadow-lg transition-all ${
                  bill.hasInsufficientStock
                    ? 'bg-rose-600 shadow-rose-900/10 cursor-not-allowed opacity-90'
                    : (!isVerified || !isPaid)
                      ? 'bg-slate-300 shadow-none cursor-not-allowed text-slate-500'
                      : 'bg-[#061E8A] shadow-blue-900/10 hover:bg-[#04155f]'
                  }`}
              >
                {bill.hasInsufficientStock ? 'Cannot Dispense (Insufficient Stock)' : 'Proceed to Dispense →'}
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Confirm Disposal Modal */}
      <ConfirmDisposalModal
        open={isCancelModalOpen}
        title="Cancel Prescription"
        message="Are you sure you want to cancel this prescription? This action will soft-delete the record and log it in the Disposal Report."
        type="prescription"
        onConfirm={async (reason) => {
          try {
            await cancelPrescription(data.dbId, reason);
            setIsCancelModalOpen(false);
            await customSwal.success("Prescription Cancelled", "Prescription cancelled successfully.");
            navigate("/prescriptions?tab=cancelled");
          } catch (error) {
            console.error("Failed to cancel prescription", error);
            customSwal.error("Cancellation Failed", "Failed to cancel prescription.");
          }
        }}
        onCancel={() => setIsCancelModalOpen(false)}
      />
    </div>
  );
}

// Sidebar Steps Visual Node Component
function TimelineStep({ title, desc, completed, current }) {
  return (
    <div className="flex gap-4 relative z-10">
      <div className={`w-4.5 h-4.5 rounded-full flex items-center justify-center shrink-0 border-2 bg-white ${completed ? 'border-emerald-500 text-emerald-500' :
        current ? 'border-blue-600 text-blue-600 shadow-sm' : 'border-slate-200'
        }`}>
        {completed && <CheckCircle size={10} fill="currentColor" className="text-white" />}
        {current && <div className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
      </div>
      <div>
        <p className={`text-xs font-bold ${current ? 'text-blue-700' : 'text-slate-800'}`}>{title}</p>
        <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{desc}</p>
      </div>
    </div>
  );
}
