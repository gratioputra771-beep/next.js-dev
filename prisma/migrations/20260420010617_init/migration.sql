/*
  Warnings:

  - The values [X,XI,XII] on the enum `Tingkat` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "Tingkat_new" AS ENUM ('VII', 'VIII', 'IX');
ALTER TABLE "kelas" ALTER COLUMN "tingkat" TYPE "Tingkat_new" USING ("tingkat"::text::"Tingkat_new");
ALTER TYPE "Tingkat" RENAME TO "Tingkat_old";
ALTER TYPE "Tingkat_new" RENAME TO "Tingkat";
DROP TYPE "Tingkat_old";
COMMIT;
