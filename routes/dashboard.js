// routes/dashboard.js
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { auth } = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const [totalSiswa] = await db.query('SELECT COUNT(*) AS total FROM siswa WHERE status = "aktif"');
    const [totalKelas] = await db.query('SELECT COUNT(*) AS total FROM kelas WHERE status = "aktif"');
    const [totalGuru] = await db.query('SELECT COUNT(*) AS total FROM guru WHERE status = "aktif"');

    const [hariIni] = await db.query(
      `SELECT 
        SUM(status = 'hadir') AS hadir,
        SUM(status = 'alpa') AS alpa,
        SUM(status = 'sakit') AS sakit,
        SUM(status = 'izin') AS izin,
        COUNT(*) AS total
       FROM absensi WHERE tanggal = CURDATE()`
    );

    const [sesiAktif] = await db.query(
      `SELECT sa.*, k.nama AS nama_kelas
       FROM sesi_absensi sa JOIN kelas k ON sa.kelas_id = k.id
       WHERE sa.status = 'aktif' AND sa.tanggal = CURDATE()`
    );

    const [trenMingguan] = await db.query(
      `SELECT DATE(tanggal) AS tgl,
        SUM(status = 'hadir') AS hadir,
        SUM(status = 'alpa') AS alpa,
        SUM(status = 'sakit') AS sakit,
        SUM(status = 'izin') AS izin
       FROM absensi
       WHERE tanggal >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
       GROUP BY DATE(tanggal) ORDER BY tgl`
    );

    const [siswaAlpaTerbanyak] = await db.query(
      `SELECT s.nama, s.nis, k.nama AS kelas, COUNT(*) AS jumlah_alpa
       FROM absensi a JOIN siswa s ON a.siswa_id = s.id JOIN kelas k ON s.kelas_id = k.id
       WHERE a.status = 'alpa' AND MONTH(a.tanggal) = MONTH(CURDATE())
       GROUP BY s.id ORDER BY jumlah_alpa DESC LIMIT 5`
    );

    const [rekapKelas] = await db.query(
      `SELECT k.nama AS kelas,
        SUM(a.status = 'hadir') AS hadir,
        SUM(a.status = 'alpa') AS alpa,
        COUNT(a.id) AS total,
        ROUND(SUM(a.status = 'hadir') / NULLIF(COUNT(a.id), 0) * 100, 1) AS persen_hadir
       FROM kelas k
       LEFT JOIN absensi a ON a.kelas_id = k.id AND a.tanggal = CURDATE()
       WHERE k.status = 'aktif'
       GROUP BY k.id ORDER BY k.tingkat, k.nama`
    );

    res.json({
      success: true,
      data: {
        stats: {
          total_siswa: totalSiswa[0].total,
          total_kelas: totalKelas[0].total,
          total_guru: totalGuru[0].total,
          hari_ini: hariIni[0]
        },
        sesi_aktif: sesiAktif,
        tren_mingguan: trenMingguan,
        siswa_alpa_terbanyak: siswaAlpaTerbanyak,
        rekap_kelas: rekapKelas
      }
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
