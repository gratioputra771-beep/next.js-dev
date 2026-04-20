const jwt = require('jsonwebtoken');
const db = require('../config/database');

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Token tidak ditemukan' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [rows] = await db.query(
      'SELECT id, nama, email, jabatan, status FROM guru WHERE id = ? AND status = "aktif"',
      [decoded.id]
    );

    if (!rows.length) {
      return res.status(401).json({ success: false, message: 'Akun tidak ditemukan atau nonaktif' });
    }

    req.user = rows[0];
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token sudah kadaluarsa, silakan login ulang' });
    }
    return res.status(401).json({ success: false, message: 'Token tidak valid' });
  }
};

const adminOnly = (req, res, next) => {
  if (!['admin', 'kepala_sekolah'].includes(req.user.jabatan)) {
    return res.status(403).json({ success: false, message: 'Akses ditolak: Hanya admin yang diizinkan' });
  }
  next();
};

const guruOrAdmin = (req, res, next) => {
  if (!['admin', 'kepala_sekolah', 'wali_kelas', 'guru'].includes(req.user.jabatan)) {
    return res.status(403).json({ success: false, message: 'Akses ditolak' });
  }
  next();
};

module.exports = { auth, adminOnly, guruOrAdmin };
