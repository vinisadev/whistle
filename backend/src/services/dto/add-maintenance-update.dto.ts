import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class AddMaintenanceUpdateDto {
  @ApiProperty({ example: 'Maintenance started. All systems are being updated.' })
  @IsString()
  @IsNotEmpty()
  message: string;
}

