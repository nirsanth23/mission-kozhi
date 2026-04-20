import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { usePrescription } from "../context/PrescriptionContext.jsx";

export default function PatientHistory() {
  const { patientHistory } = usePrescription();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <button 
          onClick={() => navigate(-1)}
          className="group flex items-center gap-2 text-slate-400 hover:text-slate-900 font-bold transition-colors mb-8"
        >
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          Back to Prescriptions
        </button>

        <h1 className="text-3xl font-extrabold text-slate-900">Patient History</h1>

        <div className="mt-6 rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="divide-y divide-slate-200">
            {patientHistory.map((h, hi) => (
              <div key={`${h.pid}-${h.date}-${hi}`} className="px-8 py-6">
                <div className="grid grid-cols-[140px_140px_80px_160px_1fr] gap-4 text-[13px]">
                  <Meta label="Patient ID" value={h.pid} />
                  <Meta label="Doctor ID" value={h.doctorId} />
                  <Meta label="Age" value={String(h.age)} />
                  <Meta label="Date" value={h.date} />
                </div>

                <div className="mt-4 flex justify-end">
                  <Link
                    to={`/prescription/${h.pid}?source=finished&id=${h.dbId ?? ""}`}
                    className="text-xs font-bold text-primary hover:opacity-80"
                  >
                    View Details
                  </Link>
                </div>

                <div className="mt-6 grid grid-cols-[1.2fr_1.7fr_0.8fr_0.8fr] text-sm font-semibold text-slate-500">
                  <div>Medicine</div>
                  <div>Quantity</div>
                  <div>Duration</div>
                  <div className="text-right">Status</div>
                </div>

                <div className="mt-4 space-y-3">
                  {h.items.map((it, idx) => (
                    <div
                      key={`${hi}-${idx}`}
                      className="grid grid-cols-[1.2fr_1.7fr_0.8fr_0.8fr] items-start text-sm"
                    >
                      <div className="font-semibold text-slate-900">{it.medicine}</div>
                      <div className="text-slate-700">{it.qty}</div>
                      <div className="text-slate-700">{it.duration}</div>
                      <div className="text-right font-extrabold text-slate-900">
                        {it.status || "Finished"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {patientHistory.length === 0 ? (
              <div className="px-8 py-10 text-slate-500">No patient history yet.</div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function Meta({ label, value }) {
  return (
    <div>
      <p className="text-slate-400 font-semibold">{label}</p>
      <p className="text-slate-900 font-extrabold">{value}</p>
    </div>
  );
}
