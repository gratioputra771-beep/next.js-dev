// routes/laporan.js
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { auth } = require('../middleware/auth');

// GET /api/laporan/kelas/:kelasId?bulan=&tahun=
router.get('/kelas/:kelasId', auth, async (req, res) => {
  try {
    const { bulan, tahun } = req.query;
    const bln = bulan || new Date().getMonth() + 1;
    const thn = tahun || new Date().getFullYear();

    const [kelas] = await db.query('SELECT * FROM kelas WHERE id = ?', [req.params.kelasId]);
    if (!kelas.length) return res.status(404).json({ success: false, message: 'Kelas tidak ditemukan' });

    const [siswaList] = await db.query(
      'SELECT id, nis, nama, jenis_kelamin FROM siswa WHERE kelas_id = ? AND status = "aktif" ORDER BY nama',
      [req.params.kelasId]
    );

    const result = [];
    for (const siswa of siswaList) {
      const [stats] = await db.query(
        `SELECT 
          SUM(status = 'hadir') AS hadir,
          SUM(status = 'alpa') AS alpa,
          SUM(status = 'sakit') AS sakit,
          SUM(status = 'izin') AS izin,
          COUNT(*) AS total_sesi,
          ROUND(SUM(status = 'hadir') / NULLIF(COUNT(*), 0) * 100, 1) AS persentase
         FROM absensi
         WHERE siswa_id = ? AND MONTH(tanggal) = ? AND YEAR(tanggal) = ?`,
        [siswa.id, bln, thn]
      );
      result.push({ ...siswa, ...stats[0] });
    }

    res.json({
      success: true,
      data: {
        kelas: kelas[0],
        bulan: parseInt(bln),
        tahun: parseInt(thn),
        siswa: result
      }
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/laporan/siswa/:siswaId?bulan=&tahun=
router.get('/siswa/:siswaId', auth, async (req, res) => {
  try {
    const { bulan, tahun } = req.query;
    const bln = bulan || new Date().getMonth() + 1;
    const thn = tahun || new Date().getFullYear();

    const [siswaRows] = await db.query(
      'SELECT s.*, k.nama AS nama_kelas FROM siswa s JOIN kelas k ON s.kelas_id = k.id WHERE s.id = ?',
      [req.params.siswaId]
    );
    if (!siswaRows.length) return res.status(404).json({ success: false, message: 'Siswa tidak ditemukan' });

    const [detail] = await db.query(
      `SELECT a.tanggal, a.sesi, a.status, a.jam_absen, a.keterangan, a.metode
       FROM absensi a
       WHERE a.siswa_id = ? AND MONTH(a.tanggal) = ? AND YEAR(a.tanggal) = ?
       ORDER BY a.tanggal ASC, a.sesi ASC`,
      [req.params.siswaId, bln, thn]
    );

    const [stats] = await db.query(
      `SELECT 
        SUM(status = 'hadir') AS hadir,
        SUM(status = 'alpa') AS alpa,
        SUM(status = 'sakit') AS sakit,
        SUM(status = 'izin') AS izin,
        COUNT(*) AS total,
        ROUND(SUM(status = 'hadir') / NULLIF(COUNT(*), 0) * 100, 1) AS persentase
       FROM absensi WHERE siswa_id = ? AND MONTH(tanggal) = ? AND YEAR(tanggal) = ?`,
      [req.params.siswaId, bln, thn]
    );

    res.json({
      success: true,
      data: {
        siswa: siswaRows[0],
        bulan: parseInt(bln),
        tahun: parseInt(thn),
        detail,
        stats: stats[0]
      }
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/laporan/rekapitulasi?bulan=&tahun=
router.get('/rekapitulasi', auth, async (req, res) => {
  try {
    const { bulan, tahun } = req.query;
    const bln = bulan || new Date().getMonth() + 1;
    const thn = tahun || new Date().getFullYear();

    const [rows] = await db.query(
      `SELECT k.nama AS kelas, k.tingkat,
        COUNT(DISTINCT s.id) AS total_siswa,
        SUM(a.status = 'hadir') AS hadir,
        SUM(a.status = 'alpa') AS alpa,
        SUM(a.status = 'sakit') AS sakit,
        SUM(a.status = 'izin') AS izin,
        ROUND(SUM(a.status = 'hadir') / NULLIF(COUNT(a.id), 0) * 100, 1) AS persen_hadir
       FROM kelas k
       LEFT JOIN siswa s ON s.kelas_id = k.id AND s.status = 'aktif'
       LEFT JOIN absensi a ON a.siswa_id = s.id AND MONTH(a.tanggal) = ? AND YEAR(a.tanggal) = ?
       WHERE k.status = 'aktif'
       GROUP BY k.id ORDER BY k.tingkat, k.nama`,
      [bln, thn]
    );

    res.json({ success: true, data: rows, bulan: parseInt(bln), tahun: parseInt(thn) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
