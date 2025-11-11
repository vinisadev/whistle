import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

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
  @ApiOperation({ summary: 'Get current user incident contacts' })
  async getIncidentContacts(@CurrentUser() user: any) {
    return this.settingsService.getIncidentContacts(user.id);
  }

  @Patch('incident-contacts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Set current user incident contacts' })
  async setIncidentContacts(@CurrentUser() user: any, @Body() body: { contactIds: string[] }) {
    return this.settingsService.setIncidentContacts(user.id, body.contactIds || []);
  }
}


