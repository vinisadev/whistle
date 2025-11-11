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
        incidentThresholdMinutes: true,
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
        incidentThresholdMinutes: 5,
      }
    );
  }

  async updateTwilioSettings(data: { twilioAccountSid?: string | null; twilioEncryptedAuthToken?: string | null; twilioFromNumber?: string | null; callThresholdMinutes?: number; incidentThresholdMinutes?: number }) {
    await (this.prisma as any).globalSetting.upsert({
      where: { id: 'global' },
      create: {
        id: 'global',
        twilioAccountSid: data.twilioAccountSid ?? null,
        twilioAuthToken: null,
        twilioEncryptedAuthToken: data.twilioEncryptedAuthToken ?? null,
        twilioFromNumber: data.twilioFromNumber ?? null,
        callThresholdMinutes: data.callThresholdMinutes ?? 5,
        incidentThresholdMinutes: data.incidentThresholdMinutes ?? 5,
      },
      update: {
        twilioAccountSid: data.twilioAccountSid ?? null,
        twilioAuthToken: null,
        twilioEncryptedAuthToken: data.twilioEncryptedAuthToken ?? undefined,
        twilioFromNumber: data.twilioFromNumber ?? null,
        callThresholdMinutes: data.callThresholdMinutes ?? undefined,
        incidentThresholdMinutes: data.incidentThresholdMinutes ?? undefined,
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

  async getWebhookSettings() {
    const setting = await (this.prisma as any).globalSetting.findUnique({
      where: { id: 'global' },
      select: {
        webhookType: true,
        webhookUrl: true,
        webhookEnabled: true,
      },
    });
    return (
      setting || {
        webhookType: null,
        webhookUrl: null,
        webhookEnabled: false,
      }
    );
  }

  async updateWebhookSettings(data: { webhookType?: string | null; webhookUrl?: string | null; webhookEnabled?: boolean }) {
    // Basic normalization
    const type = data.webhookType && ['slack', 'discord'].includes(data.webhookType.toLowerCase())
      ? data.webhookType.toLowerCase()
      : data.webhookType ?? null;
    await (this.prisma as any).globalSetting.upsert({
      where: { id: 'global' },
      create: {
        id: 'global',
        webhookType: type,
        webhookUrl: data.webhookUrl ?? null,
        webhookEnabled: data.webhookEnabled ?? false,
      },
      update: {
        webhookType: type ?? undefined,
        webhookUrl: data.webhookUrl ?? undefined,
        webhookEnabled: data.webhookEnabled ?? undefined,
      },
    });
    return this.getWebhookSettings();
  }

  async sendWebhookTest() {
    const settings = await this.getWebhookSettings();
    if (!settings.webhookEnabled || !settings.webhookUrl || !settings.webhookType) {
      throw new Error('Webhook is not fully configured or enabled');
    }

    const testPayload = {
      title: 'Whistle Test Notification',
      message: 'This is a test webhook from Whistle settings.',
      timestamp: new Date().toISOString(),
    };

    const url: string = settings.webhookUrl;
    const type = (settings.webhookType as string).toLowerCase();

    // Build provider-specific payloads
    let body: any;
    if (type === 'slack') {
      body = {
        text: `:white_check_mark: ${testPayload.title}\n${testPayload.message}\n${testPayload.timestamp}`,
      };
    } else if (type === 'discord') {
      body = {
        content: `✅ ${testPayload.title}\n${testPayload.message}\n${testPayload.timestamp}`,
      };
    } else {
      throw new Error('Unsupported webhook provider');
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Webhook test failed: ${res.status} ${text}`);
    }

    return { ok: true };
  }
}


