import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ServicesService } from './services.service';
import { ServicesController } from './services.controller';
import { ServiceSchedulerService } from './service-scheduler.service';
import { WebhookService } from './webhook.service';
import { CallService } from './call.service';

@Module({
  imports: [HttpModule],
  controllers: [ServicesController],
  providers: [ServicesService, ServiceSchedulerService, WebhookService, CallService],
  exports: [ServicesService],
})
export class ServicesModule {}

