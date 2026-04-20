require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();

// ============================================================
// MIDDLEWARE
// ============================================================
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ============================================================
// ROUTES
// ============================================================
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/siswa',     require('./routes/siswa'));
app.use('/api/kelas',     require('./routes/kelas'));
app.use('/api/guru',      require('./routes/guru'));
app.use('/api/absensi',   require('./routes/absensi'));
app.use('/api/sesi',      require('./routes/sesi'));
app.use('/api/qr',        require('./routes/qr'));
app.use('/api/laporan',   require('./routes/laporan'));
app.use('/api/dashboard', require('./routes/dashboard'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString(), version: '1.0.0' });
});

// ============================================================
// ERROR HANDLER
// ============================================================
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan' });
});

// ============================================================
// START SERVER (hanya saat development lokal)
// ============================================================
if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🏫 Server berjalan di http://localhost:${PORT}`);
  });
}

module.exports = app;