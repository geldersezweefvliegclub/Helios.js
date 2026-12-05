import { ApiProperty } from "@nestjs/swagger";
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
} from "class-validator";

export class UpdateOperDagRapportDto {
  @ApiProperty({
    description: "Het unieke ID van een dagrapport",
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
    description: "Datum van het dagrapport",
    type: "string",
    format: "date-time",
    required: false,
  })
  @IsOptional()
  @IsDateString()
  DATUM?: Date;
  @ApiProperty({
    description:
      "Referentie naar het vliegveld in de type tabel. Verplicht bij het aanmaken van een nieuw dagrapport, optioneel bij het bijwerken van een bestaand record.",
    type: "integer",
    format: "int32",
    required: false,
  })
  @IsOptional()
  @IsInt()
  VELD_ID?: number;
  @ApiProperty({
    description: "Beschrijving van de incidenten",
    type: "string",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  INCIDENTEN?: string | null;
  @ApiProperty({
    description: "Beschrijving van het vliegbedrijf deze dag",
    type: "string",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  VLIEGBEDRIJF?: string | null;
  @ApiProperty({
    description: "Weersinformatie",
    type: "string",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  METEO?: string | null;
  @ApiProperty({
    description:
      "Diegene die dienst hebben gedaan, startleider, DDI, lierist etc",
    type: "string",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  DIENSTEN?: string | null;
  @ApiProperty({
    description: "Algemeen verslag van het vliegbedrijf",
    type: "string",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  VERSLAG?: string | null;
  @ApiProperty({
    description: "Bijzonderheden over rollend materieel",
    type: "string",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  ROLLENDMATERIEEL?: string | null;
  @ApiProperty({
    description: "Bijzonderheden over de ingezette vliegtuigen",
    type: "string",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  VLIEGENDMATERIEEL?: string | null;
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
