import React from "react";

export default function TokenCards({ currentToken = "--", toDispense = 0 }) {
  return (
    // Keep queue signals visible at a glance during busy dispensing windows.
    <div className="grid grid-cols-2 gap-4">
      <div className="rounded-2xl bg-white shadow-card p-5">
        <p className="text-center font-extrabold text-slate-800">Current Token</p>
        <p className="mt-3 text-center text-7xl font-black leading-none text-slate-900">
          {currentToken}
        </p>
      </div>

      <div className="rounded-2xl bg-white shadow-card p-5">
        <p className="text-center font-extrabold text-slate-800">To Dispense</p>
        <p className="mt-3 text-center text-7xl font-black leading-none text-slate-900">
          {toDispense}
        </p>
      </div>
    </div>
  );
}
