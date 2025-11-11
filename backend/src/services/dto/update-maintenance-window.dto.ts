import { ApiProperty, PartialType } from '@nestjs/swagger';
import { CreateMaintenanceWindowDto } from './create-maintenance-window.dto';
import { IsOptional, IsEnum } from 'class-validator';

export class UpdateMaintenanceWindowDto extends PartialType(CreateMaintenanceWindowDto) {
  @ApiProperty({ 
    example: 'in_progress', 
    enum: ['scheduled', 'in_progress', 'completed', 'canceled'],
    required: false
  })
  @IsOptional()
  @IsEnum(['scheduled', 'in_progress', 'completed', 'canceled'])
  status?: string;
}

