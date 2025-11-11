import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(private prisma: PrismaService) {}

  async sendIncidentWebhook(incident: any, service: any) {
    try {
      const settings = await (this.prisma as any).globalSetting.findUnique({
        where: { id: 'global' },
        select: {
          webhookType: true,
          webhookUrl: true,
          webhookEnabled: true,
        },
      });

      if (!settings?.webhookEnabled || !settings.webhookUrl || !settings.webhookType) {
        this.logger.debug('Webhooks not configured or disabled');
        return;
      }

      const url: string = settings.webhookUrl;
      const type = (settings.webhookType as string).toLowerCase();

      // Build provider-specific payloads
      let body: any;
      const statusEmoji = this.getStatusEmoji(incident.status);
      
      if (type === 'slack') {
        body = {
          text: `${statusEmoji} *${incident.title}*`,
          blocks: [
            {
              type: 'header',
              text: {
                type: 'plain_text',
                text: `${statusEmoji} ${incident.title}`,
              },
            },
            {
              type: 'section',
              fields: [
                {
                  type: 'mrkdwn',
                  text: `*Service:*\n${service.name}`,
                },
                {
                  type: 'mrkdwn',
                  text: `*Status:*\n${incident.status.charAt(0).toUpperCase() + incident.status.slice(1)}`,
                },
                {
                  type: 'mrkdwn',
                  text: `*Started:*\n${new Date(incident.startedAt).toLocaleString()}`,
                },
              ],
            },
          ],
        };
        if (incident.description) {
          body.blocks.push({
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `*Description:*\n${incident.description}`,
            },
          });
        }
      } else if (type === 'discord') {
        body = {
          content: `${statusEmoji} **${incident.title}**`,
          embeds: [
            {
              title: incident.title,
              description: incident.description || 'No description provided',
              color: this.getStatusColor(incident.status),
              fields: [
                {
                  name: 'Service',
                  value: service.name,
                  inline: true,
                },
                {
                  name: 'Status',
                  value: incident.status.charAt(0).toUpperCase() + incident.status.slice(1),
                  inline: true,
                },
                {
                  name: 'Started',
                  value: new Date(incident.startedAt).toLocaleString(),
                  inline: false,
                },
              ],
              timestamp: incident.startedAt,
            },
          ],
        };
      } else {
        this.logger.warn(`Unsupported webhook provider: ${type}`);
        return;
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        this.logger.error(`Webhook failed: ${res.status} ${text}`);
        throw new Error(`Webhook failed: ${res.status}`);
      }

      this.logger.log(`Incident webhook sent successfully for ${incident.title}`);
    } catch (error) {
      this.logger.error(`Failed to send incident webhook: ${error instanceof Error ? error.message : 'Unknown error'}`);
      // Don't throw - webhook failures shouldn't break incident creation
    }
  }

  private getStatusEmoji(status: string): string {
    switch (status) {
      case 'investigating':
        return '🔍';
      case 'identified':
        return '🔎';
      case 'monitoring':
        return '👀';
      case 'resolved':
        return '✅';
      default:
        return '⚠️';
    }
  }

  private getStatusColor(status: string): number {
    switch (status) {
      case 'investigating':
        return 0xffa500; // Orange
      case 'identified':
        return 0xff6b6b; // Red
      case 'monitoring':
        return 0x4ecdc4; // Teal
      case 'resolved':
        return 0x51cf66; // Green
      default:
        return 0xffd43b; // Yellow
    }
  }
}

