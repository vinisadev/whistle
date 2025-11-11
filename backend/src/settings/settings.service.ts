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

  async getIncidentContacts() {
    const contacts = await (this.prisma as any).incidentContact.findMany({
      include: { user: { select: { id: true, name: true, email: true, mobile: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return contacts.map((c: any) => c.user);
  }

  async setIncidentContacts(contactIds: string[]) {
    // Remove existing
    await (this.prisma as any).incidentContact.deleteMany({});
    // Add new
    const toCreate = contactIds.filter((cid) => !!cid).map((userId) => ({ userId }));
    if (toCreate.length > 0) {
      await (this.prisma as any).incidentContact.createMany({ data: toCreate, skipDuplicates: true });
    }
    return this.getIncidentContacts();
  }

  async getTwilioSettings() {
    const setting = await (this.prisma as any).globalSetting.findUnique({
      where: { id: 'global' },
      select: {
        twilioAccountSid: true,
        twilioAuthToken: true,
        twilioEncryptedAuthToken: true,
        twilioFromNumber: true,
        callThresholdMinutes: true,
      },
    });
    // Return defaults if not set
    return (
      setting || {
        twilioAccountSid: null,
        twilioAuthToken: null,
        twilioEncryptedAuthToken: null,
        twilioFromNumber: null,
        callThresholdMinutes: 5,
      }
    );
  }

  async updateTwilioSettings(data: { twilioAccountSid?: string | null; twilioEncryptedAuthToken?: string | null; twilioFromNumber?: string | null; callThresholdMinutes?: number }) {
    await (this.prisma as any).globalSetting.upsert({
      where: { id: 'global' },
      create: {
        id: 'global',
        twilioAccountSid: data.twilioAccountSid ?? null,
        twilioAuthToken: null,
        twilioEncryptedAuthToken: data.twilioEncryptedAuthToken ?? null,
        twilioFromNumber: data.twilioFromNumber ?? null,
        callThresholdMinutes: data.callThresholdMinutes ?? 5,
      },
      update: {
        twilioAccountSid: data.twilioAccountSid ?? null,
        twilioAuthToken: null,
        twilioEncryptedAuthToken: data.twilioEncryptedAuthToken ?? undefined,
        twilioFromNumber: data.twilioFromNumber ?? null,
        callThresholdMinutes: data.callThresholdMinutes ?? 5,
      },
    });
    return this.getTwilioSettings();
  }

  async validateTwilioCredentials(sid: string, authToken: string) {
    // Lazy import to avoid requiring twilio unless used
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Twilio = require('twilio');
    const client = new Twilio(sid, authToken);
    // List incoming phone numbers on the account
    const numbers = await client.incomingPhoneNumbers.list({ limit: 20 });
    // Store encrypted token immediately so user doesn't need to paste anything
    try {
      const { encryptSecret } = require('../common/crypto.util');
      const encrypted = encryptSecret(authToken);
      await (this.prisma as any).globalSetting.upsert({
        where: { id: 'global' },
        create: {
          id: 'global',
          twilioAccountSid: sid,
          twilioAuthToken: null,
          twilioEncryptedAuthToken: encrypted,
          twilioFromNumber: null,
          callThresholdMinutes: 5,
        },
        update: {
          twilioAccountSid: sid,
          twilioAuthToken: null,
          twilioEncryptedAuthToken: encrypted,
        },
      });
    } catch (e) {
      // If encryption key is not configured, skip storing but still return numbers
    }
    return numbers.map((n: any) => ({
      sid: n.sid,
      phoneNumber: n.phoneNumber,
      friendlyName: n.friendlyName,
    }));
  }
}


