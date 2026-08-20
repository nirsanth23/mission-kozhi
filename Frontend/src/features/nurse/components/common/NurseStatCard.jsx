import React from 'react';

export default function NurseStatCard({
  label,
  value,
  trend,
  fontColor = "#061E8A",
  trendColor = "#64748b",
  isBlueBorder,
  isRedBorder,
  isOrangeBorder,
  isEmeraldBorder,
  onClick,
  icon: Icon
}) {
  const isFontClass = fontColor && fontColor.startsWith('text-');
  const isTrendClass = trendColor && trendColor.startsWith('text-');
  
  const borderLeftClass = isBlueBorder
    ? 'border-l-blue-900'
    : isRedBorder
    ? 'border-l-red-600'
    : isOrangeBorder
    ? 'border-l-orange-500'
    : isEmeraldBorder
    ? 'border-l-emerald-500'
    : 'border-l-transparent';

  const cardContent = (
    <>
      <div className="flex justify-between items-start mb-1">
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">{label}</p>
        {Icon && <Icon size={16} className="text-slate-300" />}
      </div>
      <div className="flex items-baseline justify-between gap-2 w-full mt-auto">
        <span
          className={`text-3xl font-black leading-none ${isFontClass ? fontColor : ''}`}
          style={fontColor && !isFontClass ? { color: fontColor } : undefined}
        >
          {value}
        </span>
      </div>
      {trend && (
        <p
          className={`text-[10px] mt-2 font-bold leading-none ${isTrendClass ? trendColor : ''}`}
          style={trendColor && !isTrendClass ? { color: trendColor } : undefined}
        >
          {trend}
        </p>
      )}
    </>
  );

  const className = `bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-l-4 text-left transition-all flex flex-col justify-between min-h-[135px] ${borderLeftClass} ${onClick ? 'hover:shadow-md cursor-pointer' : ''}`;

  if (onClick) {
    return (
      <button onClick={onClick} className={className}>
        {cardContent}
      </button>
    );
  }

  return (
    <div className={className}>
      {cardContent}
    </div>
  );
}
