import { useParams } from "react-router-dom";

export default function TransactionDetail() {
  const { id } = useParams();

  return (
    <div className="p-10">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">
        Transaction ID : <span className="font-extrabold">{id}</span>
      </h1>

      <div className="rounded-2xl bg-white shadow-card p-8 grid grid-cols-6 gap-6 text-sm text-slate-700">

        <div>
          <p className="text-slate-400 font-medium">Patient ID</p>
          <p className="mt-2 font-semibold text-slate-900">HMS 01</p>
        </div>

        <div>
          <p className="text-slate-400 font-medium">Doctor ID</p>
          <p className="mt-2 font-semibold text-slate-900">D24</p>
        </div>

        <div>
          <p className="text-slate-400 font-medium">Date & Time</p>
          <p className="mt-2 font-semibold text-slate-900">
            01 Dec 2021 10:25
          </p>
        </div>

        <div>
          <p className="text-slate-400 font-medium">Medicine</p>
          <div className="mt-2 space-y-2 font-semibold text-slate-900">
            <p>Amoxicillin 250mg</p>
            <p>Metformin 500mg</p>
            <p>Amoxicillin 250mg</p>
          </div>
        </div>

        <div>
          <p className="text-slate-400 font-medium">Quantity</p>
          <div className="mt-2 space-y-2 font-semibold text-slate-900">
            <p>Take 1 capsule every 8 hours</p>
            <p>Twice a day</p>
            <p>Take 1 capsule every 8 hours</p>
          </div>
        </div>

        <div>
          <p className="text-slate-400 font-medium">Revenue</p>
          <p className="mt-2 font-semibold text-slate-900">
            Rs. 860.00
          </p>
        </div>

      </div>
    </div>
  );
}