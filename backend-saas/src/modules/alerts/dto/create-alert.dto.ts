import { IsString, IsNumber, IsEnum, IsOptional, IsBoolean } from 'class-validator';

export enum AlertType {
  PRICE_ABOVE = 'price_above',
  PRICE_BELOW = 'price_below',
  PERCENT_CHANGE = 'percent_change',
  VOLUME = 'volume',
}

export class CreateAlertDto {
  @IsString()
  symbol: string;

  @IsEnum(AlertType)
  type: AlertType;

  @IsNumber()
  condition: number;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateAlertDto {
  @IsOptional()
  @IsString()
  symbol?: string;

  @IsOptional()
  @IsEnum(AlertType)
  type?: AlertType;

  @IsOptional()
  @IsNumber()
  condition?: number;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
