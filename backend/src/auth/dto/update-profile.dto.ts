import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class UpdateProfileDto {
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: '+1 415 555 2671' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[0-9+()\-.\s]{6,20}$/, {
    message: 'mobile must be a valid phone number',
  })
  mobile: string;
}


