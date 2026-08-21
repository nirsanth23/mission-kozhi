import React from 'react';

export default function NurseEmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="py-12 px-6 flex flex-col items-center justify-center text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 min-h-[200px]">
      {Icon && (
        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
          <Icon size={24} />
        </div>
      )}
      <h3 className="text-sm font-extrabold text-slate-800 mb-1">{title}</h3>
      {description && (
        <p className="text-xs font-semibold text-slate-500 max-w-sm mb-5">
          {description}
        </p>
      )}
      {action && (
        <div>
          {action}
        </div>
      )}
    </div>
  );
}
