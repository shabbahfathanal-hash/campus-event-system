import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Users,
  QrCode,
  FileSpreadsheet,
  Award,
  Copy,
  Check,
  Calendar,
  MapPin,
  X,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { apiRequest, getAuthToken, getAuthUser } from '../services/api';

export default function OrganizerDashboardPage() {
  const navigate = useNavigate();
  const user = getAuthUser();

  const [organization, setOrganization] = useState(null);
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [posterFile, setPosterFile] = useState(null);
  const [eventForm, setEventForm] = useState({
    title: '',
    categoryId: '',
    location: '',
    startAt: '',
    endAt: '',
    quota: 100,
    requireApproval: false,
    description: '',
  });

  // Active event management panel ('scanners' | 'attendance' | null)
  const [activePanel, setActivePanel] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Scanners state
  const [scanners, setScanners] = useState([]);
  const [scannerForm, setScannerForm] = useState({
    nim: '',
    name: '',
    roleName: 'Panitia Registrasi',
  });
  const [copiedId, setCopiedId] = useState(null);

  // Attendance & Registrations state
  const [registrations, setRegistrations] = useState([]);
  const [regSummary, setRegSummary] = useState(null);
  const [issuingCerts, setIssuingCerts] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'organizer') {
      navigate('/penyelenggara/login');
      return;
    }
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [dashRes, catRes] = await Promise.all([
        apiRequest('/organizer/dashboard'),
        apiRequest('/public/categories'),
      ]);
      setOrganization(dashRes.organization);
      setEvents(dashRes.events || []);
      setCategories(catRes.categories || []);
      if (catRes.categories?.length && !eventForm.categoryId) {
        setEventForm((prev) => ({ ...prev, categoryId: String(catRes.categories[0].id) }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const formData = new FormData();
      Object.entries(eventForm).forEach(([k, v]) => formData.append(k, String(v)));
      if (posterFile) {
        formData.append('poster', posterFile);
      }

      await apiRequest('/organizer/events', {
        method: 'POST',
        body: formData,
        isFormData: true,
      });

      setShowCreateModal(false);
      setPosterFile(null);
      setEventForm({
        title: '',
        categoryId: categories[0] ? String(categories[0].id) : '',
        location: '',
        startAt: '',
        endAt: '',
        quota: 100,
        requireApproval: false,
        description: '',
      });
      loadDashboard();
    } catch (err) {
      alert(err.message || 'Gagal membuat event.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (!window.confirm('Yakin ingin menghapus event ini beserta semua datanya?')) return;
    try {
      await apiRequest(`/organizer/events/${eventId}`, { method: 'DELETE' });
      if (selectedEvent?.id === eventId) {
        setActivePanel(null);
        setSelectedEvent(null);
      }
      loadDashboard();
    } catch (err) {
      alert(err.message || 'Gagal menghapus event.');
    }
  };

  const openScannersPanel = async (ev) => {
    setSelectedEvent(ev);
    setActivePanel('scanners');
    try {
      const res = await apiRequest(`/organizer/events/${ev.id}/scanners`);
      setScanners(res.scanners || []);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAddScanner = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/organizer/events/${selectedEvent.id}/scanners`, {
        method: 'POST',
        body: scannerForm,
      });
      setScannerForm({ nim: '', name: '', roleName: 'Panitia Registrasi' });
      openScannersPanel(selectedEvent);
      loadDashboard();
    } catch (err) {
      alert(err.message || 'Gagal menambahkan panitia scanner.');
    }
  };

  const handleDeleteScanner = async (scannerId) => {
    try {
      await apiRequest(`/organizer/events/${selectedEvent.id}/scanners/${scannerId}`, {
        method: 'DELETE',
      });
      openScannersPanel(selectedEvent);
      loadDashboard();
    } catch (err) {
      alert(err.message);
    }
  };

  const openAttendancePanel = async (ev) => {
    setSelectedEvent(ev);
    setActivePanel('attendance');
    try {
      const res = await apiRequest(`/organizer/events/${ev.id}/registrations`);
      setRegistrations(res.registrations || []);
      setRegSummary(res.summary || null);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdateRegStatus = async (regId, status) => {
    try {
      await apiRequest(`/organizer/events/${selectedEvent.id}/registrations/${regId}`, {
        method: 'PATCH',
        body: { status },
      });
      openAttendancePanel(selectedEvent);
      loadDashboard();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleExportExcel = async () => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/organizer/events/${selectedEvent.id}/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Gagal mengunduh file Excel.');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Presensi-Event-${selectedEvent.id}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleBulkIssueCertificates = async () => {
    setIssuingCerts(true);
    try {
      const res = await apiRequest(`/organizer/events/${selectedEvent.id}/certificates/issue`, {
        method: 'POST',
      });
      alert(res.message);
      openAttendancePanel(selectedEvent);
      loadDashboard();
    } catch (err) {
      alert(err.message || 'Gagal menerbitkan sertifikat.');
    } finally {
      setIssuingCerts(false);
    }
  };

  const copyScannerLink = (eventId) => {
    const link = `${window.location.origin}/scan/${eventId}`;
    navigator.clipboard.writeText(link);
    setCopiedId(eventId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center text-slate-500">
        Memuat dashboard penyelenggara...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">{organization?.name}</h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                organization?.status === 'approved'
                  ? 'bg-emerald-50 text-emerald-700'
                  : organization?.status === 'rejected'
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-amber-50 text-amber-700'
              }`}
            >
              {organization?.status?.toUpperCase()}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">{organization?.description}</p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          disabled={organization?.status !== 'approved'}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-campus-600 text-white text-sm font-semibold rounded-xl hover:bg-campus-700 disabled:opacity-50 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Buat Event Baru
        </button>
      </div>

      {/* Events List */}
      <div className="grid grid-cols-1 gap-4">
        {events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            Belum ada event yang dibuat. Klik &ldquo;Buat Event Baru&rdquo; untuk memulai.
          </div>
        ) : (
          events.map((ev) => (
            <div
              key={ev.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                {ev.posterUrl ? (
                  <img
                    src={ev.posterUrl}
                    alt={ev.title}
                    className="w-20 h-20 rounded-xl object-cover bg-slate-100 shrink-0"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                    <Calendar className="w-7 h-7" />
                  </div>
                )}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-campus-50 text-campus-700">
                      {ev.category?.name}
                    </span>
                    <span className="text-xs text-slate-500">
                      {ev.registeredCount}/{ev.quota} Peserta • {ev.attendedCount} Hadir •{' '}
                      {ev.certifiedCount} Sertifikat
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">{ev.title}</h2>
                  <p className="text-xs text-slate-500 flex items-center gap-3">
                    <span>
                      {new Date(ev.startAt).toLocaleString('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {ev.location}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => openAttendancePanel(ev)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold hover:bg-slate-200"
                >
                  <Users className="w-4 h-4" />
                  Presensi &amp; Sertifikat
                </button>
                <button
                  onClick={() => openScannersPanel(ev)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 text-campus-700 text-xs font-semibold hover:bg-blue-100"
                >
                  <QrCode className="w-4 h-4" />
                  Staf Scanner ({ev.scannerCount})
                </button>
                <button
                  onClick={() => copyScannerLink(ev.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  {copiedId === ev.id ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" /> Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" /> Link Scan
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleDeleteEvent(ev.id)}
                  className="p-2 rounded-xl text-rose-600 hover:bg-rose-50"
                  title="Hapus Event"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Panel: Staf Scanner */}
      {activePanel === 'scanners' && selectedEvent && (
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Kelola Staf Scanner — {selectedEvent.title}
              </h3>
              <p className="text-xs text-slate-500">
                Panitia dapat login tanpa password di{' '}
                <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                  /scan/{selectedEvent.id}
                </code>{' '}
                menggunakan NIM &amp; Nama di bawah ini.
              </p>
            </div>
            <button
              onClick={() => setActivePanel(null)}
              className="p-2 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleAddScanner} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="NIM Panitia"
              value={scannerForm.nim}
              onChange={(e) => setScannerForm({ ...scannerForm, nim: e.target.value })}
              className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              required
              placeholder="Nama Lengkap"
              value={scannerForm.name}
              onChange={(e) => setScannerForm({ ...scannerForm, name: e.target.value })}
              className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              placeholder="Divisi / Role"
              value={scannerForm.roleName}
              onChange={(e) => setScannerForm({ ...scannerForm, roleName: e.target.value })}
              className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-campus-600 text-white text-sm font-semibold rounded-xl hover:bg-campus-700"
            >
              + Tambah Panitia
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">NIM</th>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scanners.map((sc) => (
                  <tr key={sc.id}>
                    <td className="px-4 py-3 font-mono">{sc.nim}</td>
                    <td className="px-4 py-3 font-semibold">{sc.name}</td>
                    <td className="px-4 py-3 text-slate-600">{sc.roleName}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDeleteScanner(sc.id)}
                        className="text-rose-600 hover:underline text-xs font-semibold"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
                {scanners.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                      Belum ada staf scanner terdaftar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Panel: Attendance Spreadsheet & Bulk Certificates */}
      {activePanel === 'attendance' && selectedEvent && (
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Spreadsheet Presensi — {selectedEvent.title}
              </h3>
              {regSummary && (
                <p className="text-xs text-slate-500 mt-0.5">
                  Total: {regSummary.total} • Confirmed: {regSummary.confirmed} • Pending:{' '}
                  {regSummary.pending} • Hadir: {regSummary.attended} • Sertifikat:{' '}
                  {regSummary.certified}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Ekspor Excel (.xlsx)
              </button>
              <button
                onClick={handleBulkIssueCertificates}
                disabled={issuingCerts}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-campus-600 text-white text-xs font-semibold hover:bg-campus-700 disabled:opacity-60"
              >
                <Award className="w-4 h-4" />
                {issuingCerts ? 'Menerbitkan...' : 'Terbitkan E-Sertifikat Massal'}
              </button>
              <button
                onClick={() => setActivePanel(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="px-3 py-3">Tiket</th>
                  <th className="px-3 py-3">Peserta</th>
                  <th className="px-3 py-3">Identitas</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Presensi</th>
                  <th className="px-3 py-3">Sertifikat</th>
                  <th className="px-3 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50">
                    <td className="px-3 py-3 font-mono font-bold">{reg.ticketCode}</td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-900">{reg.name}</p>
                      <p className="text-slate-500">{reg.email}</p>
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {reg.participantType === 'mahasiswa'
                        ? `${reg.nim || '-'} • ${reg.prodi || '-'}`
                        : `${reg.profession || 'Umum'} • ${reg.institution || '-'}`}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          reg.status === 'confirmed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : reg.status === 'pending'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {reg.status}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {reg.attendance ? (
                        <div>
                          <span className="text-emerald-700 font-semibold">Hadir</span>
                          <p className="text-[11px] text-slate-400">
                            {new Date(reg.attendance.scannedAt).toLocaleTimeString('id-ID')} •{' '}
                            {reg.attendance.scannedByName}
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Belum hadir</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {reg.certificate ? (
                        <span className="font-mono text-campus-700 font-semibold">
                          {reg.certificate.verifyCode}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {reg.status === 'pending' && (
                        <div className="inline-flex gap-1">
                          <button
                            onClick={() => handleUpdateRegStatus(reg.id, 'confirmed')}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                            title="Setujui"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleUpdateRegStatus(reg.id, 'cancelled')}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                            title="Tolak"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {registrations.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      Belum ada peserta terdaftar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal: Create Event */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-xl my-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Buat Event Baru</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul Event *
                </label>
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori *
                  </label>
                  <select
                    required
                    value={eventForm.categoryId}
                    onChange={(e) => setEventForm({ ...eventForm, categoryId: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kuota Peserta *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={eventForm.quota}
                    onChange={(e) => setEventForm({ ...eventForm, quota: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lokasi / Ruangan *
                </label>
                <input
                  type="text"
                  required
                  value={eventForm.location}
                  onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Waktu Mulai *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={eventForm.startAt}
                    onChange={(e) => setEventForm({ ...eventForm, startAt: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Waktu Selesai *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={eventForm.endAt}
                    onChange={(e) => setEventForm({ ...eventForm, endAt: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Poster Event (JPG/PNG/WEBP, maks 5MB)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPosterFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-campus-50 file:text-campus-700 file:font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deskripsi Event *
                </label>
                <textarea
                  rows={3}
                  required
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={eventForm.requireApproval}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, requireApproval: e.target.checked })
                  }
                  className="rounded border-slate-300"
                />
                Wajibkan persetujuan panitia sebelum tiket dikonfirmasi
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 bg-campus-600 text-white text-sm font-semibold rounded-xl hover:bg-campus-700 disabled:opacity-60"
                >
                  {creating ? 'Menyimpan...' : 'Publikasikan Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
