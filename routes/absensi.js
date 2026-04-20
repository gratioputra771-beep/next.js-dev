const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { auth } = require('../middleware/auth');

// GET /api/absensi - List absensi dengan filter
router.get('/', auth, async (req, res) => {
  try {
    const { kelas_id, tanggal, sesi, status, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;
    
    let where = ['1=1'];
    let params = [];

    if (kelas_id) { where.push('a.kelas_id = ?'); params.push(kelas_id); }
    if (tanggal) { where.push('a.tanggal = ?'); params.push(tanggal); }
    if (sesi) { where.push('a.sesi = ?'); params.push(sesi); }
    if (status) { where.push('a.status = ?'); params.push(status); }

    const [rows] = await db.query(
      `SELECT a.*, s.nis, s.nama AS nama_siswa, s.foto, s.jenis_kelamin,
              k.nama AS nama_kelas, g.nama AS dicatat_oleh_nama
       FROM absensi a
       JOIN siswa s ON a.siswa_id = s.id
       JOIN kelas k ON a.kelas_id = k.id
       LEFT JOIN guru g ON a.dicatat_oleh = g.id
       WHERE ${where.join(' AND ')}
       ORDER BY a.jam_absen DESC, s.nama ASC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) AS total FROM absensi a WHERE ${where.join(' AND ')}`,
      params
    );

    res.json({
      success: true,
      data: rows,
      pagination: {
        total: countRows[0].total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(countRows[0].total / limit)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/absensi/sesi/:sesiId - Absensi per sesi lengkap
router.get('/sesi/:sesiId', auth, async (req, res) => {
  try {
    const [sesiRows] = await db.query(
      `SELECT sa.*, k.nama AS nama_kelas, g.nama AS guru_nama
       FROM sesi_absensi sa
       JOIN kelas k ON sa.kelas_id = k.id
       JOIN guru g ON sa.dibuat_oleh = g.id
       WHERE sa.id = ?`,
      [req.params.sesiId]
    );

    if (!sesiRows.length) return res.status(404).json({ success: false, message: 'Sesi tidak ditemukan' });
    const sesi = sesiRows[0];

    // Ambil semua siswa aktif di kelas + data absensi mereka
    const [siswaList] = await db.query(
      `SELECT s.id, s.nis, s.nama, s.foto, s.jenis_kelamin,
              a.id AS absensi_id, a.status, a.jam_absen, a.keterangan, a.metode
       FROM siswa s
       LEFT JOIN absensi a ON a.siswa_id = s.id AND a.sesi_absensi_id = ?
       WHERE s.kelas_id = ? AND s.status = 'aktif'
       ORDER BY s.nama ASC`,
      [req.params.sesiId, sesi.kelas_id]
    );

    const summary = {
      total: siswaList.length,
      hadir: siswaList.filter(s => s.status === 'hadir').length,
      alpa: siswaList.filter(s => s.status === 'alpa').length,
      sakit: siswaList.filter(s => s.status === 'sakit').length,
      izin: siswaList.filter(s => s.status === 'izin').length,
      belum: siswaList.filter(s => !s.status).length
    };

    res.json({ success: true, data: { sesi, siswa: siswaList, summary } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/absensi/manual - Input absensi manual oleh guru
router.post('/manual', auth, async (req, res) => {
  try {
    const { siswa_id, sesi_absensi_id, status, keterangan } = req.body;

    if (!siswa_id || !sesi_absensi_id || !status) {
      return res.status(400).json({ success: false, message: 'siswa_id, sesi_absensi_id, dan status wajib diisi' });
    }

    if (!['hadir', 'alpa', 'sakit', 'izin'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status tidak valid' });
    }

    // Validasi keterangan wajib untuk sakit dan izin
    if (['sakit', 'izin'].includes(status) && !keterangan) {
      return res.status(400).json({
        success: false,
        message: `Keterangan wajib diisi untuk status "${status}". ${status === 'sakit' ? 'Contoh: Sakit demam tinggi' : 'Contoh: Izin acara keluarga'}`
      });
    }

    // Cek sesi
    const [sesiRows] = await db.query(
      'SELECT * FROM sesi_absensi WHERE id = ? AND status != "dibatalkan"',
      [sesi_absensi_id]
    );
    if (!sesiRows.length) return res.status(404).json({ success: false, message: 'Sesi tidak ditemukan' });
    const sesi = sesiRows[0];

    // Cek siswa
    const [siswaRows] = await db.query(
      'SELECT id, nama, kelas_id FROM siswa WHERE id = ? AND kelas_id = ? AND status = "aktif"',
      [siswa_id, sesi.kelas_id]
    );
    if (!siswaRows.length) return res.status(404).json({ success: false, message: 'Siswa tidak ditemukan di kelas ini' });

    // Upsert absensi
    const [existing] = await db.query(
      'SELECT id FROM absensi WHERE siswa_id = ? AND sesi_absensi_id = ?',
      [siswa_id, sesi_absensi_id]
    );

    if (existing.length) {
      await db.query(
        `UPDATE absensi SET status = ?, keterangan = ?, metode = 'manual', dicatat_oleh = ?, updated_at = NOW()
         WHERE siswa_id = ? AND sesi_absensi_id = ?`,
        [status, keterangan || null, req.user.id, siswa_id, sesi_absensi_id]
      );
    } else {
      await db.query(
        `INSERT INTO absensi (siswa_id, sesi_absensi_id, kelas_id, tanggal, sesi, status, jam_absen, keterangan, metode, dicatat_oleh)
         VALUES (?, ?, ?, ?, ?, ?, NOW(), ?, 'manual', ?)`,
        [siswa_id, sesi_absensi_id, sesi.kelas_id, sesi.tanggal, sesi.sesi, status, keterangan || null, req.user.id]
      );
    }

    res.json({
      success: true,
      message: `Absensi ${siswaRows[0].nama} berhasil dicatat sebagai ${status.toUpperCase()}`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/absensi/bulk-manual - Input massal untuk siswa yang belum absen
router.post('/bulk-alpa', auth, async (req, res) => {
  try {
    const { sesi_absensi_id } = req.body;
    
    // Ambil siswa yang belum absen, tandai alpa
    const [siswaRows] = await db.query(
      `SELECT s.id, s.kelas_id FROM siswa s
       JOIN sesi_absensi sa ON sa.kelas_id = s.kelas_id
       LEFT JOIN absensi a ON a.siswa_id = s.id AND a.sesi_absensi_id = ?
       WHERE sa.id = ? AND s.status = 'aktif' AND a.id IS NULL`,
      [sesi_absensi_id, sesi_absensi_id]
    );

    const [sesiRows] = await db.query('SELECT * FROM sesi_absensi WHERE id = ?', [sesi_absensi_id]);
    if (!sesiRows.length) return res.status(404).json({ success: false, message: 'Sesi tidak ditemukan' });
    const sesi = sesiRows[0];

    for (const siswa of siswaRows) {
      await db.query(
        `INSERT INTO absensi (siswa_id, sesi_absensi_id, kelas_id, tanggal, sesi, status, keterangan, metode, dicatat_oleh)
         VALUES (?, ?, ?, ?, ?, 'alpa', 'Tidak hadir (otomatis)', 'manual', ?)`,
        [siswa.id, sesi_absensi_id, siswa.kelas_id, sesi.tanggal, sesi.sesi, req.user.id]
      );
    }

    res.json({
      success: true,
      message: `${siswaRows.length} siswa ditandai ALPA`,
      data: { count: siswaRows.length }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/absensi/siswa/:siswaId - Riwayat absensi siswa
router.get('/siswa/:siswaId', auth, async (req, res) => {
  try {
    const { bulan, tahun, limit = 30 } = req.query;
    let where = ['a.siswa_id = ?'];
    let params = [req.params.siswaId];

    if (bulan) { where.push('MONTH(a.tanggal) = ?'); params.push(bulan); }
    if (tahun) { where.push('YEAR(a.tanggal) = ?'); params.push(tahun); }

    const [rows] = await db.query(
      `SELECT a.*, k.nama AS nama_kelas, g.nama AS dicatat_oleh_nama
       FROM absensi a
       JOIN kelas k ON a.kelas_id = k.id
       LEFT JOIN guru g ON a.dicatat_oleh = g.id
       WHERE ${where.join(' AND ')}
       ORDER BY a.tanggal DESC, a.sesi ASC
       LIMIT ?`,
      [...params, parseInt(limit)]
    );

    // Summary
    const [summary] = await db.query(
      `SELECT 
        SUM(status = 'hadir') AS hadir,
        SUM(status = 'alpa') AS alpa,
        SUM(status = 'sakit') AS sakit,
        SUM(status = 'izin') AS izin,
        COUNT(*) AS total,
        ROUND(SUM(status = 'hadir') / COUNT(*) * 100, 1) AS persentase
       FROM absensi WHERE siswa_id = ?`,
      [req.params.siswaId]
    );

    res.json({ success: true, data: rows, summary: summary[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
