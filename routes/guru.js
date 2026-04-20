// routes/guru.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const { auth, adminOnly } = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, nama, nip, email, no_hp, foto, jabatan, status, created_at FROM guru ORDER BY nama'
    );
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const { nama, nip, email, password, no_hp, jabatan } = req.body;
    if (!nama || !email || !password) {
      return res.status(400).json({ success: false, message: 'Nama, email, dan password wajib diisi' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      'INSERT INTO guru (nama, nip, email, password, no_hp, jabatan) VALUES (?, ?, ?, ?, ?, ?)',
      [nama, nip||null, email, hashed, no_hp||null, jabatan||'guru']
    );
    res.status(201).json({ success: true, data: { id: result.insertId } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ success: false, message: 'Email atau NIP sudah terdaftar' });
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const { nama, nip, no_hp, jabatan, status } = req.body;
    await db.query(
      'UPDATE guru SET nama=?, nip=?, no_hp=?, jabatan=?, status=? WHERE id=?',
      [nama, nip||null, no_hp||null, jabatan||'guru', status||'aktif', req.params.id]
    );
    res.json({ success: true, message: 'Data guru diperbarui' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
