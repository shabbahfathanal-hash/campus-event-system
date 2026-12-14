import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Campus Event Calendar & Management System database...');

  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const organizerPasswordHash = await bcrypt.hash('ukm123', 10);

  // 1. Admin Dekanat
  const admin = await prisma.user.upsert({
    where: { email: 'admin@kampus.ac.id' },
    update: {},
    create: {
      name: 'Admin Dekanat Kemahasiswaan',
      email: 'admin@kampus.ac.id',
      passwordHash: adminPasswordHash,
      role: 'admin',
      institution: 'Universitas Nusantara',
      isActive: true,
    },
  });

  // 2. Organizer / UKM Demo
  const organizerUser = await prisma.user.upsert({
    where: { email: 'bem@kampus.ac.id' },
    update: {},
    create: {
      name: 'Pengurus BEM Fakultas Teknik',
      email: 'bem@kampus.ac.id',
      passwordHash: organizerPasswordHash,
      role: 'organizer',
      nim: '210411100001',
      prodi: 'Teknik Informatika',
      institution: 'Universitas Nusantara',
      isActive: true,
    },
  });

  const organization = await prisma.organization.upsert({
    where: { userId: organizerUser.id },
    update: {},
    create: {
      userId: organizerUser.id,
      name: 'BEM Fakultas Teknik',
      description: 'Badan Eksekutif Mahasiswa Fakultas Teknik — menyelenggarakan seminar teknologi, hackathon, dan pelatihan kepemimpinan.',
      status: 'approved',
      verifiedBy: admin.email,
      verifiedAt: new Date(),
    },
  });

  // 3. Kategori Event
  const categoriesData = [
    { name: 'Seminar & Webinar', slug: 'seminar-webinar' },
    { name: 'Workshop & Pelatihan', slug: 'workshop-pelatihan' },
    { name: 'Lomba & Kompetisi', slug: 'lomba-kompetisi' },
    { name: 'Seni & Budaya', slug: 'seni-budaya' },
    { name: 'Olahraga & UKM', slug: 'olahraga-ukm' },
  ];

  const categories = {};
  for (const cat of categoriesData) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    categories[cat.slug] = created;
  }

  // 4. Contoh Event
  const now = new Date();
  const nextWeekStart = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
  nextWeekStart.setHours(9, 0, 0, 0);
  const nextWeekEnd = new Date(nextWeekStart.getTime() + 4 * 60 * 60 * 1000);

  const twoWeeksStart = new Date(now.getTime() + 12 * 24 * 60 * 60 * 1000);
  twoWeeksStart.setHours(13, 0, 0, 0);
  const twoWeeksEnd = new Date(twoWeeksStart.getTime() + 3 * 60 * 60 * 1000);

  const existingEvents = await prisma.event.findMany({
    where: { organizationId: organization.id },
  });

  let event1;
  if (existingEvents.length === 0) {
    event1 = await prisma.event.create({
      data: {
        organizationId: organization.id,
        categoryId: categories['seminar-webinar'].id,
        title: 'Seminar Nasional AI & Masa Depan Software Engineering',
        description:
          'Membahas tren kecerdasan buatan generatif, arsitektur cloud-native, dan kesiapan karier mahasiswa di industri teknologi 2027. Tersedia e-sertifikat resmi bagi peserta yang hadir.',
        location: 'Auditorium Utama Gedung A Lt. 3',
        startAt: nextWeekStart,
        endAt: nextWeekEnd,
        quota: 200,
        requireApproval: false,
        status: 'published',
      },
    });

    await prisma.event.create({
      data: {
        organizationId: organization.id,
        categoryId: categories['workshop-pelatihan'].id,
        title: 'Workshop Full-Stack Web Development with React & Node.js',
        description:
          'Pelatihan hands-on membangun aplikasi web modern dari nol hingga deployment. Peserta diharapkan membawa laptop masing-masing.',
        location: 'Lab Komputer Terpadu 2',
        startAt: twoWeeksStart,
        endAt: twoWeeksEnd,
        quota: 50,
        requireApproval: true,
        status: 'published',
      },
    });

    // 5. Contoh Panitia Scanner untuk Event 1
    await prisma.eventScanner.create({
      data: {
        eventId: event1.id,
        nim: '220411100042',
        name: 'Budi Santoso',
        roleName: 'Koordinator Registrasi',
      },
    });

    // 6. Contoh Registrasi Peserta
    await prisma.registration.create({
      data: {
        eventId: event1.id,
        participantType: 'mahasiswa',
        name: 'Siti Aminah',
        email: 'siti.aminah@mhs.kampus.ac.id',
        nim: '230411100015',
        prodi: 'Sistem Informasi',
        institution: 'Universitas Nusantara',
        ticketCode: 'TKT-DEMO-001',
        status: 'confirmed',
      },
    });
  }

  console.log('Seed completed successfully!');
  console.log('Admin login: admin@kampus.ac.id / admin123');
  console.log('Organizer login: bem@kampus.ac.id / ukm123');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
