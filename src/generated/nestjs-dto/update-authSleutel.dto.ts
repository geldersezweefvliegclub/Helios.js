import { ApiProperty } from "@nestjs/swagger";
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
} from "class-validator";

export class UpdateAuthSleutelDto {
  @ApiProperty({
    description:
      "De primary ID van de sleutel, andere objecten refereren naar dit ID",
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
    description: "Het systeem account dat met deze sleutel inlogt",
    type: "integer",
    format: "int32",
    required: false,
  })
  @IsOptional()
  @IsInt()
  LID_ID?: number;
  @ApiProperty({
    description:
      "Kenmerk van de sleutel: sha256 (hex) van de publieke sleutel (SPKI DER). Staat als kid in de verklaring",
    type: "string",
    required: false,
  })
  @IsOptional()
  @IsString()
  KID?: string;
  @ApiProperty({
    description:
      "De publieke sleutel (Ed25519, PEM). De privésleutel staat alleen bij de koppeling",
    type: "string",
    required: false,
  })
  @IsOptional()
  @IsString()
  PUBLIEKE_SLEUTEL?: string;
  @ApiProperty({
    description: "Vrije omschrijving, bijv. op welke server de sleutel staat",
    type: "string",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  OMSCHRIJVING?: string | null;
  @ApiProperty({
    description:
      "Tijdstip waarop er voor het laatst met deze sleutel ingelogd is",
    type: "string",
    format: "date-time",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsDateString()
  LAATST_GEBRUIKT?: Date | null;
  @ApiProperty({
    description: "Is de sleutel ingetrokken",
    type: "boolean",
    default: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  VERWIJDERD?: boolean;
}
