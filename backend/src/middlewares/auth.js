import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';

const getJwtSecret = () => process.env.JWT_SECRET || 'campus-event-super-secret-jwt-key';

export const authenticateJWT = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Token autentikasi tidak ditemukan.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, getJwtSecret());

    if (decoded.type === 'scanner') {
      return res.status(403).json({ message: 'Token scanner tidak valid untuk rute ini.' });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { organization: true },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Akun tidak ditemukan atau dinonaktifkan.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Token tidak valid atau telah kedaluwarsa.' });
  }
};

export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses ke fitur ini.' });
    }
    next();
  };
};

export const authenticateScannerJWT = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Sesi scanner tidak ditemukan. Silakan login panitia.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, getJwtSecret());

    if (decoded.type !== 'scanner') {
      return res.status(403).json({ message: 'Token bukan sesi scanner panitia.' });
    }

    const scanner = await prisma.eventScanner.findUnique({
      where: { id: decoded.scannerId },
      include: { event: true },
    });

    if (!scanner) {
      return res.status(401).json({ message: 'Data panitia scanner tidak lagi terdaftar.' });
    }

    req.scanner = scanner;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Sesi scanner kedaluwarsa. Silakan login ulang.' });
  }
};
