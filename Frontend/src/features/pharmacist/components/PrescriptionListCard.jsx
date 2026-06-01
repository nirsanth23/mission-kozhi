import React from "react";
import { Link } from "react-router-dom";
import { User, ArrowRight, CheckCircle, Calendar } from "lucide-react";
import { formatBillAmount } from "../utils/prescriptionBilling.js";

export default function PrescriptionListCard({ item, isFinished }) {
  // Use different visual weight for finished vs pending so users can scan status quickly
  // Finished cards get an emerald accent; pending cards use the primary highlight.
  const cardClassName = isFinished
    ? "group relative block bg-white border border-slate-200 p-3 rounded-3xl hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-100/60 transition-all duration-300"
    : "group relative bg-white border border-slate-200 p-3 rounded-3xl hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10 transition-all duration-300";

  // Heading color follows the card status to reinforce the state visually.
  const headingClassName = isFinished
    ? "text-xl font-bold text-slate-900 group-hover:text-emerald-600 transition-colors"
    : "text-xl font-bold text-slate-900 group-hover:text-primary transition-colors";

  // Avatar background and text color also reflect finished vs pending state
  // to make the overall card state obvious at a glance.
  const avatarClassName = isFinished
    ? "h-14 w-14 rounded-2xl flex items-center justify-center transition-colors bg-emerald-50 text-emerald-600"
    : "h-14 w-14 rounded-2xl flex items-center justify-center transition-colors bg-primary/10 text-primary";

  // Provide a short status label and color class so the list shows actionable state
  // without requiring users to open the prescription.
  const statusText = isFinished ? "Completed" : "Needs Dispensing";
  const statusTextClass = isFinished ? "text-emerald-500" : "text-amber-500";

  // Action area: finished items show a completed icon, pending items link into the
  // prescription detail view so the pharmacist can immediately act on it.
  const actionNode = isFinished ? (
    <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
      <CheckCircle size={20} />
    </div>
  ) : (
    <Link
      to={`/prescription/${item.pid}`}
      className="h-12 w-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center hover:bg-primary hover:scale-110 transition-all duration-200 shadow-lg shadow-slate-200"
    >
      <ArrowRight size={20} />
    </Link>
  );

  const content = (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div className="flex items-start gap-5">
        <div className={avatarClassName}>
          <User size={28} />
        </div>
        <div>
          <h3 className={headingClassName}>{item.patientName || "Walk-in Patient"}</h3>
          <div className="flex items-center gap-3 mt-1 text-sm font-medium text-slate-400 uppercase tracking-tighter">
            <span>ID: {item.pid}</span>
            <span className="h-1 w-1 bg-slate-300 rounded-full" />
            <span>Doc: {item.doctorName || item.doctorId}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between md:justify-end gap-8">
        <div className="flex flex-col items-start md:items-end">
          <div className="flex items-center gap-1.5 text-slate-600 text-sm font-semibold">
            <Calendar size={14} className="text-slate-400" />
            {item.date || item.dt}
          </div>
          <div className="mt-1 text-xs font-bold text-slate-500">
            Bill: {formatBillAmount(item.bill.total)}
          </div>
          <div className={`mt-1 text-xs font-bold uppercase tracking-widest ${statusTextClass}`}>
            {statusText}
          </div>
        </div>

        {actionNode}
      </div>
    </div>
  );

  // Wrap finished cards in a Link so clicking the whole card navigates to the
  // finished-prescription detail. Pending cards remain non-clickable so the
  // explicit action (arrow button) controls navigation and reduces accidental clicks.
  if (isFinished) {
    return (
      <Link
        to={`/prescription/${item.pid}?source=finished&id=${item.dbId ?? ""}`}
        className={cardClassName}
      >
        {content}
      </Link>
    );
  }

  return <div className={cardClassName}>{content}</div>;
}