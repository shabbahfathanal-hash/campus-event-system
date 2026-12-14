import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Calendar, Ticket, Building2, ShieldCheck, LogOut } from 'lucide-react';
import { clearAuthSession, getAuthUser } from '../services/api';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = getAuthUser();

  const handleLogout = () => {
    clearAuthSession();
    navigate('/');
  };

  const navLinkClass = (path) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      location.pathname === path
        ? 'bg-campus-50 text-campus-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 text-slate-900 font-bold text-lg">
          <div className="w-9 h-9 rounded-xl bg-campus-600 text-white flex items-center justify-center shadow-sm">
            <Calendar className="w-5 h-5" />
          </div>
          <span className="hidden sm:inline">CampusEvent</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
          <Link to="/" className={navLinkClass('/')}>
            <Calendar className="w-4 h-4" />
            <span>Kalender</span>
          </Link>
          <Link to="/tickets/lookup" className={navLinkClass('/tickets/lookup')}>
            <Ticket className="w-4 h-4" />
            <span>Cek Tiket</span>
          </Link>

          {user?.role === 'organizer' ? (
            <Link to="/penyelenggara/dashboard" className={navLinkClass('/penyelenggara/dashboard')}>
              <Building2 className="w-4 h-4" />
              <span>Dashboard UKM</span>
            </Link>
          ) : (
            <Link to="/penyelenggara/login" className={navLinkClass('/penyelenggara/login')}>
              <Building2 className="w-4 h-4" />
              <span className="hidden md:inline">Portal UKM</span>
            </Link>
          )}

          {user?.role === 'admin' ? (
            <Link to="/admin/dashboard" className={navLinkClass('/admin/dashboard')}>
              <ShieldCheck className="w-4 h-4" />
              <span>Dashboard Admin</span>
            </Link>
          ) : (
            <Link to="/admin/login" className={navLinkClass('/admin/login')}>
              <ShieldCheck className="w-4 h-4" />
              <span className="hidden md:inline">Admin Dekanat</span>
            </Link>
          )}

          {user && (
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
              title="Keluar"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
