const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const { auth } = require('../middleware/auth');
const crypto = require('crypto');

// Generate QR token unik per siswa
const generateQRToken = (siswaId) => {
  const timestamp = Date.now();
  const random = crypto.randomBytes(16).toString('hex');
  const hash = crypto
    .createHmac('sha256', process.env.QR_SECRET || 'qr-secret-key')
    .update(`${siswaId}-${timestamp}-${random}`)
    .digest('hex');
  return `${siswaId}-${timestamp}-${hash.substring(0, 16)}-${random.substring(0, 8)}`;
};

// GET /api/qr/siswa/:siswaId - Ambil QR siswa
router.get('/siswa/:siswaId', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.id, s.nis, s.nama, s.kelas_id, s.qr_token, s.qr_generated_at,
              k.nama AS kelas
       FROM siswa s JOIN kelas k ON s.kelas_id = k.id
       WHERE s.id = ? AND s.status = 'aktif'`,
      [req.params.siswaId]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Siswa tidak ditemukan' });

    const siswa = rows[0];
    
    // Cek apakah QR perlu di-refresh (setiap 30 menit)
    const qrAge = siswa.qr_generated_at
      ? (Date.now() - new Date(siswa.qr_generated_at).getTime()) / 1000 / 60
      : 999;

    let token = siswa.qr_token;
    if (!token || qrAge >= 30) {
      token = generateQRToken(siswa.id);
      await db.query(
        'UPDATE siswa SET qr_token = ?, qr_generated_at = NOW() WHERE id = ?',
        [token, siswa.id]
      );
    }

    const qrPayload = JSON.stringify({ token, siswa_id: siswa.id });
    const qrImage = await QRCode.toDataURL(qrPayload, {
      width: 300,
      margin: 2,
      color: { dark: '#1e293b', light: '#ffffff' },
      errorCorrectionLevel: 'H'
    });

    res.json({
      success: true,
      data: {
        siswa_id: siswa.id,
        nis: siswa.nis,
        nama: siswa.nama,
        kelas: siswa.kelas,
        qr_image: qrImage,
        token_expires_at: new Date(new Date(siswa.qr_generated_at || Date.now()).getTime() + 30 * 60 * 1000)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/qr/kelas/:kelasId - QR semua siswa di kelas
router.get('/kelas/:kelasId', auth, async (req, res) => {
  try {
    const [siswaList] = await db.query(
      `SELECT s.id, s.nis, s.nama, s.jenis_kelamin, s.qr_token, s.qr_generated_at
       FROM siswa s WHERE s.kelas_id = ? AND s.status = 'aktif'
       ORDER BY s.nama`,
      [req.params.kelasId]
    );

    const result = [];
    for (const siswa of siswaList) {
      const qrAge = siswa.qr_generated_at
        ? (Date.now() - new Date(siswa.qr_generated_at).getTime()) / 1000 / 60
        : 999;

      let token = siswa.qr_token;
      if (!token || qrAge >= 30) {
        token = generateQRToken(siswa.id);
        await db.query(
          'UPDATE siswa SET qr_token = ?, qr_generated_at = NOW() WHERE id = ?',
          [token, siswa.id]
        );
      }

      const qrPayload = JSON.stringify({ token, siswa_id: siswa.id });
      const qrImage = await QRCode.toDataURL(qrPayload, {
        width: 200, margin: 1,
        color: { dark: '#1e293b', light: '#ffffff' }
      });

      result.push({
        siswa_id: siswa.id,
        nis: siswa.nis,
        nama: siswa.nama,
        jenis_kelamin: siswa.jenis_kelamin,
        qr_image: qrImage
      });
    }

    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/qr/scan - Scan QR absensi
router.post('/scan', async (req, res) => {
  try {
    const { token, sesi_absensi_id } = req.body;
    if (!token || !sesi_absensi_id) {
      return res.status(400).json({ success: false, message: 'Token dan sesi_absensi_id wajib diisi' });
    }

    // Parse token
    let payload;
    try {
      payload = JSON.parse(token);
    } catch {
      payload = { token, siswa_id: null };
    }

    const qrToken = payload.token || token;
    const siswaId = payload.siswa_id;

    // Cek sesi absensi
    const [sesiRows] = await db.query(
      `SELECT * FROM sesi_absensi WHERE id = ? AND status = 'aktif' AND tanggal = CURDATE()
       AND jam_buka <= CURTIME() AND jam_tutup >= CURTIME()`,
      [sesi_absensi_id]
    );

    if (!sesiRows.length) {
      await logScan(siswaId, qrToken, sesi_absensi_id, req.ip, req.get('user-agent'), 'session_closed');
      return res.status(400).json({ success: false, message: 'Sesi absensi tidak aktif atau sudah ditutup' });
    }

    const sesi = sesiRows[0];

    // Cek token valid
    const [siswaRows] = await db.query(
      `SELECT s.id, s.nis, s.nama, s.foto, s.kelas_id, s.qr_token, s.qr_generated_at,
              k.nama AS kelas
       FROM siswa s JOIN kelas k ON s.kelas_id = k.id
       WHERE s.qr_token = ? AND s.status = 'aktif'`,
      [qrToken]
    );

    if (!siswaRows.length) {
      await logScan(siswaId || 0, qrToken, sesi_absensi_id, req.ip, req.get('user-agent'), 'invalid_token');
      return res.status(400).json({ success: false, message: 'QR Code tidak valid atau sudah kadaluarsa' });
    }

    const siswa = siswaRows[0];

    // Cek expired (30 menit)
    const tokenAge = (Date.now() - new Date(siswa.qr_generated_at).getTime()) / 1000 / 60;
    if (tokenAge > 30) {
      await logScan(siswa.id, qrToken, sesi_absensi_id, req.ip, req.get('user-agent'), 'expired');
      return res.status(400).json({ success: false, message: 'QR Code sudah kadaluarsa, minta QR baru' });
    }

    // Cek apakah sudah absen di sesi ini
    const [existingRows] = await db.query(
      'SELECT id FROM absensi WHERE siswa_id = ? AND sesi_absensi_id = ?',
      [siswa.id, sesi_absensi_id]
    );

    if (existingRows.length) {
      await logScan(siswa.id, qrToken, sesi_absensi_id, req.ip, req.get('user-agent'), 'duplicate');
      return res.status(400).json({ success: false, message: 'Siswa sudah melakukan absensi di sesi ini', data: { nama: siswa.nama } });
    }

    // Simpan absensi
    await db.query(
      `INSERT INTO absensi (siswa_id, sesi_absensi_id, kelas_id, tanggal, sesi, status, jam_absen, qr_token_used, metode)
       VALUES (?, ?, ?, CURDATE(), ?, 'hadir', NOW(), ?, 'qr')`,
      [siswa.id, sesi_absensi_id, siswa.kelas_id, sesi.sesi, qrToken]
    );

    // Rotate QR token setelah berhasil scan
    const newToken = generateQRToken(siswa.id);
    await db.query(
      'UPDATE siswa SET qr_token = ?, qr_generated_at = NOW() WHERE id = ?',
      [newToken, siswa.id]
    );

    await logScan(siswa.id, qrToken, sesi_absensi_id, req.ip, req.get('user-agent'), 'success');

    res.json({
      success: true,
      message: `✅ Absensi ${sesi.sesi} berhasil dicatat!`,
      data: {
        siswa_id: siswa.id,
        nis: siswa.nis,
        nama: siswa.nama,
        kelas: siswa.kelas,
        foto: siswa.foto,
        sesi: sesi.sesi,
        jam_absen: new Date().toISOString(),
        status: 'hadir'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/qr/refresh/:siswaId - Force refresh QR
router.post('/refresh/:siswaId', auth, async (req, res) => {
  try {
    const newToken = generateQRToken(req.params.siswaId);
    await db.query(
      'UPDATE siswa SET qr_token = ?, qr_generated_at = NOW() WHERE id = ? AND status = "aktif"',
      [newToken, req.params.siswaId]
    );

    const qrPayload = JSON.stringify({ token: newToken, siswa_id: parseInt(req.params.siswaId) });
    const qrImage = await QRCode.toDataURL(qrPayload, {
      width: 300, margin: 2,
      color: { dark: '#1e293b', light: '#ffffff' },
      errorCorrectionLevel: 'H'
    });

    res.json({ success: true, message: 'QR berhasil diperbarui', data: { qr_image: qrImage } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

async function logScan(siswaId, token, sesiId, ip, userAgent, status) {
  try {
    await db.query(
      'INSERT INTO qr_scan_log (siswa_id, qr_token, sesi_absensi_id, ip_address, user_agent, status) VALUES (?, ?, ?, ?, ?, ?)',
      [siswaId || 0, token, sesiId, ip, userAgent, status]
    );
  } catch (e) { /* silent fail */ }
}

module.exports = router;
