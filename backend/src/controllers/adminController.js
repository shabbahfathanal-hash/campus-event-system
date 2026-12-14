import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma.js';
import { generateRandomPassword, generateSlug } from '../utils/codeGenerator.js';

export const getAdminStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalOrgs,
      pendingOrgs,
      approvedOrgs,
      totalEvents,
      totalRegistrations,
      totalAttendances,
      totalCertificates,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.organization.count(),
      prisma.organization.count({ where: { status: 'pending' } }),
      prisma.organization.count({ where: { status: 'approved' } }),
      prisma.event.count(),
      prisma.registration.count({ where: { status: { not: 'cancelled' } } }),
      prisma.attendance.count(),
      prisma.certificate.count(),
    ]);

    return res.json({
      stats: {
        totalUsers,
        totalOrgs,
        pendingOrgs,
        approvedOrgs,
        totalEvents,
        totalRegistrations,
        totalAttendances,
        totalCertificates,
      },
    });
  } catch (error) {
    console.error('getAdminStats error:', error);
    return res.status(500).json({ message: 'Gagal memuat statistik sistem.' });
  }
};

export const listAdminCategories = async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      include: { _count: { select: { events: true } } },
      orderBy: { name: 'asc' },
    });
    return res.json({ categories });
  } catch (error) {
    console.error('listAdminCategories error:', error);
    return res.status(500).json({ message: 'Gagal memuat kategori.' });
  }
};

export const createCategory = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Nama kategori wajib diisi.' });
    }

    const cleanName = String(name).trim();
    const slug = generateSlug(cleanName);

    const existing = await prisma.category.findFirst({
      where: { OR: [{ name: cleanName }, { slug }] },
    });
    if (existing) {
      return res.status(409).json({ message: 'Kategori dengan nama tersebut sudah ada.' });
    }

    const category = await prisma.category.create({
      data: { name: cleanName, slug },
    });

    return res.status(201).json({ message: 'Kategori berhasil ditambahkan.', category });
  } catch (error) {
    console.error('createCategory error:', error);
    return res.status(500).json({ message: 'Gagal menambahkan kategori.' });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const eventCount = await prisma.event.count({ where: { categoryId: id } });

    if (eventCount > 0) {
      return res.status(400).json({
        message: `Kategori masih digunakan oleh ${eventCount} event dan tidak dapat dihapus.`,
      });
    }

    await prisma.category.delete({ where: { id } });
    return res.json({ message: 'Kategori berhasil dihapus.' });
  } catch (error) {
    console.error('deleteCategory error:', error);
    return res.status(500).json({ message: 'Gagal menghapus kategori.' });
  }
};

export const listOrganizations = async (req, res) => {
  try {
    const organizations = await prisma.organization.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            createdAt: true,
          },
        },
        _count: { select: { events: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ organizations });
  } catch (error) {
    console.error('listOrganizations error:', error);
    return res.status(500).json({ message: 'Gagal memuat daftar organisasi.' });
  }
};

export const verifyOrganization = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ message: 'Status verifikasi tidak valid.' });
    }

    const organization = await prisma.organization.update({
      where: { id },
      data: {
        status,
        verifiedBy: req.user.email,
        verifiedAt: new Date(),
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return res.json({
      message: `Status organisasi diperbarui menjadi ${status}.`,
      organization,
    });
  } catch (error) {
    console.error('verifyOrganization error:', error);
    return res.status(500).json({ message: 'Gagal memverifikasi organisasi.' });
  }
};

export const generateUkmAccount = async (req, res) => {
  try {
    const { orgName, picName, email, description } = req.body;

    const cleanOrgName = orgName && String(orgName).trim()
      ? String(orgName).trim()
      : `UKM Kampus ${Math.floor(100 + Math.random() * 900)}`;

    const cleanPicName = picName && String(picName).trim()
      ? String(picName).trim()
      : `Pengurus ${cleanOrgName}`;

    let targetEmail = email && String(email).trim()
      ? String(email).trim().toLowerCase()
      : `${generateSlug(cleanOrgName).slice(0, 20) || 'ukm'}.${Math.floor(10 + Math.random() * 89)}@kampus.ac.id`;

    const existingUser = await prisma.user.findUnique({ where: { email: targetEmail } });
    if (existingUser) {
      return res.status(409).json({
        message: `Email ${targetEmail} sudah digunakan. Gunakan email lain atau kosongkan untuk auto-generate.`,
      });
    }

    const rawPassword = generateRandomPassword(10);
    const passwordHash = await bcrypt.hash(rawPassword, 10);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: cleanPicName,
          email: targetEmail,
          passwordHash,
          role: 'organizer',
          institution: 'Universitas Nusantara',
          isActive: true,
        },
      });

      const organization = await tx.organization.create({
        data: {
          userId: user.id,
          name: cleanOrgName,
          description: description
            ? String(description).trim()
            : `Unit Kegiatan Mahasiswa / Organisasi ${cleanOrgName}`,
          status: 'approved',
          verifiedBy: req.user.email,
          verifiedAt: new Date(),
        },
      });

      return { user, organization };
    });

    return res.status(201).json({
      message: 'Akun UKM & Organisasi berhasil dibuat dan langsung terverifikasi.',
      organization: created.organization,
      credentials: {
        orgName: created.organization.name,
        picName: created.user.name,
        email: targetEmail,
        password: rawPassword,
      },
    });
  } catch (error) {
    console.error('generateUkmAccount error:', error);
    return res.status(500).json({ message: 'Gagal membuat akun UKM secara otomatis.' });
  }
};
