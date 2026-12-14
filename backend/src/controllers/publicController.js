import prisma from '../lib/prisma.js';
import { generateTicketCode } from '../utils/codeGenerator.js';
import { generateCertificatePdfBuffer } from '../utils/certificatePdf.js';

export const listCategories = async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
    });
    return res.json({ categories });
  } catch (error) {
    console.error('listCategories error:', error);
    return res.status(500).json({ message: 'Gagal memuat kategori.' });
  }
};

export const listPublicEvents = async (req, res) => {
  try {
    const { categoryId, search } = req.query;

    const where = {
      status: { in: ['published', 'finished'] },
      organization: { status: 'approved' },
    };

    if (categoryId) {
      where.categoryId = Number(categoryId);
    }

    if (search) {
      const q = String(search).trim();
      where.OR = [
        { title: { contains: q } },
        { location: { contains: q } },
        { description: { contains: q } },
      ];
    }

    const events = await prisma.event.findMany({
      where,
      include: {
        category: true,
        organization: {
          select: { id: true, name: true, logoUrl: true, status: true },
        },
        _count: {
          select: {
            registrations: {
              where: { status: { in: ['pending', 'confirmed'] } },
            },
          },
        },
      },
      orderBy: { startAt: 'asc' },
    });

    const formatted = events.map((ev) => ({
      ...ev,
      registeredCount: ev._count.registrations,
      remainingQuota: Math.max(0, ev.quota - ev._count.registrations),
    }));

    return res.json({ events: formatted });
  } catch (error) {
    console.error('listPublicEvents error:', error);
    return res.status(500).json({ message: 'Gagal memuat daftar event.' });
  }
};

export const getPublicEventById = async (req, res) => {
  try {
    const eventId = Number(req.params.id);
    if (Number.isNaN(eventId)) {
      return res.status(400).json({ message: 'ID event tidak valid.' });
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        category: true,
        organization: {
          select: { id: true, name: true, description: true, logoUrl: true, status: true },
        },
        _count: {
          select: {
            registrations: {
              where: { status: { in: ['pending', 'confirmed'] } },
            },
          },
        },
      },
    });

    if (!event || event.status === 'draft') {
      return res.status(404).json({ message: 'Event tidak ditemukan.' });
    }

    return res.json({
      event: {
        ...event,
        registeredCount: event._count.registrations,
        remainingQuota: Math.max(0, event.quota - event._count.registrations),
      },
    });
  } catch (error) {
    console.error('getPublicEventById error:', error);
    return res.status(500).json({ message: 'Gagal memuat detail event.' });
  }
};

export const registerForEvent = async (req, res) => {
  try {
    const eventId = Number(req.params.id);
    const {
      participantType = 'mahasiswa',
      name,
      email,
      nim,
      prodi,
      institution,
      profession,
    } = req.body;

    if (Number.isNaN(eventId)) {
      return res.status(400).json({ message: 'ID event tidak valid.' });
    }

    if (!name || !email) {
      return res.status(400).json({ message: 'Nama lengkap dan email wajib diisi.' });
    }

    if (participantType === 'mahasiswa' && (!nim || !prodi)) {
      return res.status(400).json({ message: 'NIM dan Program Studi wajib diisi untuk peserta mahasiswa.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        organization: { select: { name: true, status: true } },
        category: true,
      },
    });

    if (!event || event.status !== 'published') {
      return res.status(404).json({ message: 'Event tidak tersedia atau pendaftaran sudah ditutup.' });
    }

    const existingReg = await prisma.registration.findUnique({
      where: {
        eventId_email: {
          eventId,
          email: normalizedEmail,
        },
      },
    });

    if (existingReg && existingReg.status !== 'cancelled') {
      return res.status(409).json({
        message: 'Email ini sudah terdaftar pada event tersebut.',
        ticketCode: existingReg.ticketCode,
      });
    }

    const activeCount = await prisma.registration.count({
      where: {
        eventId,
        status: { in: ['pending', 'confirmed'] },
      },
    });

    if (activeCount >= event.quota) {
      return res.status(400).json({ message: 'Kuota peserta untuk event ini sudah penuh.' });
    }

    let ticketCode = generateTicketCode();
    // Ensure uniqueness
    while (await prisma.registration.findUnique({ where: { ticketCode } })) {
      ticketCode = generateTicketCode();
    }

    const status = event.requireApproval ? 'pending' : 'confirmed';

    let registration;
    if (existingReg && existingReg.status === 'cancelled') {
      registration = await prisma.registration.update({
        where: { id: existingReg.id },
        data: {
          participantType,
          name: String(name).trim(),
          nim: nim ? String(nim).trim() : null,
          prodi: prodi ? String(prodi).trim() : null,
          institution: institution ? String(institution).trim() : null,
          profession: profession ? String(profession).trim() : null,
          ticketCode,
          status,
        },
        include: {
          event: {
            include: { organization: { select: { name: true } }, category: true },
          },
        },
      });
    } else {
      registration = await prisma.registration.create({
        data: {
          eventId,
          participantType,
          name: String(name).trim(),
          email: normalizedEmail,
          nim: nim ? String(nim).trim() : null,
          prodi: prodi ? String(prodi).trim() : null,
          institution: institution ? String(institution).trim() : null,
          profession: profession ? String(profession).trim() : null,
          ticketCode,
          status,
        },
        include: {
          event: {
            include: { organization: { select: { name: true } }, category: true },
          },
        },
      });
    }

    return res.status(201).json({
      message:
        status === 'pending'
          ? 'Pendaftaran diterima dan menunggu konfirmasi penyelenggara.'
          : 'Pendaftaran berhasil! Simpan kode tiket dan QR Code Anda.',
      registration,
    });
  } catch (error) {
    console.error('registerForEvent error:', error);
    return res.status(500).json({ message: 'Gagal memproses pendaftaran.' });
  }
};

export const lookupTickets = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query || !String(query).trim()) {
      return res.status(400).json({ message: 'Masukkan kode tiket atau alamat email.' });
    }

    const q = String(query).trim();
    const isEmail = q.includes('@');

    const registrations = await prisma.registration.findMany({
      where: isEmail
        ? { email: q.toLowerCase() }
        : { ticketCode: q.toUpperCase() },
      include: {
        event: {
          include: {
            category: true,
            organization: { select: { id: true, name: true } },
          },
        },
        attendance: true,
        certificate: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ registrations });
  } catch (error) {
    console.error('lookupTickets error:', error);
    return res.status(500).json({ message: 'Gagal mencari data tiket.' });
  }
};

export const cancelRegistration = async (req, res) => {
  try {
    const { ticketCode } = req.params;
    const registration = await prisma.registration.findUnique({
      where: { ticketCode: String(ticketCode).trim().toUpperCase() },
      include: { attendance: true },
    });

    if (!registration) {
      return res.status(404).json({ message: 'Tiket tidak ditemukan.' });
    }

    if (registration.attendance) {
      return res.status(400).json({ message: 'Peserta yang sudah hadir tidak dapat membatalkan pendaftaran.' });
    }

    if (registration.status === 'cancelled') {
      return res.status(400).json({ message: 'Pendaftaran sudah dibatalkan sebelumnya.' });
    }

    const updated = await prisma.registration.update({
      where: { id: registration.id },
      data: { status: 'cancelled' },
    });

    return res.json({
      message: 'Pendaftaran berhasil dibatalkan.',
      registration: updated,
    });
  } catch (error) {
    console.error('cancelRegistration error:', error);
    return res.status(500).json({ message: 'Gagal membatalkan pendaftaran.' });
  }
};

export const verifyCertificate = async (req, res) => {
  try {
    const { verifyCode } = req.params;
    const certificate = await prisma.certificate.findUnique({
      where: { verifyCode: String(verifyCode).trim().toUpperCase() },
      include: {
        registration: {
          include: {
            attendance: true,
            event: {
              include: {
                organization: { select: { name: true } },
                category: true,
              },
            },
          },
        },
      },
    });

    if (!certificate) {
      return res.status(404).json({ valid: false, message: 'Sertifikat tidak ditemukan atau kode verifikasi tidak valid.' });
    }

    return res.json({
      valid: true,
      certificate: {
        certNumber: certificate.certNumber,
        verifyCode: certificate.verifyCode,
        issuedAt: certificate.issuedAt,
        participantName: certificate.registration.name,
        participantType: certificate.registration.participantType,
        nim: certificate.registration.nim,
        prodi: certificate.registration.prodi,
        institution: certificate.registration.institution,
        eventTitle: certificate.registration.event.title,
        eventLocation: certificate.registration.event.location,
        eventStartAt: certificate.registration.event.startAt,
        eventEndAt: certificate.registration.event.endAt,
        organizationName: certificate.registration.event.organization.name,
        scannedAt: certificate.registration.attendance?.scannedAt || null,
      },
    });
  } catch (error) {
    console.error('verifyCertificate error:', error);
    return res.status(500).json({ message: 'Gagal memverifikasi sertifikat.' });
  }
};

export const downloadCertificatePdf = async (req, res) => {
  try {
    const { verifyCode } = req.params;
    const certificate = await prisma.certificate.findUnique({
      where: { verifyCode: String(verifyCode).trim().toUpperCase() },
      include: {
        registration: {
          include: {
            event: {
              include: {
                organization: { select: { name: true } },
              },
            },
          },
        },
      },
    });

    if (!certificate) {
      return res.status(404).json({ message: 'Sertifikat tidak ditemukan.' });
    }

    const reg = certificate.registration;
    const ev = reg.event;

    const participantMeta =
      reg.participantType === 'mahasiswa'
        ? [reg.nim ? `NIM: ${reg.nim}` : null, reg.prodi].filter(Boolean).join(' • ')
        : [reg.profession, reg.institution].filter(Boolean).join(' • ');

    const eventDateText = new Date(ev.startAt).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const frontendBase = process.env.FRONTEND_URL || 'http://localhost:5173';
    const verifyUrl = `${frontendBase}/certificates/verify/${certificate.verifyCode}`;

    const pdfBuffer = await generateCertificatePdfBuffer({
      participantName: reg.name,
      participantMeta,
      eventTitle: ev.title,
      organizationName: ev.organization.name,
      eventDateText,
      location: ev.location,
      certNumber: certificate.certNumber,
      verifyCode: certificate.verifyCode,
      verifyUrl,
    });

    const safeFileName = `Sertifikat-${certificate.verifyCode}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('downloadCertificatePdf error:', error);
    return res.status(500).json({ message: 'Gagal membuat file PDF sertifikat.' });
  }
};
