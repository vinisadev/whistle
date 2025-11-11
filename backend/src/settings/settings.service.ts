import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async listUsers() {
    return (this.prisma as any).user.findMany({
      select: { id: true, name: true, email: true, mobile: true },
      orderBy: { name: 'asc' },
    });
  }

  async getIncidentContacts(ownerId: string) {
    const contacts = await (this.prisma as any).incidentContact.findMany({
      where: { ownerId },
      include: { contact: { select: { id: true, name: true, email: true, mobile: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return contacts.map((c: any) => c.contact);
  }

  async setIncidentContacts(ownerId: string, contactIds: string[]) {
    // Remove existing
    await (this.prisma as any).incidentContact.deleteMany({ where: { ownerId } });
    // Add new, avoid owner self as contact
    const toCreate = contactIds
      .filter((cid) => cid && cid !== ownerId)
      .map((contactId) => ({ ownerId, contactId }));
    if (toCreate.length > 0) {
      await (this.prisma as any).incidentContact.createMany({ data: toCreate, skipDuplicates: true });
    }
    return this.getIncidentContacts(ownerId);
  }
}


