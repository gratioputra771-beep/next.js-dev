-- CreateEnum
CREATE TYPE "Jabatan" AS ENUM ('guru', 'wali_kelas', 'admin', 'kepala_sekolah');

-- CreateEnum
CREATE TYPE "StatusGuru" AS ENUM ('aktif', 'nonaktif');

-- CreateEnum
CREATE TYPE "Tingkat" AS ENUM ('X', 'XI', 'XII');

-- CreateEnum
CREATE TYPE "StatusKelas" AS ENUM ('aktif', 'nonaktif');

-- CreateEnum
CREATE TYPE "JenisKelamin" AS ENUM ('L', 'P');

-- CreateEnum
CREATE TYPE "StatusSiswa" AS ENUM ('aktif', 'nonaktif', 'lulus', 'pindah');

-- CreateEnum
CREATE TYPE "SesiTipe" AS ENUM ('masuk', 'pulang');

-- CreateEnum
CREATE TYPE "StatusSesi" AS ENUM ('aktif', 'selesai', 'dibatalkan');

-- CreateEnum
CREATE TYPE "StatusAbsensi" AS ENUM ('hadir', 'alpa', 'sakit', 'izin');

-- CreateEnum
CREATE TYPE "MetodeAbsensi" AS ENUM ('qr', 'manual');

-- CreateEnum
CREATE TYPE "StatusQrScan" AS ENUM ('success', 'invalid_token', 'expired', 'duplicate', 'session_closed');

-- CreateEnum
CREATE TYPE "TipeNotifikasi" AS ENUM ('info', 'warning', 'success', 'error');

-- CreateTable
CREATE TABLE "sekolah" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "alamat" TEXT,
    "logo" VARCHAR(255),
    "kepala_sekolah" VARCHAR(100),
    "npsn" VARCHAR(20),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sekolah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guru" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "nip" VARCHAR(20),
    "email" VARCHAR(100) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "no_hp" VARCHAR(15),
    "foto" VARCHAR(255),
    "jabatan" "Jabatan" NOT NULL DEFAULT 'guru',
    "status" "StatusGuru" NOT NULL DEFAULT 'aktif',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "guru_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kelas" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(20) NOT NULL,
    "tingkat" "Tingkat" NOT NULL,
    "jurusan" VARCHAR(50),
    "wali_kelas_id" INTEGER,
    "tahun_ajaran" VARCHAR(10) NOT NULL,
    "kapasitas" INTEGER NOT NULL DEFAULT 36,
    "status" "StatusKelas" NOT NULL DEFAULT 'aktif',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kelas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "siswa" (
    "id" SERIAL NOT NULL,
    "nis" VARCHAR(20) NOT NULL,
    "nisn" VARCHAR(20),
    "nama" VARCHAR(100) NOT NULL,
    "kelas_id" INTEGER NOT NULL,
    "jenis_kelamin" "JenisKelamin" NOT NULL,
    "tanggal_lahir" DATE,
    "alamat" TEXT,
    "no_hp" VARCHAR(15),
    "email" VARCHAR(100),
    "foto" VARCHAR(255),
    "nama_orang_tua" VARCHAR(100),
    "no_hp_orang_tua" VARCHAR(15),
    "status" "StatusSiswa" NOT NULL DEFAULT 'aktif',
    "qr_token" VARCHAR(255),
    "qr_generated_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "siswa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesi_absensi" (
    "id" SERIAL NOT NULL,
    "kelas_id" INTEGER NOT NULL,
    "tanggal" DATE NOT NULL,
    "sesi" "SesiTipe" NOT NULL,
    "jam_buka" TIME NOT NULL,
    "jam_tutup" TIME NOT NULL,
    "dibuat_oleh" INTEGER NOT NULL,
    "status" "StatusSesi" NOT NULL DEFAULT 'aktif',
    "catatan" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sesi_absensi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "absensi" (
    "id" SERIAL NOT NULL,
    "siswa_id" INTEGER NOT NULL,
    "sesi_absensi_id" INTEGER NOT NULL,
    "kelas_id" INTEGER NOT NULL,
    "tanggal" DATE NOT NULL,
    "sesi" "SesiTipe" NOT NULL,
    "status" "StatusAbsensi" NOT NULL,
    "jam_absen" TIMESTAMP(3),
    "keterangan" TEXT,
    "qr_token_used" VARCHAR(255),
    "metode" "MetodeAbsensi" NOT NULL DEFAULT 'qr',
    "dicatat_oleh" INTEGER,
    "foto_bukti" VARCHAR(255),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "absensi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qr_scan_log" (
    "id" SERIAL NOT NULL,
    "siswa_id" INTEGER NOT NULL,
    "qr_token" VARCHAR(255) NOT NULL,
    "sesi_absensi_id" INTEGER,
    "ip_address" VARCHAR(45),
    "user_agent" TEXT,
    "status" "StatusQrScan" NOT NULL,
    "scanned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "qr_scan_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rekap_bulanan" (
    "id" SERIAL NOT NULL,
    "siswa_id" INTEGER NOT NULL,
    "kelas_id" INTEGER NOT NULL,
    "bulan" INTEGER NOT NULL,
    "tahun" INTEGER NOT NULL,
    "total_hadir" INTEGER NOT NULL DEFAULT 0,
    "total_alpa" INTEGER NOT NULL DEFAULT 0,
    "total_sakit" INTEGER NOT NULL DEFAULT 0,
    "total_izin" INTEGER NOT NULL DEFAULT 0,
    "persentase_kehadiran" DECIMAL(5,2),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rekap_bulanan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifikasi" (
    "id" SERIAL NOT NULL,
    "guru_id" INTEGER,
    "siswa_id" INTEGER,
    "judul" VARCHAR(200) NOT NULL,
    "pesan" TEXT NOT NULL,
    "tipe" "TipeNotifikasi" NOT NULL DEFAULT 'info',
    "dibaca" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "guru_nip_key" ON "guru"("nip");

-- CreateIndex
CREATE UNIQUE INDEX "guru_email_key" ON "guru"("email");

-- CreateIndex
CREATE UNIQUE INDEX "siswa_nis_key" ON "siswa"("nis");

-- CreateIndex
CREATE UNIQUE INDEX "siswa_nisn_key" ON "siswa"("nisn");

-- CreateIndex
CREATE UNIQUE INDEX "siswa_qr_token_key" ON "siswa"("qr_token");

-- CreateIndex
CREATE UNIQUE INDEX "sesi_absensi_kelas_id_tanggal_sesi_key" ON "sesi_absensi"("kelas_id", "tanggal", "sesi");

-- CreateIndex
CREATE UNIQUE INDEX "absensi_siswa_id_sesi_absensi_id_key" ON "absensi"("siswa_id", "sesi_absensi_id");

-- CreateIndex
CREATE UNIQUE INDEX "rekap_bulanan_siswa_id_bulan_tahun_key" ON "rekap_bulanan"("siswa_id", "bulan", "tahun");

-- AddForeignKey
ALTER TABLE "kelas" ADD CONSTRAINT "kelas_wali_kelas_id_fkey" FOREIGN KEY ("wali_kelas_id") REFERENCES "guru"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "siswa" ADD CONSTRAINT "siswa_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesi_absensi" ADD CONSTRAINT "sesi_absensi_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesi_absensi" ADD CONSTRAINT "sesi_absensi_dibuat_oleh_fkey" FOREIGN KEY ("dibuat_oleh") REFERENCES "guru"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absensi" ADD CONSTRAINT "absensi_siswa_id_fkey" FOREIGN KEY ("siswa_id") REFERENCES "siswa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absensi" ADD CONSTRAINT "absensi_sesi_absensi_id_fkey" FOREIGN KEY ("sesi_absensi_id") REFERENCES "sesi_absensi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absensi" ADD CONSTRAINT "absensi_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absensi" ADD CONSTRAINT "absensi_dicatat_oleh_fkey" FOREIGN KEY ("dicatat_oleh") REFERENCES "guru"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qr_scan_log" ADD CONSTRAINT "qr_scan_log_siswa_id_fkey" FOREIGN KEY ("siswa_id") REFERENCES "siswa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qr_scan_log" ADD CONSTRAINT "qr_scan_log_sesi_absensi_id_fkey" FOREIGN KEY ("sesi_absensi_id") REFERENCES "sesi_absensi"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rekap_bulanan" ADD CONSTRAINT "rekap_bulanan_siswa_id_fkey" FOREIGN KEY ("siswa_id") REFERENCES "siswa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rekap_bulanan" ADD CONSTRAINT "rekap_bulanan_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifikasi" ADD CONSTRAINT "notifikasi_guru_id_fkey" FOREIGN KEY ("guru_id") REFERENCES "guru"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifikasi" ADD CONSTRAINT "notifikasi_siswa_id_fkey" FOREIGN KEY ("siswa_id") REFERENCES "siswa"("id") ON DELETE CASCADE ON UPDATE CASCADE;
