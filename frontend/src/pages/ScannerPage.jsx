import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  QrCode,
  UserCheck,
  LogOut,
  Keyboard,
} from "lucide-react";
import { apiRequest } from "../services/api";

export default function ScannerPage() {
  const { eventId } = useParams();
  const [eventInfo, setEventInfo] = useState(null);
  const [scannerSession, setScannerSession] = useState(() => {
    const saved = sessionStorage.getItem(`scanner_session_${eventId}`);
    return saved ? JSON.parse(saved) : null;
  });

  const [nim, setNim] = useState("");
  const [name, setName] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [manualCode, setManualCode] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({ totalConfirmed: 0, totalAttended: 0 });
  const [cameraActive, setCameraActive] = useState(false);

  const scannerRef = useRef(null);
  const lastScannedRef = useRef({ code: "", time: 0 });

  useEffect(() => {
    apiRequest(`/scanner/event/${eventId}`)
      .then((res) => setEventInfo(res.event))
      .catch((err) => setAuthError(err.message));
  }, [eventId]);

  const fetchHistory = async (token) => {
    try {
      const res = await apiRequest("/scanner/history", { token });
      setHistory(res.attendances || []);
      setStats(res.stats || { totalConfirmed: 0, totalAttended: 0 });
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (scannerSession?.token) {
      fetchHistory(scannerSession.token);
    }
  }, [scannerSession]);

  useEffect(() => {
    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const handleScannerLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    try {
      const res = await apiRequest("/scanner/auth", {
        method: "POST",
        body: { eventId: Number(eventId), nim, name },
      });
      const sessionData = { token: res.token, scanner: res.scanner };
      sessionStorage.setItem(
        `scanner_session_${eventId}`,
        JSON.stringify(sessionData),
      );
      setScannerSession(sessionData);
      setEventInfo(res.event);
    } catch (err) {
      setAuthError(err.message || "Gagal login panitia.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await stopCamera();
    sessionStorage.removeItem(`scanner_session_${eventId}`);
    setScannerSession(null);
  };

  const processCheckin = async (ticketCode) => {
    if (!ticketCode || !scannerSession?.token) return;
    const now = Date.now();
    if (
      lastScannedRef.current.code === ticketCode &&
      now - lastScannedRef.current.time < 3000
    ) {
      return;
    }
    lastScannedRef.current = { code: ticketCode, time: now };

    try {
      const res = await apiRequest("/scanner/checkin", {
        method: "POST",
        token: scannerSession.token,
        body: { ticketCode },
      });
      setScanResult({
        type: "success",
        message: res.message,
        participant: res.registration,
      });
      fetchHistory(scannerSession.token);
    } catch (err) {
      const status = err.data?.status;
      setScanResult({
        type: status === "duplicate" ? "warning" : "error",
        message: err.message,
        participant: err.data?.registration,
      });
    }
  };

  const startCamera = async () => {
    try {
      if (scannerRef.current && scannerRef.current.isScanning) {
        await scannerRef.current.stop();
      }
      const html5QrCode = new Html5Qrcode("qr-reader");
      scannerRef.current = html5QrCode;

      const config = { fps: 10, qrbox: { width: 240, height: 240 } };
      const onSuccess = (decodedText) => {
        processCheckin(decodedText.trim());
      };

      try {
        await html5QrCode.start(
          { facingMode: "environment" },
          config,
          onSuccess,
          () => {},
        );
      } catch {
        const cameras = await Html5Qrcode.getCameras();
        if (!cameras || cameras.length === 0) {
          throw new Error("Tidak ada kamera terdeteksi pada perangkat ini.");
        }
        await html5QrCode.start(cameras[0].id, config, onSuccess, () => {});
      }

      setCameraActive(true);
    } catch (err) {
      alert(
        err?.message ||
          "Tidak dapat mengakses kamera. Pastikan izin kamera aktif atau gunakan input manual.",
      );
      setCameraActive(false);
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      await scannerRef.current.stop();
      scannerRef.current.clear();
    }
    setCameraActive(false);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    processCheckin(manualCode.trim());
    setManualCode("");
  };

  if (!scannerSession) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-8 bg-slate-900">
        <div className="w-full max-w-md bg-white rounded-2xl p-6 shadow-xl space-y-5">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-campus-600 text-white flex items-center justify-center mx-auto">
              <QrCode className="w-6 h-6" />
            </div>
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-campus-600">
              Rapid Scanner Panitia
            </span>
            <h1 className="text-xl font-bold text-slate-900">
              {eventInfo ? eventInfo.title : `Event #${eventId}`}
            </h1>
            {eventInfo && (
              <p className="text-xs text-slate-500">
                {eventInfo.organization?.name} • {eventInfo.location}
              </p>
            )}
          </div>

          <form onSubmit={handleScannerLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NIM Panitia *
              </label>
              <input
                type="text"
                required
                value={nim}
                onChange={(e) => setNim(e.target.value)}
                placeholder="Contoh: 220411100042"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-campus-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lengkap (sesuai daftar panitia) *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-campus-500"
              />
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 bg-campus-600 text-white font-semibold text-sm rounded-xl hover:bg-campus-700 disabled:opacity-60"
            >
              {authLoading ? "Memverifikasi..." : "Masuk Mode Scanner"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 text-white px-4 py-6">
      <div className="max-w-lg mx-auto space-y-5">
        {/* Header Bar */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-blue-400 font-semibold truncate">
              {eventInfo?.title || `Event #${eventId}`}
            </p>
            <p className="text-sm font-bold truncate">
              {scannerSession.scanner.name} ({scannerSession.scanner.nim})
            </p>
            <p className="text-xs text-slate-400">
              {scannerSession.scanner.roleName}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2.5 rounded-xl bg-slate-800 text-rose-400 hover:bg-slate-700 shrink-0"
            title="Keluar Scanner"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* Live Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5">
            <p className="text-xs text-slate-400">Sudah Hadir</p>
            <p className="text-2xl font-extrabold text-emerald-400">
              {stats.totalAttended}
            </p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5">
            <p className="text-xs text-slate-400">Total Terkonfirmasi</p>
            <p className="text-2xl font-extrabold text-white">
              {stats.totalConfirmed}
            </p>
          </div>
        </div>

        {/* Camera Scanner Box */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Camera className="w-4 h-4 text-blue-400" />
              Scanner Kamera QR
            </h2>
            {!cameraActive ? (
              <button
                onClick={startCamera}
                className="px-3.5 py-1.5 rounded-lg bg-campus-600 text-xs font-semibold hover:bg-campus-700"
              >
                Aktifkan Kamera
              </button>
            ) : (
              <button
                onClick={stopCamera}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-rose-600 text-xs font-semibold hover:bg-rose-700"
              >
                <CameraOff className="w-3.5 h-3.5" /> Matikan
              </button>
            )}
          </div>

          <div className="relative w-full rounded-xl overflow-hidden bg-slate-950 min-h-[220px]">
            <div id="qr-reader" className="w-full" />
            {!cameraActive && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <p className="text-xs text-slate-500">Kamera belum aktif</p>
              </div>
            )}
          </div>

          {/* Manual Fallback */}
          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Keyboard className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Input kode tiket manual (TKT-...)"
                className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-campus-500"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700"
            >
              Check-in
            </button>
          </form>
        </div>

        {/* Instant Feedback Banner */}
        {scanResult && (
          <div
            className={`rounded-2xl p-4 border flex items-start gap-3 ${
              scanResult.type === "success"
                ? "bg-emerald-950/70 border-emerald-500 text-emerald-100"
                : scanResult.type === "warning"
                  ? "bg-amber-950/70 border-amber-500 text-amber-100"
                  : "bg-rose-950/70 border-rose-500 text-rose-100"
            }`}
          >
            {scanResult.type === "success" ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
            ) : scanResult.type === "warning" ? (
              <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0" />
            ) : (
              <XCircle className="w-6 h-6 text-rose-400 shrink-0" />
            )}
            <div className="text-sm">
              <p className="font-bold">{scanResult.message}</p>
              {scanResult.participant && (
                <p className="text-xs opacity-80 mt-0.5">
                  {scanResult.participant.ticketCode} •{" "}
                  {scanResult.participant.email}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Recent Scans */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-400" />
            Riwayat Check-in Terbaru
          </h3>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500">
              Belum ada peserta yang check-in.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {history.map((att) => (
                <div
                  key={att.id}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">
                      {att.registration?.name}
                    </p>
                    <p className="text-slate-400">
                      {att.registration?.ticketCode} • Petugas:{" "}
                      {att.scannedByName}
                    </p>
                  </div>
                  <span className="text-emerald-400 font-mono shrink-0">
                    {new Date(att.scannedAt).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
