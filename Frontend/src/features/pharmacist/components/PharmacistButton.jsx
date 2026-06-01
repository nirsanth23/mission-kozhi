import React from "react";

const BASE_CLASSES =
  // Centralize baseline styles so variant updates stay consistent across pharmacist screens.
  "inline-flex items-center justify-center gap-2 font-semibold transition duration-150 disabled:cursor-not-allowed disabled:opacity-60";

const VARIANT_CLASSES = {
  primary: "bg-[#0F2E6B] text-white shadow-card hover:opacity-90",
  success: "bg-[#10B981] text-white shadow-card hover:opacity-90",
  danger: "bg-[#E14B4B] text-white shadow-card hover:opacity-90",
  outline: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
  subtle: "text-slate-900 hover:opacity-80",
  icon: "rounded-lg text-slate-700 hover:bg-slate-100",
  iconSolid: "rounded-lg bg-white shadow-card hover:opacity-90",
  transparent: "bg-transparent",
};

const SIZE_CLASSES = {
  sm: "rounded-lg px-3 py-2 text-sm",
  md: "rounded-xl px-6 py-3 text-sm",
  lg: "rounded-xl px-8 py-3 text-sm",
  iconSm: "rounded-lg p-1",
  iconMd: "rounded-lg p-2",
  squareMd: "h-10 w-10 rounded-lg",
};

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export default function PharmacistButton({
  type = "button",
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(BASE_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size], className)}
      {...props}
    >
      {children}
    </button>
  );
}
