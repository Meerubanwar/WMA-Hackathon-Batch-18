import { CheckCircle2, Clock } from 'lucide-react';
import StatusBadge from './StatusBadge';

export default function StatusTimeline({ history = [] }) {
  return (
    <div className="space-y-4">
      {history.map((entry, idx) => (
        <div key={entry._id || `${entry.status}-${idx}`} className="flex gap-3">
          <div className="flex flex-col items-center">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-50 text-teal-700 border border-teal-200">
              {idx === history.length - 1 ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Clock className="h-3.5 w-3.5" />
              )}
            </div>
            {idx < history.length - 1 && <div className="mt-1 h-full w-0.5 bg-slate-200" />}
          </div>
          <div className="pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={entry.status} />
              <span className="text-xs text-slate-500">
                by {entry.changedBy?.name || entry.changedByRole} ({entry.changedByRole})
              </span>
            </div>
            {entry.note && <p className="mt-1 text-sm text-slate-700">{entry.note}</p>}
            <p className="mt-0.5 text-xs text-slate-400">
              {new Date(entry.changedAt).toLocaleString()}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
