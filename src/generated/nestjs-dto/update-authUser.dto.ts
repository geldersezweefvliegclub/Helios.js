import { ApiProperty } from "@nestjs/swagger";
import { IsDateString, IsInt, IsOptional, IsString } from "class-validator";

export class UpdateAuthUserDto {
  @ApiProperty({
    description:
      "De primary ID van de gebruiker, andere objecten refereren naar dit ID",
    type: "integer",
    format: "int32",
    default: "autoincrement",
    required: false,
  })
  @IsOptional()
  @IsInt()
  ID?: number;
  @ApiProperty({
    description:
      "Unieke, niet te raden sleutel van het record (v7 GUID: oplopend, met willekeurig deel). De API vraagt records op en wijzigt ze met de GUID, niet met het ID",
    type: "string",
    default: "dbgenerated",
    required: false,
  })
  @IsOptional()
  @IsString()
  GUID?: string;
  @ApiProperty({
    description: "Verwijzing naar het lid",
    type: "integer",
    format: "int32",
    required: false,
  })
  @IsOptional()
  @IsInt()
  LID_ID?: number;
  @ApiProperty({
    description:
      "Unieke ID (jti) van het refresh token, één record per ingelogd apparaat",
    type: "string",
    required: false,
  })
  @IsOptional()
  @IsString()
  TOKEN_ID?: string;
  @ApiProperty({
    description: "Hash van het refresh token om ingelogd te blijven",
    type: "string",
    required: false,
  })
  @IsOptional()
  @IsString()
  REFRESH_TOKEN?: string;
  @ApiProperty({
    description: "Tijdstip waarop het refresh token verloopt",
    type: "string",
    format: "date-time",
    required: false,
  })
  @IsOptional()
  @IsDateString()
  VERLOOPT?: Date;
}
