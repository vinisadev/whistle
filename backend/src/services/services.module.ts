import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ServicesService } from './services.service';
import { ServicesController } from './services.controller';

@Module({
  imports: [HttpModule],
  controllers: [ServicesController],
  providers: [ServicesService],
  exports: [ServicesService],
})
export class ServicesModule {}

