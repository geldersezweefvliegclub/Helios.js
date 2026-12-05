import { ApiProperty } from "@nestjs/swagger";
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
} from "class-validator";

export class UpdateOperDienstDto {
  @ApiProperty({
    description: "Het unieke ID van de dienst",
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
    description:
      "Datum van de daginfo. Verplicht bij het aanmaken van een nieuwe dienst, optioneel bij het bijwerken van een bestaand record.",
    type: "string",
    format: "date-time",
    required: false,
  })
  @IsOptional()
  @IsDateString()
  DATUM?: Date;
  @ApiProperty({
    description: "Referentie naar het rooster",
    type: "integer",
    format: "int32",
    required: false,
  })
  @IsOptional()
  @IsInt()
  ROOSTER_ID?: number;
  @ApiProperty({
    description:
      "Verwijzing naar het lid ID van diegene die ingeroosterd is, link naar de leden tabel",
    type: "integer",
    format: "int32",
    required: false,
  })
  @IsOptional()
  @IsInt()
  LID_ID?: number;
  @ApiProperty({
    description:
      "Referentie naar het type dienst (startleider, DDI, lierist, etc). Verplicht bij het aanmaken van een nieuwe dienst, optioneel bij het bijwerken van een bestaand record.",
    type: "integer",
    format: "int32",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsInt()
  TYPE_DIENST_ID?: number | null;
  @ApiProperty({
    description: "True als het lid aanwezig was tijdens deze dienst",
    type: "boolean",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsBoolean()
  AANWEZIG?: boolean | null;
  @ApiProperty({
    description: "True als het lid afwezig was tijdens deze dienst",
    type: "boolean",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsBoolean()
  AFWEZIG?: boolean | null;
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
    type: "string",
    format: "date-time",
    required: false,
  })
  @IsOptional()
  @IsDateString()
  LAATSTE_AANPASSING?: Date;
}
