const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { auth } = require('../middleware/auth');

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email dan password wajib diisi' });
    }

    const [rows] = await db.query(
      'SELECT * FROM guru WHERE email = ? AND status = "aktif"', [email]
    );

    if (!rows.length) {
      return res.status(401).json({ success: false, message: 'Email atau password salah' });
    }

    const guru = rows[0];
    const isMatch = await bcrypt.compare(password, guru.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Email atau password salah' });
    }

    const token = jwt.sign(
      { id: guru.id, email: guru.email, jabatan: guru.jabatan },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    const { password: _, ...guruData } = guru;
    res.json({
      success: true,
      message: 'Login berhasil',
      token,
      user: guruData
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, nama, nip, email, no_hp, foto, jabatan, status, created_at FROM guru WHERE id = ?',
      [req.user.id]
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', auth, async (req, res) => {
  try {
    const { password_lama, password_baru } = req.body;
    if (!password_lama || !password_baru) {
      return res.status(400).json({ success: false, message: 'Semua field wajib diisi' });
    }
    if (password_baru.length < 6) {
      return res.status(400).json({ success: false, message: 'Password minimal 6 karakter' });
    }

    const [rows] = await db.query('SELECT password FROM guru WHERE id = ?', [req.user.id]);
    const isMatch = await bcrypt.compare(password_lama, rows[0].password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Password lama tidak sesuai' });
    }

    const hashed = await bcrypt.hash(password_baru, 10);
    await db.query('UPDATE guru SET password = ? WHERE id = ?', [hashed, req.user.id]);

    res.json({ success: true, message: 'Password berhasil diubah' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
