import { ApiProperty, PartialType } from '@nestjs/swagger';
import { CreateIncidentDto } from './create-incident.dto';
import { IsOptional, IsEnum } from 'class-validator';

export class UpdateIncidentDto extends PartialType(CreateIncidentDto) {
  @ApiProperty({ 
    example: 'identified', 
    enum: ['investigating', 'identified', 'monitoring', 'resolved'],
    required: false
  })
  @IsOptional()
  @IsEnum(['investigating', 'identified', 'monitoring', 'resolved'])
  status?: string;
}

