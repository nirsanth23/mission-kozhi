import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";

export default function PrescriptionDetails() {
  const { pid } = useParams();
  const navigate = useNavigate();

  const { getPendingByPid, patientHistory, submitDispense } = usePrescription();

  const data = getPendingByPid(pid);

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F9F9F9]">
        <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6">
          <div className="rounded-2xl bg-white p-10 shadow-card">
            <h2 className="text-xl font-extrabold text-slate-900">Prescription not found</h2>
            <p className="mt-2 text-slate-600">
              This prescription is not in Pending list (maybe already submitted).
            </p>
          </div>
        </div>
      </div>
    );
  }

  const historyForPid = patientHistory.filter((h) => h.pid === data.pid);

  const handleSubmit = () => {
    submitDispense(data.pid);
    navigate("/patient-history"); // your requirement
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        {/* TOP ROW */}
        <div className="grid grid-cols-12 gap-6">
          {/* Left big card */}
          <div className="col-span-12 lg:col-span-8 rounded-2xl bg-white shadow-card">
            {/* Top meta row */}
            <div className="grid grid-cols-6 gap-4 px-8 py-6 text-[13px]">
              <Meta label="Patient ID" value={data.pid} />
              <Meta label="Patient Name" value={data.patientName} />
              <Meta label="Doctor ID" value={data.doctorId} />
              <Meta label="Doctor Name" value={data.doctorName} />
              <Meta label="Age" value={String(data.age)} />
              <Meta label="Date" value={data.date} alignRight />
            </div>

            <div className="h-px bg-slate-200" />

            {/* Medicine table like Figma */}
            <div className="grid grid-cols-[1.2fr_1.7fr_0.8fr_0.8fr] px-8 py-6 text-sm">
              <div className="font-semibold text-slate-600">Medicine</div>
              <div className="font-semibold text-slate-600">Quantity</div>
              <div className="font-semibold text-slate-600">Duration</div>
              <div className="text-center font-semibold text-slate-600">Status</div>
            </div>

            <div className="h-px bg-slate-200" />

            <div className="divide-y divide-slate-100 px-8 py-2">
              {data.items.map((it, idx) => (
                <div
                  key={`${it.medicine}-${idx}`}
                  className="grid grid-cols-[1.2fr_1.7fr_0.8fr_0.8fr] items-center py-5 text-sm"
                >
                  <div className="font-semibold text-slate-900">{it.medicine}</div>
                  <div className="text-slate-700">{it.qty}</div>
                  <div className="text-slate-700">{it.duration}</div>
                  <div className="flex justify-center">
                    <span className="inline-flex min-w-[92px] justify-center bg-[#E59B2E] px-4 py-2 text-white font-semibold">
                      Pending
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right card */}
          <div className="col-span-12 lg:col-span-4 rounded-2xl bg-white shadow-card">
            <div className="px-8 py-8">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-500">Patient Name</p>
                  <p className="mt-2 text-5xl font-extrabold text-slate-900 leading-none">
                    {data.patientName}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm font-semibold text-slate-500">Token No</p>
                  <p className="mt-2 text-5xl font-extrabold text-slate-900 leading-none">
                    {data.tokenNo}
                  </p>
                </div>
              </div>

              <div className="mt-10 space-y-3 text-base text-slate-800">
                <p className="font-semibold">Payment Done</p>
                <p className="font-semibold">Dispensed to Patient</p>
              </div>

              <div className="mt-12 flex justify-end">
                <PharmacistButton
                  onClick={handleSubmit}
                  variant="primary"
                  size="lg"
                  className="bg-[#5BB4E5] shadow-sm hover:opacity-95"
                >
                  Submit
                </PharmacistButton>
              </div>
            </div>
          </div>
        </div>

        {/* PATIENT HISTORY */}
        <h2 className="mt-8 text-lg font-extrabold text-slate-900">Patient History</h2>

        <div className="mt-4 rounded-2xl bg-white shadow-card">
          <div className="divide-y divide-slate-200">
            {historyForPid.map((h, hi) => (
              <div key={`${h.date}-${hi}`} className="px-8 py-6">
                {/* history meta row */}
                <div className="grid grid-cols-[140px_140px_80px_160px_1fr] gap-4 text-[13px]">
                  <Meta label="Patient ID" value={h.pid} />
                  <Meta label="Doctor ID" value={h.doctorId} />
                  <Meta label="Age" value={String(h.age)} />
                  <Meta label="Date" value={h.date} />
                </div>

                {/* history table rows */}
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
                        Finished
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {historyForPid.length === 0 ? (
              <div className="px-8 py-10 text-slate-500">No history for this patient yet.</div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function Meta({ label, value, alignRight }) {
  return (
    <div className={alignRight ? "text-right" : ""}>
      <p className="text-slate-400 font-semibold">{label}</p>
      <p className="text-slate-900 font-extrabold">{value}</p>
    </div>
  );
}
