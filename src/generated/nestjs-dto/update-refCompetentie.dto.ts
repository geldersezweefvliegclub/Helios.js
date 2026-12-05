import { ApiProperty } from "@nestjs/swagger";
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
} from "class-validator";

export class UpdateRefCompetentieDto {
  @ApiProperty({
    description:
      "De primary ID van de competentie, andere objecten refereren naar dit ID",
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
    description: "Sorteer volgorde",
    minimum: 0,
    type: "integer",
    format: "int32",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsInt()
  VOLGORDE?: number | null;
  @ApiProperty({
    description:
      "De basis leerfase van de competentie, relatie naar de types tabel (bijv EVO, VVO-1, VVO-2, GeZC)",
    type: "integer",
    format: "int32",
    required: false,
  })
  @IsOptional()
  @IsInt()
  LEERFASE_ID?: number;
  @ApiProperty({
    description: "Bovenliggende competentie",
    type: "integer",
    format: "int32",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsInt()
  OUDER_ID?: number | null;
  @ApiProperty({
    description: "Leerblok van de comptentie zoals beschreven in de syllabus",
    maxLength: 7,
    type: "string",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  BLOK?: string | null;
  @ApiProperty({
    description: "Omschrijving van de competentie",
    minLength: 3,
    maxLength: 75,
    type: "string",
    required: false,
  })
  @IsOptional()
  @IsString()
  OMSCHRIJVING?: string;
  @ApiProperty({
    description: "Bijbehoordende documentatie van de competentie",
    maxLength: 75,
    type: "string",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  DOCUMENTATIE?: string | null;
  @ApiProperty({
    description: "Is deze competentie beperkt geldig",
    type: "boolean",
    default: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  GELDIGHEID?: boolean;
  @ApiProperty({
    description: "Wordt score 1-5 gegeven voor deze competentie",
    type: "integer",
    format: "int32",
    default: 0,
    required: false,
  })
  @IsOptional()
  @IsInt()
  SCORE?: number;
  @ApiProperty({
    description: "Is het record gemarkeerd als verwijderd",
    type: "boolean",
    default: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  VERWIJDERD?: boolean;
  @ApiProperty({
    description: "Tijdstempel met de laatste wijziging van het record",
    type: "string",
    format: "date-time",
    required: false,
  })
  @IsOptional()
  @IsDateString()
  LAATSTE_AANPASSING?: Date;
}
