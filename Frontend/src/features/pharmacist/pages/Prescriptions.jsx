import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { usePrescription } from "../context/PrescriptionContext.jsx";

function parseDateLike(value) {
  if (!value || typeof value !== "string") return Number.NEGATIVE_INFINITY;

  const monthMap = {
    Jan: 0,
    Feb: 1,
    Mar: 2,
    Apr: 3,
    May: 4,
    Jun: 5,
    Jul: 6,
    Aug: 7,
    Sep: 8,
    Oct: 9,
    Nov: 10,
    Dec: 11,
  };

  // Matches values like: "01 Dec 2021 10:25"
  const dtMatch = value.match(/^(\d{1,2})\s([A-Za-z]{3})\s(\d{4})(?:\s(\d{1,2}):(\d{2}))?$/);
  if (dtMatch) {
    const day = Number(dtMatch[1]);
    const month = monthMap[dtMatch[2]];
    const year = Number(dtMatch[3]);
    const hour = Number(dtMatch[4] || 0);
    const minute = Number(dtMatch[5] || 0);
    if (Number.isInteger(month)) {
      return new Date(year, month, day, hour, minute).getTime();
    }
  }

  // Matches values like: "03/12/2025" (dd/mm/yyyy)
  const slashMatch = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const day = Number(slashMatch[1]);
    const month = Number(slashMatch[2]) - 1;
    const year = Number(slashMatch[3]);
    return new Date(year, month, day).getTime();
  }

  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? Number.NEGATIVE_INFINITY : parsed;
}

export default function Prescriptions() {
  const { pendingPrescriptions, patientHistory } = usePrescription();

  const pendingRows = useMemo(() => {
    return pendingPrescriptions
      .map((p, idx) => ({
      id: `pending-${p.pid}-${idx}`,
      pid: p.pid,
      dateTime: p.dt || p.date || "-",
      doctor: p.doctorName || p.doctorId || "-",
      patient: p.patientName || "-",
      status: "Pending",
      sourceType: "Pending",
      canViewDetails: true,
      sortKey: parseDateLike(p.dt || p.date || ""),
      }))
      .sort((a, b) => b.sortKey - a.sortKey);
  }, [pendingPrescriptions]);

  const finishedRows = useMemo(() => {
    return patientHistory
      .map((h, idx) => ({
      id: `history-${h.pid}-${h.date}-${idx}`,
      pid: h.pid,
      dateTime: h.date || "-",
      doctor: h.doctorId || "-",
      patient: "-",
      status: "Finished",
      sourceType: "History",
      canViewDetails: false,
      sortKey: parseDateLike(h.date || ""),
      }))
      .sort((a, b) => b.sortKey - a.sortKey);
  }, [patientHistory]);

  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <h1 className="text-3xl font-extrabold text-slate-900">Prescription</h1>

        <div className="mt-6 space-y-6">
          <section className="rounded-2xl bg-white shadow-card">
            <div className="px-10 pb-8 pt-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-slate-900">Pending Prescriptions</h2>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">
                  {pendingRows.length}
                </span>
              </div>

            <div className="grid grid-cols-[140px_240px_160px_1fr_130px_120px] text-sm font-bold text-slate-800">
              <div>Patient ID</div>
              <div>Date &amp; Time</div>
              <div>Doctor</div>
              <div>Patient</div>
              <div>Status</div>
              <div className="text-right">Action</div>
            </div>

            <div className="mt-4 h-px bg-slate-200" />

            <div className="max-h-[620px] overflow-y-auto pr-2">
              {pendingRows.map((r, idx) => (
                <div key={r.id} className="py-5">
                  <div className="grid grid-cols-[140px_240px_160px_1fr_130px_120px] items-center text-sm text-slate-700">
                    <div className="font-medium">{r.pid}</div>
                    <div>{r.dateTime}</div>
                    <div>{r.doctor}</div>
                    <div>{r.patient}</div>
                    <div>
                      <span
                        className={[
                          "inline-flex rounded-full px-3 py-1 text-xs font-semibold",
                          r.status === "Pending"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-emerald-100 text-emerald-700",
                        ].join(" ")}
                      >
                        {r.status}
                      </span>
                    </div>

                    <div className="text-right">
                      <Link
                        to={`/prescription/${r.pid}`}
                        className="inline-flex items-center gap-1 font-semibold text-sky-500 hover:text-sky-600"
                      >
                        View <ChevronRight size={16} />
                      </Link>
                    </div>
                  </div>

                  {idx !== pendingRows.length - 1 ? <div className="mt-5 h-px bg-slate-100" /> : null}
                </div>
              ))}

              {pendingRows.length === 0 ? (
                <div className="py-16 text-center text-slate-500">No pending prescriptions.</div>
              ) : null}
            </div>
          </div>
          </section>

          <section className="rounded-2xl bg-white shadow-card">
            <div className="px-10 pb-8 pt-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-slate-900">Finished Prescriptions</h2>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                  {finishedRows.length}
                </span>
              </div>

              <div className="grid grid-cols-[140px_240px_160px_1fr_130px_120px] text-sm font-bold text-slate-800">
                <div>Patient ID</div>
                <div>Date &amp; Time</div>
                <div>Doctor</div>
                <div>Patient</div>
                <div>Status</div>
                <div className="text-right">Action</div>
              </div>

              <div className="mt-4 h-px bg-slate-200" />

              <div className="max-h-[620px] overflow-y-auto pr-2">
                {finishedRows.map((r, idx) => (
                  <div key={r.id} className="py-5">
                    <div className="grid grid-cols-[140px_240px_160px_1fr_130px_120px] items-center text-sm text-slate-700">
                      <div className="font-medium">{r.pid}</div>
                      <div>{r.dateTime}</div>
                      <div>{r.doctor}</div>
                      <div>{r.patient}</div>
                      <div>
                        <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                          {r.status}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          {r.sourceType}
                        </span>
                      </div>
                    </div>

                    {idx !== finishedRows.length - 1 ? <div className="mt-5 h-px bg-slate-100" /> : null}
                  </div>
                ))}

                {finishedRows.length === 0 ? (
                  <div className="py-16 text-center text-slate-500">No finished prescriptions.</div>
                ) : null}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
