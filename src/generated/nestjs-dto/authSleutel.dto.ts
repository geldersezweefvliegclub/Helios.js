import { ApiProperty } from "@nestjs/swagger";

export class AuthSleutelDto {
  @ApiProperty({
    description:
      "De primary ID van de sleutel, andere objecten refereren naar dit ID",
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
    description: "Het systeem account dat met deze sleutel inlogt",
    type: "integer",
    format: "int32",
  })
  LID_ID: number;
  @ApiProperty({
    description:
      "Kenmerk van de sleutel: sha256 (hex) van de publieke sleutel (SPKI DER). Staat als kid in de verklaring",
    type: "string",
  })
  KID: string;
  @ApiProperty({
    description:
      "De publieke sleutel (Ed25519, PEM). De privésleutel staat alleen bij de koppeling",
    type: "string",
  })
  PUBLIEKE_SLEUTEL: string;
  @ApiProperty({
    description: "Vrije omschrijving, bijv. op welke server de sleutel staat",
    type: "string",
    nullable: true,
  })
  OMSCHRIJVING: string | null;
  @ApiProperty({
    description:
      "Tijdstip waarop er voor het laatst met deze sleutel ingelogd is",
    type: "string",
    format: "date-time",
    nullable: true,
  })
  LAATST_GEBRUIKT: Date | null;
  @ApiProperty({
    description: "Is de sleutel ingetrokken",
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
