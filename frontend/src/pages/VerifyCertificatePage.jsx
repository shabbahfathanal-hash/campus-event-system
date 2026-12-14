import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, Download, ArrowLeft } from 'lucide-react';
import { apiRequest } from '../services/api';

export default function VerifyCertificatePage() {
  const { verifyCode } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const verify = async () => {
      setLoading(true);
      try {
        const res = await apiRequest(`/public/certificates/verify/${encodeURIComponent(verifyCode)}`);
        setResult(res.certificate);
      } catch (err) {
        setError(err.message || 'Sertifikat tidak ditemukan.');
      } finally {
        setLoading(false);
      }
    };
    verify();
  }, [verifyCode]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center text-slate-500">
        Memverifikasi keaslian sertifikat...
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-campus-600"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
      </Link>

      {error || !result ? (
        <div className="bg-white rounded-2xl border-2 border-rose-300 p-8 text-center space-y-3 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Sertifikat Tidak Valid</h1>
          <p className="text-sm text-slate-600">{error}</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border-2 border-emerald-500 p-8 space-y-6 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Terverifikasi Asli
              </span>
              <h1 className="text-xl font-bold text-slate-900">E-Sertifikat Resmi Kampus</h1>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-5 space-y-3 text-sm">
            <div className="flex justify-between gap-4 border-b border-slate-200 pb-2">
              <span className="text-slate-500">Nomor Sertifikat</span>
              <span className="font-mono font-bold text-slate-900">{result.certNumber}</span>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-200 pb-2">
              <span className="text-slate-500">Kode Verifikasi</span>
              <span className="font-mono font-bold text-campus-700">{result.verifyCode}</span>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-200 pb-2">
              <span className="text-slate-500">Nama Penerima</span>
              <span className="font-bold text-slate-900">{result.participantName}</span>
            </div>
            {result.nim && (
              <div className="flex justify-between gap-4 border-b border-slate-200 pb-2">
                <span className="text-slate-500">NIM / Prodi</span>
                <span className="font-medium text-slate-800">
                  {result.nim} • {result.prodi}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-4 border-b border-slate-200 pb-2">
              <span className="text-slate-500">Kegiatan</span>
              <span className="font-semibold text-slate-900 text-right">{result.eventTitle}</span>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-200 pb-2">
              <span className="text-slate-500">Penyelenggara</span>
              <span className="font-medium text-slate-800">{result.organizationName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Diterbitkan Pada</span>
              <span className="font-medium text-slate-800">
                {new Date(result.issuedAt).toLocaleDateString('id-ID', {
                  dateStyle: 'long',
                })}
              </span>
            </div>
          </div>

          <a
            href={`/api/public/certificates/download/${result.verifyCode}`}
            target="_blank"
            rel="noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-campus-600 text-white font-semibold text-sm hover:bg-campus-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            Unduh E-Sertifikat (PDF)
          </a>
        </div>
      )}
    </div>
  );
}
