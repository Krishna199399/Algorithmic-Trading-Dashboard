import { IsString, IsOptional, IsEnum } from 'class-validator';

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  @IsEnum(['user', 'admin', 'superadmin'])
  role?: string;

  @IsString()
  @IsOptional()
  @IsEnum(['active', 'suspended', 'deleted'])
  status?: string;
}

export class SendAnnouncementDto {
  @IsString()
  title: string;

  @IsString()
  message: string;

  @IsString()
  @IsOptional()
  @IsEnum(['low', 'medium', 'high', 'critical'])
  priority?: string;
}
