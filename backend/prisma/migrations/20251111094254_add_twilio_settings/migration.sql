/*
  Warnings:

  - You are about to drop the column `contactId` on the `incident_contacts` table. All the data in the column will be lost.
  - You are about to drop the column `ownerId` on the `incident_contacts` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId]` on the table `incident_contacts` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `userId` to the `incident_contacts` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "incident_contacts" DROP CONSTRAINT "incident_contacts_contactId_fkey";

-- DropForeignKey
ALTER TABLE "incident_contacts" DROP CONSTRAINT "incident_contacts_ownerId_fkey";

-- DropIndex
DROP INDEX "incident_contacts_contactId_idx";

-- DropIndex
DROP INDEX "incident_contacts_ownerId_contactId_key";

-- DropIndex
DROP INDEX "incident_contacts_ownerId_idx";

-- AlterTable
ALTER TABLE "incident_contacts" DROP COLUMN "contactId",
DROP COLUMN "ownerId",
ADD COLUMN     "userId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "global_settings" (
    "id" TEXT NOT NULL,
    "twilioAccountSid" TEXT,
    "twilioAuthToken" TEXT,
    "twilioEncryptedAuthToken" TEXT,
    "twilioFromNumber" TEXT,
    "callThresholdMinutes" INTEGER NOT NULL DEFAULT 5,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "global_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "incident_contacts_userId_key" ON "incident_contacts"("userId");

-- AddForeignKey
ALTER TABLE "incident_contacts" ADD CONSTRAINT "incident_contacts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
