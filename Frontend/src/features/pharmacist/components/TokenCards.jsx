import React from "react";

export default function TokenCards() {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="rounded-2xl bg-white shadow-card p-5">
        <p className="text-center font-extrabold text-slate-800">Current Token</p>
        <p className="mt-3 text-center text-7xl font-black leading-none text-slate-900">
          34
        </p>
      </div>

      <div className="rounded-2xl bg-white shadow-card p-5">
        <p className="text-center font-extrabold text-slate-800">To Dispense</p>
        <p className="mt-3 text-center text-7xl font-black leading-none text-slate-900">
          67
        </p>
      </div>
    </div>
  );
}
