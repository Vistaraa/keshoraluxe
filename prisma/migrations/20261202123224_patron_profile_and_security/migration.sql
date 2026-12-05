-- AlterTable
ALTER TABLE "User" ADD COLUMN     "alertsOptIn" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "celebrationDate" TIMESTAMP(3),
ADD COLUMN     "gstin" TEXT;
