import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck, Wallet, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const { user, providerProfile, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white font-bold">
              S
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">Sahulat</span>
              <span className="ml-1.5 hidden text-xs font-medium text-teal-700 sm:inline">
                سہولت · Everyday Services
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-4 text-sm font-medium text-slate-600 md:flex">
            <Link to="/services" className="hover:text-teal-700">
              Services
            </Link>
            {user?.role === 'Customer' && (
              <Link to="/customer" className="hover:text-teal-700">
                My Bookings & Wallet
              </Link>
            )}
            {user?.role === 'Provider' && (
              <>
                <Link to="/provider" className="hover:text-teal-700">
                  Provider Jobs
                </Link>
                <Link to="/provider/onboarding" className="hover:text-teal-700">
                  Verification & Slots
                </Link>
              </>
            )}
            {user?.role === 'Admin' && (
              <Link to="/admin" className="hover:text-teal-700">
                Admin Console
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {!user ? (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Get Started
              </Link>
            </>
          ) : (
            <>
              {user.role === 'Customer' && (
                <Link
                  to="/customer"
                  className="hidden items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 sm:inline-flex"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  PKR {Number(user.walletBalance || 0).toLocaleString()}
                </Link>
              )}

              {user.role === 'Provider' && (
                <span className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 sm:inline-flex">
                  <Wrench className="h-3.5 w-3.5 text-teal-700" />
                  {providerProfile?.verificationStatus || 'Unverified'}
                </span>
              )}

              {user.role === 'Admin' && (
                <span className="hidden items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800 sm:inline-flex">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </span>
              )}

              <NotificationBell />

              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-slate-900">{user.name}</p>
                <p className="text-[11px] text-slate-500">{user.role}</p>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
