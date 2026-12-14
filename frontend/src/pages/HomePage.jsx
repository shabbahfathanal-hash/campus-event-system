import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { CalendarDays, LayoutGrid, MapPin, Users, Search, Building2, Clock } from 'lucide-react';
import { apiRequest } from '../services/api';

export default function HomePage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' | 'grid'
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory) params.set('categoryId', selectedCategory);
      if (search.trim()) params.set('search', search.trim());

      const [catRes, evRes] = await Promise.all([
        apiRequest('/public/categories'),
        apiRequest(`/public/events?${params.toString()}`),
      ]);
      setCategories(catRes.categories || []);
      setEvents(evRes.events || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedCategory]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchData();
  };

  const calendarEvents = events.map((ev) => ({
    id: String(ev.id),
    title: ev.title,
    start: ev.startAt,
    end: ev.endAt,
    backgroundColor: ev.status === 'finished' ? '#64748b' : '#1d4ed8',
    borderColor: ev.status === 'finished' ? '#475569' : '#1e40af',
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-campus-900 via-campus-700 to-campus-600 rounded-2xl p-6 sm:p-10 text-white shadow-lg">
        <div className="max-w-3xl space-y-3">
          <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-semibold tracking-wide uppercase">
            Portal Kegiatan Kampus • Zero-Friction
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Kalender Event &amp; Kegiatan Mahasiswa
          </h1>
          <p className="text-blue-100 text-sm sm:text-base">
            Jelajahi seminar, workshop, kompetisi, dan agenda UKM/BEM. Daftar langsung tanpa perlu membuat akun dan dapatkan QR Tiket instan.
          </p>
        </div>
      </section>

      {/* Filter & View Switcher */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul event atau lokasi..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-campus-500"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-campus-500"
          >
            <option value="">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="px-4 py-2 bg-campus-600 text-white text-sm font-medium rounded-lg hover:bg-campus-700 transition-colors"
          >
            Cari
          </button>
        </form>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start md:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'calendar' ? 'bg-white text-campus-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <CalendarDays className="w-4 h-4" />
            Kalender
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'grid' ? 'bg-white text-campus-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            Daftar Event
          </button>
        </div>
      </section>

      {/* Main Content */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500">
          Memuat kalender kegiatan kampus...
        </div>
      ) : viewMode === 'calendar' ? (
        <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-sm">
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek',
            }}
            locale="id"
            events={calendarEvents}
            eventClick={(info) => navigate(`/events/${info.event.id}`)}
            height="auto"
          />
        </section>
      ) : null}

      {/* Always show upcoming event cards below calendar or when grid is active */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Agenda Kegiatan ({events.length})
          </h2>
        </div>

        {events.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500">
            Belum ada kegiatan yang sesuai dengan filter saat ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {events.map((ev) => (
              <div
                key={ev.id}
                onClick={() => navigate(`/events/${ev.id}`)}
                className="group cursor-pointer bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md hover:border-campus-500/40 transition-all flex flex-col"
              >
                {ev.posterUrl ? (
                  <img
                    src={ev.posterUrl}
                    alt={ev.title}
                    className="w-full h-44 object-cover bg-slate-100"
                  />
                ) : (
                  <div className="w-full h-36 bg-gradient-to-r from-slate-100 to-blue-50 flex items-center justify-center text-slate-400">
                    <CalendarDays className="w-10 h-10" />
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full bg-campus-50 text-campus-700">
                        {ev.category?.name}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">
                        Sisa kuota: {ev.remainingQuota}/{ev.quota}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 group-hover:text-campus-600 transition-colors line-clamp-2">
                      {ev.title}
                    </h3>

                    <div className="space-y-1 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{ev.organization?.name}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {new Date(ev.startAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}{' '}
                          •{' '}
                          {new Date(ev.startAt).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{ev.location}</span>
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-campus-600">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {ev.registeredCount} Terdaftar
                    </span>
                    <span>Daftar Sekarang →</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
