import React from 'react';

export default function NurseBadge({ status, className = '' }) {
  if (!status) return null;
  const s = status.toUpperCase();
  
  let colors = 'bg-slate-100 text-slate-600 border-slate-200';
  
  if (['CRITICAL', 'URGENT', 'CANCELLED', 'REJECTED', 'FAILED'].includes(s)) {
    colors = 'bg-rose-50 text-rose-700 border-rose-200';
  } else if (['STABLE', 'COMPLETED', 'AVAILABLE', 'ACTIVE', 'DISCHARGED', 'SUCCESS', 'APPROVED', 'VERIFIED'].includes(s)) {
    colors = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (['PENDING', 'SCHEDULED', 'OCCUPIED', 'IN_PROGRESS', 'WAITING', 'ON_HOLD'].includes(s)) {
    colors = 'bg-orange-50 text-orange-700 border-orange-200';
  } else if (['INFO', 'NEW', 'ROUTINE'].includes(s)) {
    colors = 'bg-blue-50 text-blue-700 border-blue-200';
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${colors} ${className}`}>
      {status}
    </span>
  );
}
