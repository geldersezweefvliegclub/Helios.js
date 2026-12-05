import { ApiProperty } from "@nestjs/swagger";

export class OperDagInfoDto {
  @ApiProperty({
    description: "Het unieke ID van de daginfo",
    type: "integer",
    format: "int32",
  })
  ID: number;
  @ApiProperty({
    description:
      "Unieke, niet te raden sleutel van het record (v7 GUID: oplopend, met willekeurig deel). De API vraagt records op en wijzigt ze met de GUID, niet met het ID",
    type: "string",
  })
  GUID: string;
  @ApiProperty({
    description: "Datum van de daginfo",
    type: "string",
    format: "date-time",
  })
  DATUM: Date;
  @ApiProperty({
    description: "Referentie naar het vliegveld in de type tabel",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  VELD_ID: number | null;
  @ApiProperty({
    description: "Referentie naar de baan in de type tabel",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  BAAN_ID: number | null;
  @ApiProperty({
    description: "Referentie naar de startmethode in de type tabel",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  STARTMETHODE_ID: number | null;
  @ApiProperty({
    description:
      "Referentie naar het vliegveld in de type tabel, bijv voor (buitenland)kamp",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  VELD_ID2: number | null;
  @ApiProperty({
    description: "Referentie naar de baan in de type tabel",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  BAAN_ID2: number | null;
  @ApiProperty({
    description: "Referentie naar de startmethode in de type tabel",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  STARTMETHODE_ID2: number | null;
  @ApiProperty({
    description: "Zijn er bijzondere gebeurtenissen geweest deze dag",
    type: "string",
    nullable: true,
  })
  INCIDENTEN: string | null;
  @ApiProperty({
    description: "Beschrijving van het vliegbedrijf deze dag",
    type: "string",
    nullable: true,
  })
  VLIEGBEDRIJF: string | null;
  @ApiProperty({
    description: "Weersomstandigheden deze dag",
    type: "string",
    nullable: true,
  })
  METEO: string | null;
  @ApiProperty({
    description: "Beschrijven wie aanwezig was voor alle diensten",
    type: "string",
    nullable: true,
  })
  DIENSTEN: string | null;
  @ApiProperty({
    description: "Overige bijzonderheden en opmerkingen deze dag",
    type: "string",
    nullable: true,
  })
  VERSLAG: string | null;
  @ApiProperty({
    description: "Opmerkingen over het grondmaterieel deze dag",
    type: "string",
    nullable: true,
  })
  ROLLENDMATERIEEL: string | null;
  @ApiProperty({
    description: "Opmerkingen over het vliegmaterieel deze dag",
    type: "string",
    nullable: true,
  })
  VLIEGENDMATERIEEL: string | null;
  @ApiProperty({
    description: "Is het een DDWV bedrijf op het primaire veld",
    type: "boolean",
  })
  DDWV: boolean;
  @ApiProperty({
    description: "Is het een clubbedrijf op het primaire veld",
    type: "boolean",
  })
  CLUB_BEDRIJF: boolean;
  @ApiProperty({
    description: "Is het record gemarkeerd als verwijderd",
    type: "boolean",
  })
  VERWIJDERD: boolean;
  @ApiProperty({
    description: "Tijdstempel met de laatste wijziging van het record",
    type: "string",
    format: "date-time",
  })
  LAATSTE_AANPASSING: Date;
}
