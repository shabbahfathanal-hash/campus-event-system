import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';

const getJwtSecret = () => process.env.JWT_SECRET || 'campus-event-super-secret-jwt-key';

export const getScannerEventInfo = async (req, res) => {
  try {
    const eventId = Number(req.params.eventId);
    if (Number.isNaN(eventId)) {
      return res.status(400).json({ message: 'ID event tidak valid.' });
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        title: true,
        location: true,
        startAt: true,
        endAt: true,
        status: true,
        organization: { select: { name: true } },
      },
    });

    if (!event) {
      return res.status(404).json({ message: 'Event tidak ditemukan.' });
    }

    return res.json({ event });
  } catch (error) {
    console.error('getScannerEventInfo error:', error);
    return res.status(500).json({ message: 'Gagal memuat informasi event.' });
  }
};

export const scannerAuth = async (req, res) => {
  try {
    const { eventId, nim, name } = req.body;

    if (!eventId || !nim || !name) {
      return res.status(400).json({ message: 'Event ID, NIM, dan Nama wajib diisi.' });
    }

    const numericEventId = Number(eventId);
    const trimmedNim = String(nim).trim();
    const trimmedName = String(name).trim();

    const scanner = await prisma.eventScanner.findUnique({
      where: {
        eventId_nim: {
          eventId: numericEventId,
          nim: trimmedNim,
        },
      },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            location: true,
            startAt: true,
            endAt: true,
            organization: { select: { name: true } },
          },
        },
      },
    });

    if (!scanner) {
      return res.status(401).json({
        message: 'NIM Anda belum terdaftar sebagai panitia scanner untuk event ini.',
      });
    }

    if (scanner.name.trim().toLowerCase() !== trimmedName.toLowerCase()) {
      return res.status(401).json({
        message: 'Nama tidak sesuai dengan data panitia yang didaftarkan.',
      });
    }

    const token = jwt.sign(
      {
        type: 'scanner',
        scannerId: scanner.id,
        eventId: scanner.eventId,
      },
      getJwtSecret(),
      { expiresIn: '24h' }
    );

    return res.json({
      token,
      scanner: {
        id: scanner.id,
        nim: scanner.nim,
        name: scanner.name,
        roleName: scanner.roleName,
        eventId: scanner.eventId,
      },
      event: scanner.event,
    });
  } catch (error) {
    console.error('scannerAuth error:', error);
    return res.status(500).json({ message: 'Gagal memverifikasi panitia scanner.' });
  }
};

export const checkinParticipant = async (req, res) => {
  try {
    const { ticketCode } = req.body;
    const scanner = req.scanner;

    if (!ticketCode || !String(ticketCode).trim()) {
      return res.status(400).json({ message: 'Kode tiket tidak boleh kosong.' });
    }

    const normalizedCode = String(ticketCode).trim().toUpperCase();

    const registration = await prisma.registration.findUnique({
      where: { ticketCode: normalizedCode },
      include: { attendance: true },
    });

    if (!registration || registration.eventId !== scanner.eventId) {
      return res.status(404).json({
        status: 'invalid',
        message: 'Tiket tidak ditemukan atau bukan untuk event ini.',
      });
    }

    if (registration.status === 'cancelled') {
      return res.status(400).json({
        status: 'cancelled',
        message: 'Tiket ini telah dibatalkan oleh peserta.',
        registration,
      });
    }

    if (registration.status === 'pending') {
      return res.status(400).json({
        status: 'pending',
        message: 'Pendaftaran peserta masih menunggu persetujuan penyelenggara.',
        registration,
      });
    }

    if (registration.attendance) {
      return res.status(409).json({
        status: 'duplicate',
        message: `Peserta ${registration.name} sudah melakukan check-in sebelumnya.`,
        registration,
        attendance: registration.attendance,
      });
    }

    const attendance = await prisma.attendance.create({
      data: {
        registrationId: registration.id,
        scannedByName: scanner.name,
        scannedByNim: scanner.nim,
        scannedBy: `${scanner.name} (${scanner.nim} - ${scanner.roleName})`,
      },
    });

    return res.status(201).json({
      status: 'success',
      message: `Check-in berhasil: ${registration.name}`,
      registration,
      attendance,
    });
  } catch (error) {
    console.error('checkinParticipant error:', error);
    return res.status(500).json({ message: 'Gagal mencatat kehadiran.' });
  }
};

export const getScannerHistory = async (req, res) => {
  try {
    const eventId = req.scanner.eventId;

    const attendances = await prisma.attendance.findMany({
      where: {
        registration: { eventId },
      },
      include: {
        registration: {
          select: {
            id: true,
            name: true,
            email: true,
            nim: true,
            prodi: true,
            institution: true,
            participantType: true,
            ticketCode: true,
          },
        },
      },
      orderBy: { scannedAt: 'desc' },
      take: 50,
    });

    const totalConfirmed = await prisma.registration.count({
      where: { eventId, status: 'confirmed' },
    });

    const totalAttended = await prisma.attendance.count({
      where: { registration: { eventId } },
    });

    return res.json({
      attendances,
      stats: {
        totalConfirmed,
        totalAttended,
      },
    });
  } catch (error) {
    console.error('getScannerHistory error:', error);
    return res.status(500).json({ message: 'Gagal memuat riwayat scan.' });
  }
};
