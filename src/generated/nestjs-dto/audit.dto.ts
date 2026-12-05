import { ApiProperty } from "@nestjs/swagger";

export class AuditDto {
  @ApiProperty({
    description: "De primary ID van de audit tabel",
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
    description: "De datum van de audit",
    type: "string",
    format: "date-time",
  })
  DATUM: Date;
  @ApiProperty({
    description: "Lid dat de wijziging heeft gedaan",
    type: "integer",
    format: "int32",
  })
  LID_ID: number;
  @ApiProperty({
    description: "De database tabel waar de wijziging is gedaan",
    type: "string",
    nullable: true,
  })
  TABEL: string | null;
  @ApiProperty({
    description: "De naam van de tabel waar de wijziging is gedaan",
    type: "string",
    nullable: true,
  })
  TABEL_NAAM: string | null;
  @ApiProperty({
    description: "De actie die is uitgevoerd",
    type: "string",
    nullable: true,
  })
  ACTIE: string | null;
  @ApiProperty({
    description: "Het object ID waar de wijziging is gedaan",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  OBJECT_ID: number | null;
  @ApiProperty({
    description: "De data voordat de wijziging is gedaan",
    type: "string",
    nullable: true,
  })
  VOOR: string | null;
  @ApiProperty({
    description: "De data die ten grondslag ligt aan de wijziging",
    type: "string",
    nullable: true,
  })
  DATA: string | null;
  @ApiProperty({
    description: "Het resultaat van de wijziging",
    type: "string",
    nullable: true,
  })
  RESULTAAT: string | null;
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
