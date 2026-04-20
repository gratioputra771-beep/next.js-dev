const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

// Test connection
prisma.$connect()
  .then(() => {
    console.log('✅ Database terhubung via Prisma');
  })
  .catch((err) => {
    console.error('❌ Gagal konek database:', err.message);
    process.exit(1);
  });

module.exports = prisma;
