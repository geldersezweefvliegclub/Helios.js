import { ApiProperty } from "@nestjs/swagger";
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
} from "class-validator";

export class UpdateOperVliegtuigBerichtDto {
  @ApiProperty({
    description: "Het unieke ID van het bericht",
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
    description: "Referentie naar het vliegtuig waar het bericht over gaat",
    type: "integer",
    format: "int32",
    required: false,
  })
  @IsOptional()
  @IsInt()
  VLIEGTUIG_ID?: number;
  @ApiProperty({
    description: "Datum en tijd waarop het bericht in Google Chat geplaatst is",
    type: "string",
    format: "date-time",
    required: false,
  })
  @IsOptional()
  @IsDateString()
  DATUM?: Date;
  @ApiProperty({
    description:
      "De tekst van het bericht. Leeg als het bericht alleen een bijlage heeft",
    type: "string",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  BERICHT?: string | null;
  @ApiProperty({
    description:
      "Referentie naar het lid dat het bericht geplaatst heeft. Leeg als de afzender niet in de ledenlijst staat",
    type: "integer",
    format: "int32",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsInt()
  GEPLAATST_DOOR_ID?: number | null;
  @ApiProperty({
    description:
      "Referentie naar de melding in het journaal waar het bericht bij hoort",
    type: "integer",
    format: "int32",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsInt()
  JOURNAAL_ID?: number | null;
  @ApiProperty({
    description:
      "Unieke verwijzing naar het originele bericht, bijvoorbeeld de naam in Google Chat (spaces/.../messages/...) of de URL",
    maxLength: 255,
    type: "string",
    required: false,
  })
  @IsOptional()
  @IsString()
  EXT_REF?: string;
  @ApiProperty({
    description:
      "De thread (het gesprek) in Google Chat waar het bericht in staat (spaces/.../threads/...)",
    maxLength: 255,
    type: "string",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  THREAD?: string | null;
  @ApiProperty({
    description:
      "Alle gegevens van het bericht zoals Google Chat ze levert, als JSON tekst",
    type: "string",
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  CHAT_BERICHT_JSON?: string | null;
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
