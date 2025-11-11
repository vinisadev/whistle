-- CreateTable
CREATE TABLE "incident_contacts" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "incident_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "incident_contacts_ownerId_idx" ON "incident_contacts"("ownerId");

-- CreateIndex
CREATE INDEX "incident_contacts_contactId_idx" ON "incident_contacts"("contactId");

-- CreateIndex
CREATE UNIQUE INDEX "incident_contacts_ownerId_contactId_key" ON "incident_contacts"("ownerId", "contactId");

-- AddForeignKey
ALTER TABLE "incident_contacts" ADD CONSTRAINT "incident_contacts_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incident_contacts" ADD CONSTRAINT "incident_contacts_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
