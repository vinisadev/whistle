import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUrl, IsInt, IsOptional, IsBoolean, Min, Max } from 'class-validator';

export class CreateServiceDto {
  @ApiProperty({ example: 'API Service' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'https://api.example.com/health' })
  @IsUrl()
  url: string;

  @ApiProperty({ example: 'http', enum: ['http', 'https', 'tcp', 'ping'] })
  @IsString()
  type: string;

  @ApiProperty({ example: 60, required: false, default: 60 })
  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(3600)
  checkInterval?: number;

  @ApiProperty({ example: 5000, required: false, default: 5000 })
  @IsOptional()
  @IsInt()
  @Min(1000)
  @Max(30000)
  timeout?: number;

  @ApiProperty({ example: 200, required: false })
  @IsOptional()
  @IsInt()
  expectedStatus?: number;

  @ApiProperty({ example: true, required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

