import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';

export class CreateIncidentDto {
  @ApiProperty({ example: 'Service Outage' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'The service is experiencing connectivity issues', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ 
    example: 'investigating', 
    enum: ['investigating', 'identified', 'monitoring', 'resolved'],
    required: false,
    default: 'investigating'
  })
  @IsOptional()
  @IsEnum(['investigating', 'identified', 'monitoring', 'resolved'])
  status?: string;
}

