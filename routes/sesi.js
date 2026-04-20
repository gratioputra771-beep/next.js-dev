const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { auth } = require('../middleware/auth');

// GET /api/sesi - List sesi
router.get('/', auth, async (req, res) => {
  try {
    const { kelas_id, tanggal, status } = req.query;
    let where = ['1=1'];
    let params = [];

    if (kelas_id) { where.push('sa.kelas_id = ?'); params.push(kelas_id); }
    if (tanggal) { where.push('sa.tanggal = ?'); params.push(tanggal); }
    if (status) { where.push('sa.status = ?'); params.push(status); }

    const [rows] = await db.query(
      `SELECT sa.*, k.nama AS nama_kelas, k.tingkat, g.nama AS guru_nama,
              (SELECT COUNT(*) FROM siswa WHERE kelas_id = sa.kelas_id AND status = 'aktif') AS total_siswa,
              (SELECT COUNT(*) FROM absensi WHERE sesi_absensi_id = sa.id AND status = 'hadir') AS hadir,
              (SELECT COUNT(*) FROM absensi WHERE sesi_absensi_id = sa.id AND status = 'alpa') AS alpa,
              (SELECT COUNT(*) FROM absensi WHERE sesi_absensi_id = sa.id AND status = 'sakit') AS sakit,
              (SELECT COUNT(*) FROM absensi WHERE sesi_absensi_id = sa.id AND status = 'izin') AS izin
       FROM sesi_absensi sa
       JOIN kelas k ON sa.kelas_id = k.id
       JOIN guru g ON sa.dibuat_oleh = g.id
       WHERE ${where.join(' AND ')}
       ORDER BY sa.tanggal DESC, sa.sesi ASC`,
      params
    );

    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/sesi/aktif - Sesi yang sedang aktif hari ini
router.get('/aktif', async (req, res) => {
  try {
    const { kelas_id } = req.query;
    let where = [`sa.status = 'aktif' AND sa.tanggal = CURDATE() AND sa.jam_buka <= CURTIME() AND sa.jam_tutup >= CURTIME()`];
    let params = [];

    if (kelas_id) { where.push('sa.kelas_id = ?'); params.push(kelas_id); }

    const [rows] = await db.query(
      `SELECT sa.*, k.nama AS nama_kelas, k.tingkat
       FROM sesi_absensi sa
       JOIN kelas k ON sa.kelas_id = k.id
       WHERE ${where.join(' AND ')}`,
      params
    );

    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/sesi - Buat sesi baru
router.post('/', auth, async (req, res) => {
  try {
    const { kelas_id, tanggal, sesi, jam_buka, jam_tutup, catatan } = req.body;

    if (!kelas_id || !tanggal || !sesi || !jam_buka || !jam_tutup) {
      return res.status(400).json({ success: false, message: 'Semua field wajib diisi' });
    }

    if (!['masuk', 'pulang'].includes(sesi)) {
      return res.status(400).json({ success: false, message: 'Sesi harus "masuk" atau "pulang"' });
    }

    // Cek duplikat
    const [existing] = await db.query(
      'SELECT id FROM sesi_absensi WHERE kelas_id = ? AND tanggal = ? AND sesi = ?',
      [kelas_id, tanggal, sesi]
    );
    if (existing.length) {
      return res.status(400).json({ success: false, message: `Sesi ${sesi} untuk tanggal ini sudah ada` });
    }

    const [result] = await db.query(
      `INSERT INTO sesi_absensi (kelas_id, tanggal, sesi, jam_buka, jam_tutup, dibuat_oleh, catatan)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [kelas_id, tanggal, sesi, jam_buka, jam_tutup, req.user.id, catatan || null]
    );

    res.status(201).json({
      success: true,
      message: `Sesi absensi ${sesi} berhasil dibuat`,
      data: { id: result.insertId }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/sesi/:id/tutup - Tutup sesi + alpa otomatis
router.patch('/:id/tutup', auth, async (req, res) => {
  try {
    const [sesiRows] = await db.query('SELECT * FROM sesi_absensi WHERE id = ?', [req.params.id]);
    if (!sesiRows.length) return res.status(404).json({ success: false, message: 'Sesi tidak ditemukan' });
    
    const sesi = sesiRows[0];
    if (sesi.status !== 'aktif') {
      return res.status(400).json({ success: false, message: 'Sesi sudah ditutup' });
    }

    // Auto alpa siswa yang belum absen
    const [belumAbsen] = await db.query(
      `SELECT s.id, s.kelas_id FROM siswa s
       LEFT JOIN absensi a ON a.siswa_id = s.id AND a.sesi_absensi_id = ?
       WHERE s.kelas_id = ? AND s.status = 'aktif' AND a.id IS NULL`,
      [req.params.id, sesi.kelas_id]
    );

    let alpaCount = 0;
    for (const siswa of belumAbsen) {
      await db.query(
        `INSERT INTO absensi (siswa_id, sesi_absensi_id, kelas_id, tanggal, sesi, status, keterangan, metode, dicatat_oleh)
         VALUES (?, ?, ?, ?, ?, 'alpa', 'Tidak hadir saat sesi ditutup', 'manual', ?)`,
        [siswa.id, req.params.id, siswa.kelas_id, sesi.tanggal, sesi.sesi, req.user.id]
      );
      alpaCount++;
    }

    await db.query('UPDATE sesi_absensi SET status = "selesai" WHERE id = ?', [req.params.id]);

    res.json({
      success: true,
      message: `Sesi ditutup. ${alpaCount} siswa otomatis ditandai ALPA`,
      data: { alpa_count: alpaCount }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/sesi/:id - Batalkan sesi
router.delete('/:id', auth, async (req, res) => {
  try {
    await db.query('UPDATE sesi_absensi SET status = "dibatalkan" WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Sesi dibatalkan' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
