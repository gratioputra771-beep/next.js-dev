// routes/siswa.js
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { auth, adminOnly } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

const generateToken = (id) => {
  const ts = Date.now();
  const rand = crypto.randomBytes(16).toString('hex');
  return `${id}-${ts}-${crypto.createHmac('sha256', process.env.QR_SECRET || 'secret').update(`${id}-${ts}-${rand}`).digest('hex').substring(0, 16)}-${rand.substring(0, 8)}`;
};

router.get('/', auth, async (req, res) => {
  try {
    const { kelas_id, search, status = 'aktif' } = req.query;
    let where = ['s.status = ?'];
    let params = [status];
    if (kelas_id) { where.push('s.kelas_id = ?'); params.push(kelas_id); }
    if (search) { where.push('(s.nama LIKE ? OR s.nis LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
    const [rows] = await db.query(
      `SELECT s.*, k.nama AS nama_kelas, k.tingkat
       FROM siswa s JOIN kelas k ON s.kelas_id = k.id
       WHERE ${where.join(' AND ')} ORDER BY k.nama, s.nama`,
      params
    );
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.*, k.nama AS nama_kelas, k.tingkat, k.jurusan
       FROM siswa s JOIN kelas k ON s.kelas_id = k.id WHERE s.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Siswa tidak ditemukan' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/', auth, async (req, res) => {
  try {
    const { nis, nisn, nama, kelas_id, jenis_kelamin, tanggal_lahir, alamat, no_hp, email, nama_orang_tua, no_hp_orang_tua } = req.body;
    if (!nis || !nama || !kelas_id || !jenis_kelamin) {
      return res.status(400).json({ success: false, message: 'NIS, nama, kelas, dan jenis kelamin wajib diisi' });
    }
    const [result] = await db.query(
      `INSERT INTO siswa (nis, nisn, nama, kelas_id, jenis_kelamin, tanggal_lahir, alamat, no_hp, email, nama_orang_tua, no_hp_orang_tua, qr_token, qr_generated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [nis, nisn||null, nama, kelas_id, jenis_kelamin, tanggal_lahir||null, alamat||null, no_hp||null, email||null, nama_orang_tua||null, no_hp_orang_tua||null, generateToken(Date.now())]
    );
    res.status(201).json({ success: true, message: 'Siswa berhasil ditambahkan', data: { id: result.insertId } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ success: false, message: 'NIS atau NISN sudah terdaftar' });
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const { nama, kelas_id, jenis_kelamin, tanggal_lahir, alamat, no_hp, email, nama_orang_tua, no_hp_orang_tua, status } = req.body;
    await db.query(
      `UPDATE siswa SET nama=?, kelas_id=?, jenis_kelamin=?, tanggal_lahir=?, alamat=?, no_hp=?, email=?, nama_orang_tua=?, no_hp_orang_tua=?, status=? WHERE id=?`,
      [nama, kelas_id, jenis_kelamin, tanggal_lahir||null, alamat||null, no_hp||null, email||null, nama_orang_tua||null, no_hp_orang_tua||null, status||'aktif', req.params.id]
    );
    res.json({ success: true, message: 'Data siswa berhasil diperbarui' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    await db.query('UPDATE siswa SET status = "nonaktif" WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Siswa dinonaktifkan' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
