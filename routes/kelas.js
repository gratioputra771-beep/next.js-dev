// routes/kelas.js
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { auth } = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT k.*, g.nama AS wali_kelas_nama,
              (SELECT COUNT(*) FROM siswa WHERE kelas_id = k.id AND status = 'aktif') AS jumlah_siswa
       FROM kelas k LEFT JOIN guru g ON k.wali_kelas_id = g.id
       WHERE k.status = 'aktif' ORDER BY k.tingkat, k.nama`
    );
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/', auth, async (req, res) => {
  try {
    const { nama, tingkat, jurusan, wali_kelas_id, tahun_ajaran } = req.body;
    const [result] = await db.query(
      'INSERT INTO kelas (nama, tingkat, jurusan, wali_kelas_id, tahun_ajaran) VALUES (?, ?, ?, ?, ?)',
      [nama, tingkat, jurusan||null, wali_kelas_id||null, tahun_ajaran]
    );
    res.status(201).json({ success: true, data: { id: result.insertId } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const { nama, tingkat, jurusan, wali_kelas_id, tahun_ajaran } = req.body;
    await db.query(
      'UPDATE kelas SET nama=?, tingkat=?, jurusan=?, wali_kelas_id=?, tahun_ajaran=? WHERE id=?',
      [nama, tingkat, jurusan||null, wali_kelas_id||null, tahun_ajaran, req.params.id]
    );
    res.json({ success: true, message: 'Kelas berhasil diperbarui' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
