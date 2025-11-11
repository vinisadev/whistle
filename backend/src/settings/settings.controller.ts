import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('users')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List users available for notifications' })
  @ApiResponse({ status: 200, description: 'List of users' })
  async listUsers() {
    return this.settingsService.listUsers();
  }

  @Get('incident-contacts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get global incident contacts' })
  async getIncidentContacts() {
    return this.settingsService.getIncidentContacts();
  }

  @Patch('incident-contacts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Set global incident contacts' })
  async setIncidentContacts(@Body() body: { contactIds: string[] }) {
    return this.settingsService.setIncidentContacts(body.contactIds || []);
  }

  @Get('twilio')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Twilio settings' })
  async getTwilio() {
    return this.settingsService.getTwilioSettings();
  }

  @Patch('twilio')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update Twilio settings' })
  async updateTwilio(@Body() body: { twilioAccountSid?: string | null; twilioEncryptedAuthToken?: string | null; twilioFromNumber?: string | null; callThresholdMinutes?: number }) {
    return this.settingsService.updateTwilioSettings(body);
  }

  @Patch('twilio/validate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Validate Twilio credentials and list available numbers' })
  @ApiResponse({ status: 200, description: 'Validation succeeded; returns numbers' })
  async validateTwilio(@Body() body: { twilioAccountSid: string; twilioAuthToken: string }) {
    const numbers = await this.settingsService.validateTwilioCredentials(body.twilioAccountSid, body.twilioAuthToken);
    return { valid: true, numbers };
  }
}


