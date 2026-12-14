import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Building2,
  Calendar,
  Users,
  CheckCircle2,
  Award,
  Sparkles,
  Plus,
  Trash2,
  Copy,
  Check,
  XCircle,
} from 'lucide-react';
import { apiRequest, getAuthUser } from '../services/api';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const user = getAuthUser();

  const [stats, setStats] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [genForm, setGenForm] = useState({ orgName: '', picName: '', email: '' });
  const [generating, setGenerating] = useState(false);
  const [generatedCreds, setGeneratedCreds] = useState(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/admin/login');
      return;
    }
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [statsRes, orgsRes, catsRes] = await Promise.all([
        apiRequest('/admin/stats'),
        apiRequest('/admin/organizations'),
        apiRequest('/admin/categories'),
      ]);
      setStats(statsRes.stats);
      setOrganizations(orgsRes.organizations || []);
      setCategories(catsRes.categories || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateUkm = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await apiRequest('/admin/organizations/generate', {
        method: 'POST',
        body: genForm,
      });
      setGeneratedCreds(res.credentials);
      setGenForm({ orgName: '', picName: '', email: '' });
      loadAll();
    } catch (err) {
      alert(err.message || 'Gagal generate akun UKM.');
    } finally {
      setGenerating(false);
    }
  };

  const handleVerifyOrg = async (id, status) => {
    try {
      await apiRequest(`/admin/organizations/${id}/verify`, {
        method: 'PATCH',
        body: { status },
      });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      await apiRequest('/admin/categories', {
        method: 'POST',
        body: { name: newCategoryName.trim() },
      });
      setNewCategoryName('');
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await apiRequest(`/admin/categories/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const copyGeneratedCreds = () => {
    if (!generatedCreds) return;
    const text = `Organisasi: ${generatedCreds.orgName}\nEmail: ${generatedCreds.email}\nPassword: ${generatedCreds.password}`;
    navigator.clipboard.writeText(text);
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 2000);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center text-slate-500">
        Memuat dashboard Admin Dekanat...
      </div>
    );
  }

  const statCards = [
    { label: 'Total Organisasi', value: stats?.totalOrgs ?? 0, icon: Building2, color: 'text-blue-600 bg-blue-50' },
    { label: 'Total Event', value: stats?.totalEvents ?? 0, icon: Calendar, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Total Pendaftar', value: stats?.totalRegistrations ?? 0, icon: Users, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Total Hadir', value: stats?.totalAttendances ?? 0, icon: CheckCircle2, color: 'text-teal-600 bg-teal-50' },
    { label: 'E-Sertifikat Terbit', value: stats?.totalCertificates ?? 0, icon: Award, color: 'text-amber-600 bg-amber-50' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard Admin Dekanat</h1>
          <p className="text-xs text-slate-500">
            Monitoring kegiatan kampus, verifikasi organisasi/UKM, dan manajemen kategori.
          </p>
        </div>
      </div>

      {/* System Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className={`w-9 h-9 rounded-xl ${item.color} flex items-center justify-center mb-3`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{item.value}</p>
              <p className="text-xs text-slate-500 font-medium">{item.label}</p>
            </div>
          );
        })}
      </div>

      {/* 1-Klik Generate Akun UKM */}
      <section className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-md space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <h2 className="text-lg font-bold">1-Klik Generate Akun UKM / Organisasi</h2>
        </div>
        <p className="text-xs text-slate-300">
          Otomatis membuat akun <code className="bg-white/10 px-1.5 py-0.5 rounded">organizer</code> + profil{' '}
          <code className="bg-white/10 px-1.5 py-0.5 rounded">Organization</code> berstatus{' '}
          <strong>approved</strong> beserta password acak. Kosongkan field jika ingin dibuat otomatis.
        </p>

        <form onSubmit={handleGenerateUkm} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Nama UKM (opsional)"
            value={genForm.orgName}
            onChange={(e) => setGenForm({ ...genForm, orgName: e.target.value })}
            className="px-3.5 py-2.5 text-sm rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
          <input
            type="text"
            placeholder="Nama PIC (opsional)"
            value={genForm.picName}
            onChange={(e) => setGenForm({ ...genForm, picName: e.target.value })}
            className="px-3.5 py-2.5 text-sm rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
          <input
            type="email"
            placeholder="Email Login (opsional)"
            value={genForm.email}
            onChange={(e) => setGenForm({ ...genForm, email: e.target.value })}
            className="px-3.5 py-2.5 text-sm rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-400 text-slate-950 font-bold text-sm rounded-xl hover:bg-amber-300 disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? 'Membuat...' : 'Generate Akun UKM'}
          </button>
        </form>

        {generatedCreds && (
          <div className="bg-emerald-950/60 border border-emerald-500/50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs space-y-1">
              <p className="font-bold text-emerald-300">Kredensial Akun UKM Baru (Simpan sekarang):</p>
              <p>
                Organisasi: <strong>{generatedCreds.orgName}</strong> • Email:{' '}
                <code className="font-mono bg-black/30 px-1.5 py-0.5 rounded">{generatedCreds.email}</code> • Password:{' '}
                <code className="font-mono bg-black/30 px-1.5 py-0.5 rounded">{generatedCreds.password}</code>
              </p>
            </div>
            <button
              onClick={copyGeneratedCreds}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 shrink-0"
            >
              {copiedCreds ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedCreds ? 'Tersalin!' : 'Salin Kredensial'}
            </button>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Verifikasi Organisasi / UKM */}
        <section className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            Daftar &amp; Verifikasi Organisasi / UKM ({organizations.length})
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="px-3 py-3">Organisasi</th>
                  <th className="px-3 py-3">Akun PIC</th>
                  <th className="px-3 py-3">Event</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {organizations.map((org) => (
                  <tr key={org.id}>
                    <td className="px-3 py-3">
                      <p className="font-bold text-slate-900">{org.name}</p>
                      <p className="text-slate-500 line-clamp-1">{org.description}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-medium text-slate-800">{org.user?.name}</p>
                      <p className="text-slate-500">{org.user?.email}</p>
                    </td>
                    <td className="px-3 py-3 font-semibold">{org._count?.events ?? 0}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          org.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : org.status === 'rejected'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {org.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="inline-flex gap-1">
                        {org.status !== 'approved' && (
                          <button
                            onClick={() => handleVerifyOrg(org.id, 'approved')}
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                            title="Setujui"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                        {org.status !== 'rejected' && (
                          <button
                            onClick={() => handleVerifyOrg(org.id, 'rejected')}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                            title="Tolak"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Kelola Kategori Event */}
        <section className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Kategori Event</h2>

          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              type="text"
              required
              placeholder="Nama kategori baru..."
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
            <button
              type="submit"
              className="p-2.5 bg-campus-600 text-white rounded-xl hover:bg-campus-700"
              title="Tambah Kategori"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {categories.map((cat) => (
              <div key={cat.id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <p className="font-semibold text-slate-800">{cat.name}</p>
                  <p className="text-xs text-slate-400">
                    /{cat.slug} • {cat._count?.events ?? 0} event
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                  title="Hapus Kategori"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
