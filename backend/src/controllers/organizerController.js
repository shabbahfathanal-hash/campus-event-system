import fs from 'fs';
import path from 'path';
import XLSX from 'xlsx';
import prisma from '../lib/prisma.js';
import { generateCertNumber, generateVerifyCode } from '../utils/codeGenerator.js';

export const getOrganizerDashboard = async (req, res) => {
  try {
    const org = req.user.organization;
    if (!org) {
      return res.status(404).json({ message: 'Profil organisasi tidak ditemukan.' });
    }

    const events = await prisma.event.findMany({
      where: { organizationId: org.id },
      include: {
        category: true,
        _count: {
          select: {
            registrations: { where: { status: { not: 'cancelled' } } },
            scanners: true,
          },
        },
        registrations: {
          select: {
            id: true,
            status: true,
            attendance: { select: { id: true } },
            certificate: { select: { id: true } },
          },
        },
      },
      orderBy: { startAt: 'desc' },
    });

    const formattedEvents = events.map((ev) => {
      const attendedCount = ev.registrations.filter((r) => r.attendance !== null).length;
      const certifiedCount = ev.registrations.filter((r) => r.certificate !== null).length;
      const pendingCount = ev.registrations.filter((r) => r.status === 'pending').length;
      const { registrations, ...rest } = ev;
      return {
        ...rest,
        registeredCount: ev._count.registrations,
        scannerCount: ev._count.scanners,
        attendedCount,
        certifiedCount,
        pendingCount,
      };
    });

    return res.json({
      organization: org,
      events: formattedEvents,
    });
  } catch (error) {
    console.error('getOrganizerDashboard error:', error);
    return res.status(500).json({ message: 'Gagal memuat dashboard penyelenggara.' });
  }
};

export const createEvent = async (req, res) => {
  try {
    const org = req.user.organization;
    if (!org) {
      return res.status(404).json({ message: 'Organisasi tidak ditemukan.' });
    }
    if (org.status !== 'approved') {
      return res.status(403).json({
        message: 'Organisasi Anda belum diverifikasi oleh Admin Dekanat.',
      });
    }

    const {
      title,
      description,
      location,
      categoryId,
      startAt,
      endAt,
      quota,
      requireApproval,
      proposalHardFile,
      status,
    } = req.body;

    if (!title || !description || !location || !categoryId || !startAt || !endAt) {
      return res.status(400).json({ message: 'Semua field utama event wajib diisi.' });
    }

    const startDate = new Date(startAt);
    const endDate = new Date(endAt);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      return res.status(400).json({ message: 'Waktu selesai harus lebih akhir dari waktu mulai.' });
    }

    const posterUrl = req.file ? `/uploads/posters/${req.file.filename}` : null;

    const event = await prisma.event.create({
      data: {
        organizationId: org.id,
        categoryId: Number(categoryId),
        title: String(title).trim(),
        description: String(description).trim(),
        location: String(location).trim(),
        startAt: startDate,
        endAt: endDate,
        quota: Number(quota) || 100,
        requireApproval: requireApproval === 'true' || requireApproval === true,
        posterUrl,
        proposalHardFile: proposalHardFile ? String(proposalHardFile).trim() : null,
        status: status || 'published',
      },
      include: { category: true },
    });

    return res.status(201).json({ message: 'Event berhasil dibuat.', event });
  } catch (error) {
    console.error('createEvent error:', error);
    return res.status(500).json({ message: 'Gagal membuat event.' });
  }
};

export const updateEvent = async (req, res) => {
  try {
    const org = req.user.organization;
    const eventId = Number(req.params.id);

    const existing = await prisma.event.findFirst({
      where: { id: eventId, organizationId: org.id },
    });

    if (!existing) {
      return res.status(404).json({ message: 'Event tidak ditemukan.' });
    }

    const {
      title,
      description,
      location,
      categoryId,
      startAt,
      endAt,
      quota,
      requireApproval,
      status,
    } = req.body;

    let posterUrl = existing.posterUrl;
    if (req.file) {
      posterUrl = `/uploads/posters/${req.file.filename}`;
      if (existing.posterUrl) {
        const oldPath = path.resolve(process.cwd(), existing.posterUrl.replace(/^\//, ''));
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
    }

    const updated = await prisma.event.update({
      where: { id: eventId },
      data: {
        title: title ? String(title).trim() : existing.title,
        description: description ? String(description).trim() : existing.description,
        location: location ? String(location).trim() : existing.location,
        categoryId: categoryId ? Number(categoryId) : existing.categoryId,
        startAt: startAt ? new Date(startAt) : existing.startAt,
        endAt: endAt ? new Date(endAt) : existing.endAt,
        quota: quota ? Number(quota) : existing.quota,
        requireApproval:
          requireApproval !== undefined
            ? requireApproval === 'true' || requireApproval === true
            : existing.requireApproval,
        status: status || existing.status,
        posterUrl,
      },
      include: { category: true },
    });

    return res.json({ message: 'Event berhasil diperbarui.', event: updated });
  } catch (error) {
    console.error('updateEvent error:', error);
    return res.status(500).json({ message: 'Gagal memperbarui event.' });
  }
};

export const deleteEvent = async (req, res) => {
  try {
    const org = req.user.organization;
    const eventId = Number(req.params.id);

    const existing = await prisma.event.findFirst({
      where: { id: eventId, organizationId: org.id },
    });

    if (!existing) {
      return res.status(404).json({ message: 'Event tidak ditemukan.' });
    }

    if (existing.posterUrl) {
      const oldPath = path.resolve(process.cwd(), existing.posterUrl.replace(/^\//, ''));
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    await prisma.event.delete({ where: { id: eventId } });
    return res.json({ message: 'Event berhasil dihapus.' });
  } catch (error) {
    console.error('deleteEvent error:', error);
    return res.status(500).json({ message: 'Gagal menghapus event.' });
  }
};

export const listEventScanners = async (req, res) => {
  try {
    const org = req.user.organization;
    const eventId = Number(req.params.eventId);

    const event = await prisma.event.findFirst({
      where: { id: eventId, organizationId: org.id },
    });
    if (!event) {
      return res.status(404).json({ message: 'Event tidak ditemukan.' });
    }

    const scanners = await prisma.eventScanner.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ scanners });
  } catch (error) {
    console.error('listEventScanners error:', error);
    return res.status(500).json({ message: 'Gagal memuat daftar scanner.' });
  }
};

export const addEventScanner = async (req, res) => {
  try {
    const org = req.user.organization;
    const eventId = Number(req.params.eventId);
    const { nim, name, roleName } = req.body;

    if (!nim || !name) {
      return res.status(400).json({ message: 'NIM dan Nama panitia wajib diisi.' });
    }

    const event = await prisma.event.findFirst({
      where: { id: eventId, organizationId: org.id },
    });
    if (!event) {
      return res.status(404).json({ message: 'Event tidak ditemukan.' });
    }

    const existing = await prisma.eventScanner.findUnique({
      where: {
        eventId_nim: {
          eventId,
          nim: String(nim).trim(),
        },
      },
    });

    if (existing) {
      return res.status(409).json({ message: 'NIM panitia sudah terdaftar pada event ini.' });
    }

    const scanner = await prisma.eventScanner.create({
      data: {
        eventId,
        nim: String(nim).trim(),
        name: String(name).trim(),
        roleName: roleName ? String(roleName).trim() : 'Panitia Registrasi',
      },
    });

    return res.status(201).json({ message: 'Panitia scanner berhasil ditambahkan.', scanner });
  } catch (error) {
    console.error('addEventScanner error:', error);
    return res.status(500).json({ message: 'Gagal menambahkan panitia scanner.' });
  }
};

export const deleteEventScanner = async (req, res) => {
  try {
    const org = req.user.organization;
    const eventId = Number(req.params.eventId);
    const scannerId = Number(req.params.scannerId);

    const event = await prisma.event.findFirst({
      where: { id: eventId, organizationId: org.id },
    });
    if (!event) {
      return res.status(404).json({ message: 'Event tidak ditemukan.' });
    }

    await prisma.eventScanner.delete({
      where: { id: scannerId },
    });

    return res.json({ message: 'Panitia scanner berhasil dihapus.' });
  } catch (error) {
    console.error('deleteEventScanner error:', error);
    return res.status(500).json({ message: 'Gagal menghapus panitia scanner.' });
  }
};

export const getEventRegistrations = async (req, res) => {
  try {
    const org = req.user.organization;
    const eventId = Number(req.params.eventId);

    const event = await prisma.event.findFirst({
      where: { id: eventId, organizationId: org.id },
      include: { category: true },
    });

    if (!event) {
      return res.status(404).json({ message: 'Event tidak ditemukan.' });
    }

    const registrations = await prisma.registration.findMany({
      where: { eventId },
      include: {
        attendance: true,
        certificate: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const summary = {
      total: registrations.length,
      confirmed: registrations.filter((r) => r.status === 'confirmed').length,
      pending: registrations.filter((r) => r.status === 'pending').length,
      cancelled: registrations.filter((r) => r.status === 'cancelled').length,
      attended: registrations.filter((r) => r.attendance !== null).length,
      certified: registrations.filter((r) => r.certificate !== null).length,
    };

    return res.json({ event, registrations, summary });
  } catch (error) {
    console.error('getEventRegistrations error:', error);
    return res.status(500).json({ message: 'Gagal memuat data peserta.' });
  }
};

export const updateRegistrationStatus = async (req, res) => {
  try {
    const org = req.user.organization;
    const eventId = Number(req.params.eventId);
    const regId = Number(req.params.regId);
    const { status } = req.body;

    if (!['confirmed', 'cancelled', 'pending'].includes(status)) {
      return res.status(400).json({ message: 'Status tidak valid.' });
    }

    const event = await prisma.event.findFirst({
      where: { id: eventId, organizationId: org.id },
    });
    if (!event) {
      return res.status(404).json({ message: 'Event tidak ditemukan.' });
    }

    const updated = await prisma.registration.update({
      where: { id: regId },
      data: { status },
    });

    return res.json({ message: 'Status pendaftar diperbarui.', registration: updated });
  } catch (error) {
    console.error('updateRegistrationStatus error:', error);
    return res.status(500).json({ message: 'Gagal memperbarui status pendaftar.' });
  }
};

export const exportAttendanceExcel = async (req, res) => {
  try {
    const org = req.user.organization;
    const eventId = Number(req.params.eventId);

    const event = await prisma.event.findFirst({
      where: { id: eventId, organizationId: org.id },
    });
    if (!event) {
      return res.status(404).json({ message: 'Event tidak ditemukan.' });
    }

    const registrations = await prisma.registration.findMany({
      where: { eventId },
      include: { attendance: true, certificate: true },
      orderBy: { createdAt: 'asc' },
    });

    const rows = registrations.map((r, idx) => ({
      No: idx + 1,
      'Kode Tiket': r.ticketCode,
      'Nama Peserta': r.name,
      Email: r.email,
      Kategori: r.participantType === 'mahasiswa' ? 'Mahasiswa' : 'Umum',
      NIM: r.nim || '-',
      'Program Studi': r.prodi || '-',
      Institusi: r.institution || '-',
      Profesi: r.profession || '-',
      'Status Tiket': r.status,
      'Status Hadir': r.attendance ? 'Hadir' : 'Belum Hadir',
      'Waktu Check-in': r.attendance
        ? new Date(r.attendance.scannedAt).toLocaleString('id-ID')
        : '-',
      'Petugas Scanner': r.attendance ? r.attendance.scannedBy : '-',
      'No. Sertifikat': r.certificate ? r.certificate.certNumber : '-',
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Presensi');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const safeTitle = event.title.replace(/[^a-z0-9]/gi, '_').slice(0, 30);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="Presensi-${safeTitle}.xlsx"`);
    return res.send(buffer);
  } catch (error) {
    console.error('exportAttendanceExcel error:', error);
    return res.status(500).json({ message: 'Gagal mengekspor data presensi ke Excel.' });
  }
};

export const issueBulkCertificates = async (req, res) => {
  try {
    const org = req.user.organization;
    const eventId = Number(req.params.eventId);

    const event = await prisma.event.findFirst({
      where: { id: eventId, organizationId: org.id },
    });
    if (!event) {
      return res.status(404).json({ message: 'Event tidak ditemukan.' });
    }

    const eligibleRegistrations = await prisma.registration.findMany({
      where: {
        eventId,
        status: 'confirmed',
        attendance: { isNot: null },
        certificate: { is: null },
      },
    });

    if (eligibleRegistrations.length === 0) {
      return res.json({
        message: 'Semua peserta yang hadir sudah memiliki e-sertifikat atau belum ada peserta yang hadir.',
        issuedCount: 0,
      });
    }

    let issuedCount = 0;
    for (const reg of eligibleRegistrations) {
      let verifyCode = generateVerifyCode();
      while (await prisma.certificate.findUnique({ where: { verifyCode } })) {
        verifyCode = generateVerifyCode();
      }

      const certNumber = generateCertNumber(eventId, reg.id);
      await prisma.certificate.create({
        data: {
          registrationId: reg.id,
          certNumber,
          verifyCode,
        },
      });
      issuedCount += 1;
    }

    return res.status(201).json({
      message: `Berhasil menerbitkan ${issuedCount} e-sertifikat untuk peserta yang hadir.`,
      issuedCount,
    });
  } catch (error) {
    console.error('issueBulkCertificates error:', error);
    return res.status(500).json({ message: 'Gagal menerbitkan e-sertifikat massal.' });
  }
};
