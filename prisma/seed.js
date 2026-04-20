const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Mulai seeding database...');

  // ============================================================
  // SEKOLAH
  // ============================================================
  await prisma.sekolah.upsert({
    where: { id: 1 },
    update: {},
    create: {
      nama: 'SMP Kristen Permata',
      alamat: 'Jl.STAKIN POLOMO. 1, Jayapura, Papua',
      kepala_sekolah: 'Frengki Salukh, S.sos',
      npsn: '60400001',
    },
  });
  console.log('✅ Sekolah selesai');

  // ============================================================
  // GURU
  // ============================================================
  const hash = await bcrypt.hash('admin123', 10);

  const guru1 = await prisma.guru.upsert({ where: { email: 'admin@sekolah.sch.id' },  update: {}, create: { nama: 'Frengki Salukh', nip: '000000001', email: 'admin@sekolah.sch.id',  password: hash, jabatan: 'admin',         no_hp: '081211110001' } });
  const guru2 = await prisma.guru.upsert({ where: { email: 'kris@sekolah.sch.id' },   update: {}, create: { nama: 'Kris',           nip: '000000002', email: 'kris@sekolah.sch.id',   password: hash, jabatan: 'wali_kelas',     no_hp: '081211110002' } });
  const guru3 = await prisma.guru.upsert({ where: { email: 'wiwik@sekolah.sch.id' },  update: {}, create: { nama: 'Wiwik',          nip: '000000003', email: 'wiwik@sekolah.sch.id',  password: hash, jabatan: 'wali_kelas',     no_hp: '081211110003' } });
  const guru4 = await prisma.guru.upsert({ where: { email: 'ruth@sekolah.sch.id' },   update: {}, create: { nama: 'Ruth',           nip: '000000004', email: 'ruth@sekolah.sch.id',   password: hash, jabatan: 'wali_kelas',     no_hp: '081211110004' } });
  const guru5 = await prisma.guru.upsert({ where: { email: 'lisa@sekolah.sch.id' },   update: {}, create: { nama: 'Lisa',           nip: '000000005', email: 'lisa@sekolah.sch.id',   password: hash, jabatan: 'guru',           no_hp: '081211110005' } });
  const guru6 = await prisma.guru.upsert({ where: { email: 'nathan@sekolah.sch.id' }, update: {}, create: { nama: 'Nathan',         nip: '000000006', email: 'nathan@sekolah.sch.id', password: hash, jabatan: 'kepala_sekolah', no_hp: '081211110006' } });
  const guru7 = await prisma.guru.upsert({ where: { email: 'beni@sekolah.sch.id' },   update: {}, create: { nama: 'Beni',           nip: '000000007', email: 'beni@sekolah.sch.id',   password: hash, jabatan: 'guru',           no_hp: '081211110007' } });
  console.log('✅ Guru selesai');

  // ============================================================
  // KELAS
  // ============================================================
  const kelas7 = await prisma.kelas.upsert({ where: { id: 1 }, update: {}, create: { nama: 'Kelas 7', tingkat: 'VII',  jurusan: null, wali_kelas_id: guru2.id, tahun_ajaran: '2024/2025' } });
  const kelas8 = await prisma.kelas.upsert({ where: { id: 2 }, update: {}, create: { nama: 'Kelas 8', tingkat: 'VIII', jurusan: null, wali_kelas_id: guru3.id, tahun_ajaran: '2024/2025' } });
  const kelas9 = await prisma.kelas.upsert({ where: { id: 3 }, update: {}, create: { nama: 'Kelas 9', tingkat: 'IX',   jurusan: null, wali_kelas_id: guru4.id, tahun_ajaran: '2024/2025' } });
  console.log('✅ Kelas selesai');

  // ============================================================
  // SISWA
  // ============================================================
  const dataSiswa = [
    // Kelas 7
    { nis: '2024001', nisn: '0091230001', nama: 'Salomo',       kelas_id: kelas7.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2011-03-10'), nama_orang_tua: 'Orang Tua Salomo',       no_hp_orang_tua: '081234560001' },
    { nis: '2024002', nisn: '0091230002', nama: 'Oswald',       kelas_id: kelas7.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2011-05-22'), nama_orang_tua: 'Orang Tua Oswald',       no_hp_orang_tua: '081234560002' },
    { nis: '2024003', nisn: '0091230003', nama: 'Febriano',     kelas_id: kelas7.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2011-02-14'), nama_orang_tua: 'Orang Tua Febriano',     no_hp_orang_tua: '081234560003' },
    { nis: '2024004', nisn: '0091230004', nama: 'Juang',        kelas_id: kelas7.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2011-07-08'), nama_orang_tua: 'Orang Tua Juang',        no_hp_orang_tua: '081234560004' },
    // Kelas 8
    { nis: '2023001', nisn: '0081230001', nama: 'Gratio',       kelas_id: kelas8.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2010-01-15'), nama_orang_tua: 'Orang Tua Gratio',       no_hp_orang_tua: '081234560005' },
    { nis: '2023002', nisn: '0081230002', nama: 'Anugrah Wea',  kelas_id: kelas8.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2010-04-20'), nama_orang_tua: 'Orang Tua Anugrah Wea',  no_hp_orang_tua: '081234560006' },
    { nis: '2023003', nisn: '0081230003', nama: 'Benaya',       kelas_id: kelas8.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2010-08-03'), nama_orang_tua: 'Orang Tua Benaya',       no_hp_orang_tua: '081234560007' },
    { nis: '2023004', nisn: '0081230004', nama: 'Samuel Monim', kelas_id: kelas8.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2010-11-17'), nama_orang_tua: 'Orang Tua Samuel Monim', no_hp_orang_tua: '081234560008' },
    { nis: '2023005', nisn: '0081230005', nama: 'Imannuel',     kelas_id: kelas8.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2010-06-25'), nama_orang_tua: 'Orang Tua Imannuel',     no_hp_orang_tua: '081234560009' },
    { nis: '2023006', nisn: '0081230006', nama: 'Maikel',       kelas_id: kelas8.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2010-09-12'), nama_orang_tua: 'Orang Tua Maikel',       no_hp_orang_tua: '081234560010' },
    // Kelas 9
    { nis: '2022001', nisn: '0071230001', nama: 'Bintang',      kelas_id: kelas9.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2009-02-11'), nama_orang_tua: 'Orang Tua Bintang',      no_hp_orang_tua: '081234560011' },
    { nis: '2022002', nisn: '0071230002', nama: 'Jekab',        kelas_id: kelas9.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2009-05-30'), nama_orang_tua: 'Orang Tua Jekab',        no_hp_orang_tua: '081234560012' },
    { nis: '2022003', nisn: '0071230003', nama: 'Roma',         kelas_id: kelas9.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2009-10-19'), nama_orang_tua: 'Orang Tua Roma',         no_hp_orang_tua: '081234560013' },
    { nis: '2022004', nisn: '0071230004', nama: 'Salmon',       kelas_id: kelas9.id, jenis_kelamin: 'L', tanggal_lahir: new Date('2009-12-05'), nama_orang_tua: 'Orang Tua Salmon',       no_hp_orang_tua: '081234560014' },
  ];

  for (const siswa of dataSiswa) {
    await prisma.siswa.upsert({ where: { nis: siswa.nis }, update: {}, create: siswa });
  }
  console.log('✅ Siswa selesai (14 siswa)');

  // ============================================================
  // SESI ABSENSI (7 hari terakhir, masuk & pulang)
  // ============================================================
  const allKelas = [kelas7, kelas8, kelas9];
  const today = new Date();
  const sesiList = [];

  for (let i = 6; i >= 0; i--) {
    const tgl = new Date(today);
    tgl.setDate(today.getDate() - i);
    const tanggal = new Date(tgl.toISOString().split('T')[0]);
    const dayOfWeek = tanggal.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) continue; // skip weekend

    for (const kelas of allKelas) {
      const sesiMasuk = await prisma.sesiAbsensi.upsert({
        where: { unique_sesi: { kelas_id: kelas.id, tanggal, sesi: 'masuk' } },
        update: {},
        create: {
          kelas_id: kelas.id,
          tanggal,
          sesi: 'masuk',
          jam_buka:   new Date(`1970-01-01T07:00:00`),
          jam_tutup:  new Date(`1970-01-01T08:00:00`),
          dibuat_oleh: guru2.id,
          status: 'selesai',
        },
      });

      const sesiPulang = await prisma.sesiAbsensi.upsert({
        where: { unique_sesi: { kelas_id: kelas.id, tanggal, sesi: 'pulang' } },
        update: {},
        create: {
          kelas_id: kelas.id,
          tanggal,
          sesi: 'pulang',
          jam_buka:   new Date(`1970-01-01T13:00:00`),
          jam_tutup:  new Date(`1970-01-01T14:00:00`),
          dibuat_oleh: guru2.id,
          status: 'selesai',
        },
      });

      sesiList.push({ tanggal, kelas_id: kelas.id, masuk: sesiMasuk, pulang: sesiPulang });
    }
  }
  console.log('✅ Sesi absensi selesai');

  // ============================================================
  // ABSENSI (isi otomatis per sesi)
  // ============================================================
  const allSiswa = await prisma.siswa.findMany();
  const statusPool = ['hadir', 'hadir', 'hadir', 'hadir', 'hadir', 'hadir', 'hadir', 'alpa', 'sakit', 'izin'];

  for (const sesi of sesiList) {
    const siswaKelas = allSiswa.filter(s => s.kelas_id === sesi.kelas_id);

    for (const siswa of siswaKelas) {
      const statusMasuk  = statusPool[Math.floor(Math.random() * statusPool.length)];
      const statusPulang = statusMasuk === 'hadir' ? 'hadir' : statusMasuk;

      await prisma.absensi.upsert({
        where: { unique_absensi: { siswa_id: siswa.id, sesi_absensi_id: sesi.masuk.id } },
        update: {},
        create: {
          siswa_id:        siswa.id,
          sesi_absensi_id: sesi.masuk.id,
          kelas_id:        sesi.kelas_id,
          tanggal:         sesi.tanggal,
          sesi:            'masuk',
          status:          statusMasuk,
          jam_absen:       statusMasuk === 'hadir' ? new Date(`${sesi.tanggal.toISOString().split('T')[0]}T07:15:00`) : null,
          metode:          'qr',
          dicatat_oleh:    guru2.id,
        },
      });

      await prisma.absensi.upsert({
        where: { unique_absensi: { siswa_id: siswa.id, sesi_absensi_id: sesi.pulang.id } },
        update: {},
        create: {
          siswa_id:        siswa.id,
          sesi_absensi_id: sesi.pulang.id,
          kelas_id:        sesi.kelas_id,
          tanggal:         sesi.tanggal,
          sesi:            'pulang',
          status:          statusPulang,
          jam_absen:       statusPulang === 'hadir' ? new Date(`${sesi.tanggal.toISOString().split('T')[0]}T13:10:00`) : null,
          metode:          'qr',
          dicatat_oleh:    guru2.id,
        },
      });
    }
  }
  console.log('✅ Absensi selesai');

  // ============================================================
  // REKAP BULANAN
  // ============================================================
  const bulanIni = today.getMonth() + 1;
  const tahunIni = today.getFullYear();

  for (const siswa of allSiswa) {
    const absensiSiswa = await prisma.absensi.findMany({
      where: { siswa_id: siswa.id, sesi: 'masuk' },
    });

    const totalHadir = absensiSiswa.filter(a => a.status === 'hadir').length;
    const totalAlpa  = absensiSiswa.filter(a => a.status === 'alpa').length;
    const totalSakit = absensiSiswa.filter(a => a.status === 'sakit').length;
    const totalIzin  = absensiSiswa.filter(a => a.status === 'izin').length;
    const total      = absensiSiswa.length || 1;
    const persentase = parseFloat(((totalHadir / total) * 100).toFixed(2));

    await prisma.rekapBulanan.upsert({
      where: { unique_rekap: { siswa_id: siswa.id, bulan: bulanIni, tahun: tahunIni } },
      update: { total_hadir: totalHadir, total_alpa: totalAlpa, total_sakit: totalSakit, total_izin: totalIzin, persentase_kehadiran: persentase },
      create: {
        siswa_id:             siswa.id,
        kelas_id:             siswa.kelas_id,
        bulan:                bulanIni,
        tahun:                tahunIni,
        total_hadir:          totalHadir,
        total_alpa:           totalAlpa,
        total_sakit:          totalSakit,
        total_izin:           totalIzin,
        persentase_kehadiran: persentase,
      },
    });
  }
  console.log('✅ Rekap bulanan selesai');

  console.log('\n🎉 Seeding selesai! Data siap untuk presentasi.');
  console.log('📊 Summary:');
  console.log('   - Sekolah  : SMP Kristen Permata');
  console.log('   - Guru     : Frengki Salukh, Kris, Wiwik, Ruth, Lisa, Nathan, Beni');
  console.log('   - Kelas    : Kelas 7, Kelas 8, Kelas 9');
  console.log('   - Siswa    : 14 siswa');
  console.log('   - Absensi  : 7 hari terakhir (Senin-Jumat)');
  console.log('   - Rekap bulanan otomatis');
  console.log('\n🔑 Login: admin@sekolah.sch.id / admin123');
}

main()
  .catch((e) => {
    console.error('❌ Seeding gagal:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
