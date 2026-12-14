import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

/**
 * Generate an e-Certificate PDF buffer with an embedded verification QR code.
 */
export async function generateCertificatePdfBuffer({
  participantName,
  participantMeta,
  eventTitle,
  organizationName,
  eventDateText,
  location,
  certNumber,
  verifyCode,
  verifyUrl,
}) {
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 140,
    margin: 1,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
  const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 40,
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;

    // Background & decorative border
    doc.rect(0, 0, pageWidth, pageHeight).fill('#f8fafc');
    doc
      .lineWidth(3)
      .strokeColor('#1e3a8a')
      .rect(24, 24, pageWidth - 48, pageHeight - 48)
      .stroke();
    doc
      .lineWidth(1)
      .strokeColor('#93c5fd')
      .rect(32, 32, pageWidth - 64, pageHeight - 64)
      .stroke();

    // Header
    doc
      .fillColor('#1e3a8a')
      .font('Helvetica-Bold')
      .fontSize(14)
      .text(organizationName.toUpperCase(), 0, 62, { align: 'center' });

    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(34)
      .text('SERTIFIKAT PENGHARGAAN', 0, 92, { align: 'center' });

    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(12)
      .text(`Nomor: ${certNumber}`, 0, 136, { align: 'center' });

    // Body
    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(14)
      .text('Diberikan kepada:', 0, 178, { align: 'center' });

    doc
      .fillColor('#1e3a8a')
      .font('Helvetica-Bold')
      .fontSize(28)
      .text(participantName, 60, 206, { align: 'center', width: pageWidth - 120 });

    if (participantMeta) {
      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(12)
        .text(participantMeta, 60, 246, { align: 'center', width: pageWidth - 120 });
    }

    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(14)
      .text('Atas partisipasinya sebagai PESERTA dalam kegiatan:', 0, 282, { align: 'center' });

    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(20)
      .text(eventTitle, 70, 310, { align: 'center', width: pageWidth - 140 });

    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(12)
      .text(`${eventDateText} • ${location}`, 60, 352, {
        align: 'center',
        width: pageWidth - 120,
      });

    // Footer: Signature & QR Verification
    const footerY = pageHeight - 150;

    // Left signature block
    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(11)
      .text('Penyelenggara Kegiatan,', 80, footerY);

    doc
      .moveTo(80, footerY + 58)
      .lineTo(250, footerY + 58)
      .lineWidth(1)
      .strokeColor('#64748b')
      .stroke();

    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(organizationName, 80, footerY + 66);

    // Right QR block
    const qrX = pageWidth - 175;
    doc.image(qrBuffer, qrX, footerY - 10, { width: 92, height: 92 });
    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(9)
      .text(`Verifikasi: ${verifyCode}`, qrX - 15, footerY + 86, {
        width: 122,
        align: 'center',
      });

    doc.end();
  });
}
