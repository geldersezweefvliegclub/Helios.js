import { ApiProperty } from "@nestjs/swagger";

export class OperDagRapportDto {
  @ApiProperty({
    description: "Het unieke ID van een dagrapport",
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
    description: "Datum van het dagrapport",
    type: "string",
    format: "date-time",
  })
  DATUM: Date;
  @ApiProperty({
    description:
      "Referentie naar het vliegveld in de type tabel. Verplicht bij het aanmaken van een nieuw dagrapport, optioneel bij het bijwerken van een bestaand record.",
    type: "integer",
    format: "int32",
  })
  VELD_ID: number;
  @ApiProperty({
    description:
      "Verwijzing naar het lid ID van degene die het rapport heeft ingevoerd, link naar de leden tabel. Wordt bij het aanmaken altijd server-side gezet op de ingelogde gebruiker en kan niet door de client opgegeven of gewijzigd worden (alleen-lezen veld, niet aanwezig in de create/update request body).",
    type: "integer",
    format: "int32",
  })
  INGEVOERD_ID: number;
  @ApiProperty({
    description: "Beschrijving van de incidenten",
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
    description: "Weersinformatie",
    type: "string",
    nullable: true,
  })
  METEO: string | null;
  @ApiProperty({
    description:
      "Diegene die dienst hebben gedaan, startleider, DDI, lierist etc",
    type: "string",
    nullable: true,
  })
  DIENSTEN: string | null;
  @ApiProperty({
    description: "Algemeen verslag van het vliegbedrijf",
    type: "string",
    nullable: true,
  })
  VERSLAG: string | null;
  @ApiProperty({
    description: "Bijzonderheden over rollend materieel",
    type: "string",
    nullable: true,
  })
  ROLLENDMATERIEEL: string | null;
  @ApiProperty({
    description: "Bijzonderheden over de ingezette vliegtuigen",
    type: "string",
    nullable: true,
  })
  VLIEGENDMATERIEEL: string | null;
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
