import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Search,
  Ticket,
  Download,
  ShieldCheck,
  XCircle,
  CheckCircle2,
  Clock,
  Calendar,
  MapPin,
} from 'lucide-react';
import { apiRequest } from '../services/api';

export default function TicketLookupPage() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [registrations, setRegistrations] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const performLookup = async (q) => {
    if (!q.trim()) return;
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const res = await apiRequest(`/public/tickets/lookup?query=${encodeURIComponent(q.trim())}`);
      setRegistrations(res.registrations || []);
    } catch (err) {
      setError(err.message || 'Gagal mencari tiket.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      performLookup(initialQuery);
    }
  }, [initialQuery]);

  const handleSubmit = (e) => {
    e.preventDefault();
    performLookup(query);
  };

  const handleCancel = async (ticketCode) => {
    if (!window.confirm('Yakin ingin membatalkan pendaftaran untuk tiket ini?')) return;
    try {
      await apiRequest(`/public/tickets/${encodeURIComponent(ticketCode)}/cancel`, {
        method: 'POST',
      });
      performLookup(query);
    } catch (err) {
      alert(err.message || 'Gagal membatalkan pendaftaran.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-campus-50 text-campus-600 flex items-center justify-center">
            <Ticket className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Pencarian Tiket &amp; E-Sertifikat</h1>
            <p className="text-xs text-slate-500">
              Masukkan Kode Tiket (contoh: TKT-DEMO-001) atau Email yang digunakan saat mendaftar.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Masukkan Kode Tiket atau Email..."
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-campus-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-campus-600 text-white text-sm font-semibold rounded-xl hover:bg-campus-700 disabled:opacity-60"
          >
            {loading ? 'Mencari...' : 'Cari Tiket'}
          </button>
        </form>

        {error && <p className="text-sm text-rose-600">{error}</p>}
      </div>

      {searched && !loading && registrations.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
          Tidak ada tiket ditemukan untuk pencarian &ldquo;{query}&rdquo;.
        </div>
      )}

      <div className="space-y-4">
        {registrations.map((reg) => (
          <div
            key={reg.id}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row gap-6 justify-between"
          >
            <div className="space-y-3 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-800">
                  {reg.ticketCode}
                </span>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                    reg.status === 'confirmed'
                      ? 'bg-emerald-50 text-emerald-700'
                      : reg.status === 'pending'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {reg.status.toUpperCase()}
                </span>
                {reg.attendance && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Hadir
                  </span>
                )}
              </div>

              <div>
                <Link
                  to={`/events/${reg.eventId}`}
                  className="text-lg font-bold text-slate-900 hover:text-campus-600"
                >
                  {reg.event?.title}
                </Link>
                <p className="text-xs text-slate-500">{reg.event?.organization?.name}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                <p className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {new Date(reg.event?.startAt).toLocaleString('id-ID', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {reg.event?.location}
                </p>
              </div>

              <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg">
                <span className="font-semibold text-slate-800">{reg.name}</span> ({reg.email})
                {reg.nim && <span> • NIM: {reg.nim}</span>}
              </div>

              {reg.attendance && (
                <p className="text-xs text-blue-700 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Check-in pada {new Date(reg.attendance.scannedAt).toLocaleString('id-ID')} oleh{' '}
                  {reg.attendance.scannedByName}
                </p>
              )}

              {/* Actions */}
              <div className="flex flex-wrap gap-2 pt-2">
                {reg.certificate ? (
                  <>
                    <a
                      href={`/api/public/certificates/download/${reg.certificate.verifyCode}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      <Download className="w-4 h-4" />
                      Unduh E-Sertifikat (PDF)
                    </a>
                    <Link
                      to={`/certificates/verify/${reg.certificate.verifyCode}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Verifikasi ({reg.certificate.verifyCode})
                    </Link>
                  </>
                ) : (
                  !reg.attendance &&
                  reg.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => handleCancel(reg.ticketCode)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50"
                    >
                      <XCircle className="w-4 h-4" />
                      Batalkan Pendaftaran
                    </button>
                  )
                )}
              </div>
            </div>

            {reg.status !== 'cancelled' && (
              <div className="flex flex-col items-center justify-center bg-slate-50 border border-slate-200 rounded-xl p-4 shrink-0">
                <QRCodeSVG value={reg.ticketCode} size={130} level="M" />
                <span className="mt-2 font-mono text-xs font-bold text-slate-700">
                  {reg.ticketCode}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
