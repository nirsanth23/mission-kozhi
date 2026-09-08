import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

/**
 * Reusable Breadcrumbs Component for Admin Portal
 * @param {{ items: Array<{ label: string, to?: string }>, className?: string }} props
 */
export default function Breadcrumbs({ items = [], className = "" }) {
  if (!items || items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className={`mb-4 ${className}`}>
      <ol className="flex items-center gap-1.5 flex-wrap text-xs font-semibold text-slate-400">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={index} className="flex items-center gap-1.5">
              {index > 0 && (
                <ChevronRight size={13} className="text-slate-300 shrink-0" />
              )}
              {isLast ? (
                <span
                  className="font-bold text-[#061E8A] truncate max-w-[240px] sm:max-w-md"
                  aria-current="page"
                >
                  {item.label}
                </span>
              ) : item.to ? (
                <Link
                  to={item.to}
                  onClick={item.onClick}
                  className="hover:text-[#061E8A] transition-colors truncate max-w-[180px] sm:max-w-xs cursor-pointer font-semibold"
                >
                  {item.label}
                </Link>
              ) : item.onClick ? (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="hover:text-[#061E8A] transition-colors truncate max-w-[180px] sm:max-w-xs cursor-pointer text-left font-semibold text-slate-400 bg-transparent border-0 p-0"
                >
                  {item.label}
                </button>
              ) : (
                <span className="text-slate-400 font-semibold cursor-default select-none">
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
