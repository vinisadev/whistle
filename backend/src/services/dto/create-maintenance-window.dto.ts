import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsDateString, IsEnum } from 'class-validator';

export class CreateMaintenanceWindowDto {
  @ApiProperty({ example: 'Database Maintenance' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'Scheduled database upgrade and optimization', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  @IsDateString()
  startsAt: string;

  @ApiProperty({ example: '2024-01-15T12:00:00Z', required: false })
  @IsOptional()
  @IsDateString()
  endsAt?: string;

  @ApiProperty({ 
    example: 'scheduled', 
    enum: ['scheduled', 'in_progress', 'completed', 'canceled'],
    required: false,
    default: 'scheduled'
  })
  @IsOptional()
  @IsEnum(['scheduled', 'in_progress', 'completed', 'canceled'])
  status?: string;
}

