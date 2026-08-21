import React from 'react';

export default function NursePageHeader({ title, subtitle, icon: Icon, action }) {
  return (
    <div className="flex justify-between items-start mb-8">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="p-3 bg-[#061E8A]/10 text-[#061E8A] rounded-xl shrink-0">
            <Icon size={24} />
          </div>
        )}
        <div>
          <h1 className="text-3xl font-extrabold text-[#061E8A] tracking-tight">{title}</h1>
          {subtitle && (
            <p className="text-slate-500 mt-1 font-medium text-sm">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {action && (
        <div className="flex gap-3">
          {action}
        </div>
      )}
    </div>
  );
}
