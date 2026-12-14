import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  MapPin,
  Users,
  AlertCircle,
} from 'lucide-react';
import { apiRequest } from '../services/api';

export default function EventDetailPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [participantType, setParticipantType] = useState('mahasiswa');
  const [form, setForm] = useState({
    name: '',
    email: '',
    nim: '',
    prodi: '',
    institution: '',
    profession: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [ticketResult, setTicketResult] = useState(null);

  useEffect(() => {
    const loadEvent = async () => {
      setLoading(true);
      try {
        const res = await apiRequest(`/public/events/${id}`);
        setEvent(res.event);
      } catch (err) {
        setError(err.message || 'Event tidak ditemukan.');
      } finally {
        setLoading(false);
      }
    };
    loadEvent();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');

    try {
      const res = await apiRequest(`/public/events/${id}/register`, {
        method: 'POST',
        body: {
          participantType,
          ...form,
        },
      });
      setTicketResult(res.registration);
    } catch (err) {
      setSubmitError(err.message || 'Gagal mendaftar.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-center text-slate-500">
        Memuat detail kegiatan...
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center space-y-4">
        <p className="text-rose-600 font-medium">{error || 'Event tidak ditemukan.'}</p>
        <Link to="/" className="inline-flex items-center gap-2 text-campus-600 font-semibold">
          <ArrowLeft className="w-4 h-4" /> Kembali ke Kalender
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-campus-600"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Kalender Kampus
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Event Details */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            {event.posterUrl && (
              <img
                src={event.posterUrl}
                alt={event.title}
                className="w-full max-h-96 object-cover bg-slate-100"
              />
            )}
            <div className="p-6 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-campus-50 text-campus-700">
                  {event.category?.name}
                </span>
                {event.requireApproval && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                    Butuh Persetujuan Panitia
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {event.title}
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-600 bg-slate-50 p-4 rounded-xl">
                <div className="flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-campus-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Penyelenggara</p>
                    <p className="font-semibold text-slate-800">{event.organization?.name}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-campus-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Lokasi</p>
                    <p className="font-semibold text-slate-800">{event.location}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-campus-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Waktu Pelaksanaan</p>
                    <p className="font-semibold text-slate-800">
                      {new Date(event.startAt).toLocaleString('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Users className="w-4 h-4 text-campus-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Kuota Peserta</p>
                    <p className="font-semibold text-slate-800">
                      {event.remainingQuota} tersisa dari {event.quota}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="font-bold text-slate-900">Deskripsi Kegiatan</h2>
                <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">
                  {event.description}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Zero-Friction Registration or Instant QR Ticket */}
        <div className="lg:col-span-5">
          {ticketResult ? (
            <div className="bg-white rounded-2xl border-2 border-emerald-500 p-6 shadow-md space-y-5 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {ticketResult.status === 'pending'
                    ? 'Pendaftaran Menunggu Persetujuan'
                    : 'Tiket Anda Siap!'}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Simpan atau screenshot QR Code ini untuk check-in di lokasi acara.
                </p>
              </div>

              <div className="bg-slate-50 p-5 rounded-xl inline-flex flex-col items-center gap-3 border border-slate-200">
                <QRCodeSVG value={ticketResult.ticketCode} size={180} level="M" />
                <span className="font-mono text-lg font-bold tracking-wider text-campus-700">
                  {ticketResult.ticketCode}
                </span>
              </div>

              <div className="text-left text-sm bg-slate-50 rounded-xl p-4 space-y-1.5">
                <p>
                  <span className="text-slate-500">Nama:</span>{' '}
                  <span className="font-semibold">{ticketResult.name}</span>
                </p>
                <p>
                  <span className="text-slate-500">Email:</span>{' '}
                  <span className="font-semibold">{ticketResult.email}</span>
                </p>
                <p>
                  <span className="text-slate-500">Status:</span>{' '}
                  <span className="font-semibold uppercase text-emerald-700">
                    {ticketResult.status}
                  </span>
                </p>
              </div>

              <Link
                to={`/tickets/lookup?q=${encodeURIComponent(ticketResult.ticketCode)}`}
                className="block w-full py-2.5 px-4 bg-campus-600 text-white rounded-xl font-semibold text-sm hover:bg-campus-700 transition-colors"
              >
                Buka Halaman Tiket &amp; Sertifikat
              </Link>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Pendaftaran Peserta</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tanpa perlu login. Langsung dapatkan QR Code tiket.
                </p>
              </div>

              {event.status !== 'published' || event.remainingQuota <= 0 ? (
                <div className="p-4 rounded-xl bg-amber-50 text-amber-800 text-sm flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>Pendaftaran untuk event ini telah ditutup atau kuota penuh.</span>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Participant Type Toggle */}
                  <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setParticipantType('mahasiswa')}
                      className={`py-2 text-sm font-semibold rounded-lg transition-colors ${
                        participantType === 'mahasiswa'
                          ? 'bg-white text-campus-700 shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      Mahasiswa
                    </button>
                    <button
                      type="button"
                      onClick={() => setParticipantType('umum')}
                      className={`py-2 text-sm font-semibold rounded-lg transition-colors ${
                        participantType === 'umum'
                          ? 'bg-white text-campus-700 shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      Peserta Umum
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Lengkap *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Contoh: Ahmad Fauzi"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-campus-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Aktif *
                    </label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="nama@email.com"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-campus-500"
                    />
                  </div>

                  {participantType === 'mahasiswa' ? (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          NIM *
                        </label>
                        <input
                          type="text"
                          required
                          value={form.nim}
                          onChange={(e) => setForm({ ...form, nim: e.target.value })}
                          placeholder="Contoh: 230411100015"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-campus-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Program Studi *
                        </label>
                        <input
                          type="text"
                          required
                          value={form.prodi}
                          onChange={(e) => setForm({ ...form, prodi: e.target.value })}
                          placeholder="Contoh: Teknik Informatika"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-campus-500"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Instansi / Asal
                        </label>
                        <input
                          type="text"
                          value={form.institution}
                          onChange={(e) => setForm({ ...form, institution: e.target.value })}
                          placeholder="Nama instansi atau perusahaan"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-campus-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Profesi
                        </label>
                        <input
                          type="text"
                          value={form.profession}
                          onChange={(e) => setForm({ ...form, profession: e.target.value })}
                          placeholder="Contoh: Software Engineer / Pelajar"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-campus-500"
                        />
                      </div>
                    </>
                  )}

                  {submitError && (
                    <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-xs font-medium">
                      {submitError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 bg-campus-600 text-white rounded-xl font-semibold text-sm hover:bg-campus-700 disabled:opacity-60 transition-colors"
                  >
                    {submitting ? 'Memproses...' : 'Daftar & Dapatkan QR Tiket'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
