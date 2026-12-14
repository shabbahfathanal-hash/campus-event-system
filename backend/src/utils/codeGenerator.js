import crypto from 'crypto';

export function generateTicketCode() {
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `TKT-${random}`;
}

export function generateVerifyCode() {
  return crypto.randomBytes(6).toString('hex').toUpperCase();
}

export function generateCertNumber(eventId, registrationId) {
  const year = new Date().getFullYear();
  const paddedEvent = String(eventId).padStart(3, '0');
  const paddedReg = String(registrationId).padStart(4, '0');
  return `CERT/${year}/EV-${paddedEvent}/${paddedReg}`;
}

export function generateSlug(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function generateRandomPassword(length = 10) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let result = '';
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    result += chars[bytes[i] % chars.length];
  }
  return result;
}
