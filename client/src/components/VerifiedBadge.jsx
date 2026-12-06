import { BadgeCheck } from 'lucide-react';

export default function VerifiedBadge({ verified, ratingAvg = 0, ratingCount = 0 }) {
  if (!verified) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 border border-teal-200">
      <BadgeCheck className="h-3.5 w-3.5 text-teal-600" />
      Verified
      {ratingCount > 0 && (
        <span className="ml-1 text-amber-600">
          ★ {Number(ratingAvg).toFixed(1)} ({ratingCount})
        </span>
      )}
    </span>
  );
}
