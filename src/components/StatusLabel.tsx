import { AlertTriangle, CheckCircle2, Clock, FileCheck, ShieldAlert, XCircle } from 'lucide-react';
import React from 'react';

interface StatusLabelProps {
  status: string;
}

export const StatusLabel: React.FC<StatusLabelProps> = ({ status }) => {
  const s = status || 'Pending review';

  if (s === 'Verified by authorized reviewer' || s === 'Offer' || s === 'Completed' || s === 'Resolved') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border border-emerald-200 bg-emerald-50 text-emerald-800 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
        <span>{s}</span>
      </span>
    );
  }

  if (s === 'Assessed' || s === 'Shortlisted' || s === 'Interview' || s === 'Scheduled' || s === 'Accepted') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border border-teal-200 bg-teal-50 text-teal-800 whitespace-nowrap shrink-0">
        <FileCheck className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
        <span>{s}</span>
      </span>
    );
  }

  if (s === 'Evidence submitted' || s === 'Under Review' || s === 'Submitted' || s === 'Requested' || s === 'Reviewed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border border-sky-200 bg-sky-50 text-sky-900 whitespace-nowrap shrink-0">
        <Clock className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
        <span>{s}</span>
      </span>
    );
  }

  if (s === 'Verification unsuccessful' || s === 'Declined' || s === 'Withdrawn' || s === 'suspended' || s === 'flagged') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border border-rose-200 bg-rose-50 text-rose-800 whitespace-nowrap shrink-0">
        <XCircle className="w-3.5 h-3.5 text-rose-700" aria-hidden="true" />
        <span>{s}</span>
      </span>
    );
  }

  if (s === 'Open') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border border-amber-300 bg-amber-50 text-amber-900 whitespace-nowrap shrink-0">
        <ShieldAlert className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
        <span>{s}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border border-slate-200 bg-slate-100 text-slate-700 whitespace-nowrap shrink-0">
      <AlertTriangle className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
      <span>{s}</span>
    </span>
  );
};
