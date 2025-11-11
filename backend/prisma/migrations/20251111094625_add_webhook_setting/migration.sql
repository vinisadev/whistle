-- AlterTable
ALTER TABLE "global_settings" ADD COLUMN     "webhookEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "webhookType" TEXT,
ADD COLUMN     "webhookUrl" TEXT;
