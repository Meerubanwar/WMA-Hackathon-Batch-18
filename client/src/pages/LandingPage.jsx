import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BadgeCheck, BellRing, Search, ShieldCheck, Wallet } from 'lucide-react';

export default function LandingPage() {
  const [trackingInput, setTrackingInput] = useState('');
  const navigate = useNavigate();

  const handleTrack = (e) => {
    e.preventDefault();
    const cleaned = trackingInput.trim().toUpperCase();
    if (cleaned) {
      navigate(`/track/${cleaned}`);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <section className="rounded-3xl bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-700 px-6 py-12 text-white shadow-xl sm:px-12">
        <div className="max-w-3xl">
          <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide">
            سہولت · Pakistan Everyday Services Super App
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Trusted home, repair & health services — tracked in real time.
          </h1>
          <p className="mt-4 text-base text-teal-50 sm:text-lg">
            Book verified technicians and home nurses, follow every step from request to completion,
            and pay securely from your Sahulat Wallet with instant receipts.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-teal-900 shadow hover:bg-teal-50"
            >
              Browse Services
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20"
            >
              Join as Customer or Provider
            </Link>
          </div>

          <form onSubmit={handleTrack} className="mt-8 flex max-w-md flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-teal-200" />
              <input
                type="text"
                value={trackingInput}
                onChange={(e) => setTrackingInput(e.target.value)}
                placeholder="Track booking (e.g. SH-2026-0001)"
                className="w-full rounded-xl border border-white/25 bg-white/15 py-2.5 pl-9 pr-3 text-sm text-white placeholder-teal-100 focus:bg-white/20 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Track Live
            </button>
          </form>
        </div>
      </section>

      <section className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <BadgeCheck className="h-8 w-8 text-teal-700" />
          <h3 className="mt-4 text-base font-bold text-slate-900">Verified Providers</h3>
          <p className="mt-1.5 text-sm text-slate-600">
            CNIC and trade licenses uploaded via Multer and verified by Sahulat Admins.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <BellRing className="h-8 w-8 text-teal-700" />
          <h3 className="mt-4 text-base font-bold text-slate-900">Live Socket.IO Updates</h3>
          <p className="mt-1.5 text-sm text-slate-600">
            JWT-authenticated WebSockets push status transitions and persistent alerts instantly.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <Wallet className="h-8 w-8 text-teal-700" />
          <h3 className="mt-4 text-base font-bold text-slate-900">Idempotent Wallet</h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Pay safely with idempotency keys preventing double charges and generating QR receipts.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <ShieldCheck className="h-8 w-8 text-teal-700" />
          <h3 className="mt-4 text-base font-bold text-slate-900">RBAC & Audit History</h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Server-side ownership guards and append-only immutable booking timelines.
          </p>
        </div>
      </section>
    </div>
  );
}
