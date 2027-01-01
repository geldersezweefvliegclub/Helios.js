import { ApiProperty } from "@nestjs/swagger";

export class OperVliegtuigBerichtDto {
  @ApiProperty({
    description: "Het unieke ID van het bericht",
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
    description: "Referentie naar het vliegtuig waar het bericht over gaat",
    type: "integer",
    format: "int32",
  })
  VLIEGTUIG_ID: number;
  @ApiProperty({
    description: "Datum en tijd waarop het bericht in Google Chat geplaatst is",
    type: "string",
    format: "date-time",
  })
  DATUM: Date;
  @ApiProperty({
    description:
      "De tekst van het bericht. Leeg als het bericht alleen een bijlage heeft",
    type: "string",
    nullable: true,
  })
  BERICHT: string | null;
  @ApiProperty({
    description:
      "Referentie naar het lid dat het bericht geplaatst heeft. Leeg als de afzender niet in de ledenlijst staat",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  GEPLAATST_DOOR_ID: number | null;
  @ApiProperty({
    description:
      "Referentie naar de melding in het journaal waar het bericht bij hoort",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  JOURNAAL_ID: number | null;
  @ApiProperty({
    description:
      "Unieke verwijzing naar het originele bericht, bijvoorbeeld de naam in Google Chat (spaces/.../messages/...) of de URL",
    maxLength: 255,
    type: "string",
  })
  EXT_REF: string;
  @ApiProperty({
    description:
      "De thread (het gesprek) in Google Chat waar het bericht in staat (spaces/.../threads/...)",
    maxLength: 255,
    type: "string",
    nullable: true,
  })
  THREAD: string | null;
  @ApiProperty({
    description:
      "Alle gegevens van het bericht zoals Google Chat ze levert, als JSON tekst",
    type: "string",
    nullable: true,
  })
  CHAT_BERICHT_JSON: string | null;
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
