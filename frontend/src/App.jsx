import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import EventDetailPage from './pages/EventDetailPage';
import TicketLookupPage from './pages/TicketLookupPage';
import VerifyCertificatePage from './pages/VerifyCertificatePage';
import ScannerPage from './pages/ScannerPage';
import OrganizerLoginPage from './pages/OrganizerLoginPage';
import OrganizerDashboardPage from './pages/OrganizerDashboardPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="flex-1">
          <Routes>
            {/* Portal 1: Publik & Mahasiswa (Zero-Friction) */}
            <Route path="/" element={<HomePage />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/tickets/lookup" element={<TicketLookupPage />} />
            <Route path="/certificates/verify/:verifyCode" element={<VerifyCertificatePage />} />

            {/* Portal 2: Rapid Scanner Panitia (Mobile-First) */}
            <Route path="/scan/:eventId" element={<ScannerPage />} />

            {/* Portal 3: Penyelenggara UKM / BEM */}
            <Route path="/penyelenggara/login" element={<OrganizerLoginPage />} />
            <Route path="/penyelenggara/dashboard" element={<OrganizerDashboardPage />} />

            {/* Portal 4: Admin Dekanat */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
