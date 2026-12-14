# Campus Event Calendar & Management System

Aplikasi web full-stack manajemen kegiatan kampus berbasis monorepo (`backend/` dan `frontend/`) dengan 4 portal terintegrasi.

## Arsitektur Monorepo

- `backend/` — Node.js (ES Modules), Express.js, Prisma ORM (SQLite), JWT, `bcryptjs`, `multer`, `pdfkit` + `qrcode`, `xlsx`, `cors`, `helmet`, `express-rate-limit` (Port `5000`).
- `frontend/` — React + Vite, Tailwind CSS, React Router DOM, `@fullcalendar/react`, `html5-qrcode`, `qrcode.react`, `lucide-react` (Port `5173`).

## 4 Portal Utama

1. **Portal Publik & Mahasiswa (`/`, `/events/:id`, `/tickets/lookup`, `/certificates/verify/:verifyCode`) — Zero-Friction**:
   - Kalender kegiatan kampus interaktif (FullCalendar) & daftar event.
   - Pendaftaran peserta (Mahasiswa / Umum) tanpa wajib login, langsung menghasilkan `ticketCode` + QR Code.
   - Pencarian tiket mandiri, pembatalan pendaftaran, unduh e-sertifikat PDF ber-QR, dan verifikasi keaslian sertifikat.
2. **Rapid Scanner Panitia (`/scan/:eventId`) — Mobile-First**:
   - Login kontekstual tanpa password menggunakan NIM & Nama yang didaftarkan di `EventScanner`.
   - Scan QR tiket peserta via kamera HP (`html5-qrcode`) atau input manual kode tiket, mencatat waktu hadir + audit trail petugas scanner.
3. **Portal Penyelenggara UKM / BEM (`/penyelenggara/login`, `/penyelenggara/dashboard`)**:
   - Login JWT, buat & hapus event beserta upload poster (`multer`), kelola staf scanner per event, spreadsheet presensi real-time, ekspor Excel (`.xlsx`), dan terbitkan e-sertifikat massal.
4. **Portal Admin Dekanat (`/admin/login`, `/admin/dashboard`)**:
   - Statistik sistem, kelola kategori event, verifikasi organisasi/UKM, dan **1-Klik Generate Akun UKM**.

## Cara Menjalankan Proyek

### 1. Setup & Jalankan Backend (Port 5000)

```bash
cd backend
npm install
npx prisma db push
node prisma/seed.js
npm run dev
```

Backend akan berjalan di `http://localhost:5000`.

### 2. Setup & Jalankan Frontend (Port 5173)

Buka terminal baru:

```bash
cd frontend
npm install
npm run dev
```

Frontend akan berjalan di `http://localhost:5173` (proxy `/api` dan `/uploads` otomatis diarahkan ke `http://localhost:5000`).

## Akun Demo (Hasil `seed.js`)

| Peran | URL Login | Email / Kredensial | Password |
| :--- | :--- | :--- | :--- |
| **Admin Dekanat** | `/admin/login` | `admin@kampus.ac.id` | `admin123` |
| **Penyelenggara UKM** | `/penyelenggara/login` | `bem@kampus.ac.id` | `ukm123` |
| **Panitia Scanner (Event #1)** | `/scan/1` | NIM: `220411100042` • Nama: `Budi Santoso` | *(Tanpa password)* |
| **Tiket Peserta Demo** | `/tickets/lookup` | `TKT-DEMO-001` atau `siti.aminah@mhs.kampus.ac.id` | *(Tanpa login)* |
