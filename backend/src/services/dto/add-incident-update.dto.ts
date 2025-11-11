import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class AddIncidentUpdateDto {
  @ApiProperty({ example: 'Root cause identified: Database connection pool exhausted' })
  @IsString()
  @IsNotEmpty()
  message: string;
}

