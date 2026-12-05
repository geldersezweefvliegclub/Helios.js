import { ApiProperty } from "@nestjs/swagger";

export class OperJournaalDto {
  @ApiProperty({
    description: "Het unieke ID van het journaal",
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
    description: "Datum van het journaal",
    type: "string",
    format: "date-time",
  })
  DATUM: Date;
  @ApiProperty({
    description: "Referentie naar het vliegtuig",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  VLIEGTUIG_ID: number | null;
  @ApiProperty({
    description: "Referentie naar het rollend materieel (als type)",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  ROLLEND_ID: number | null;
  @ApiProperty({
    description: "Titel van het journaal",
    type: "string",
    nullable: true,
  })
  TITEL: string | null;
  @ApiProperty({
    description: "Beschrijving van het journaal",
    type: "string",
    nullable: true,
  })
  OMSCHRIJVING: string | null;
  @ApiProperty({
    description: "Referentie naar de categorie defect, observatie, klacht",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  CATEGORIE_ID: number | null;
  @ApiProperty({
    description:
      "Referentie naar de status (type tabel), standaard JournaalStatus.Gemeld als niet meegegeven",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  STATUS_ID: number | null;
  @ApiProperty({
    description: "Referentie naar de melder die journaal heeft aangemaakt",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  MELDER_ID: number | null;
  @ApiProperty({
    description: "Referentie naar de technicus die journaal moet opvolgen",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  TECHNICUS_ID: number | null;
  @ApiProperty({
    description: "Referentie naar wie het heeft afgetekend",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  AFGETEKEND_ID: number | null;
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
