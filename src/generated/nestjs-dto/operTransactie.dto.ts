import { Prisma } from "@prisma/client";
import { ApiProperty } from "@nestjs/swagger";

export class OperTransactieDto {
  @ApiProperty({
    description: "Het unieke ID van de transactie",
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
    description: "Datum van aanmaken van de transactie",
    type: "string",
    format: "date-time",
  })
  DATUM: Date;
  @ApiProperty({
    description:
      "Transactie heeft betrekking op een DDWV vliegdag, dit is de datum van de vliegdag",
    type: "string",
    format: "date-time",
    nullable: true,
  })
  VLIEGDAG: Date | null;
  @ApiProperty({
    description:
      "Verwijzing naar het lid ID van de vlieger, link naar de leden tabel",
    type: "integer",
    format: "int32",
  })
  LID_ID: number;
  @ApiProperty({
    description:
      "Verwijzing naar het lid ID van de persoon die de transactie heeft aangemaakt, link naar de leden tabel",
    type: "integer",
    format: "int32",
  })
  INGEVOERD_ID: number;
  @ApiProperty({
    description:
      "Referentie naar het type van de transactie, link naar type tabel",
    type: "integer",
    format: "int32",
  })
  TYPE_ID: number;
  @ApiProperty({
    description: "Gaat het hier om een DDWV transactie?",
    type: "boolean",
  })
  DDWV: boolean;
  @ApiProperty({
    description: "Het bedrag wat gefactureerd wordt per eenheid",
    type: "string",
    format: "Decimal.js",
    nullable: true,
  })
  BEDRAG: Prisma.Decimal | null;
  @ApiProperty({
    description:
      "De eenheden om te kunnen boeken, bijvoorbeeld aantal lierstarts, of aantal strippen",
    type: "integer",
    format: "int32",
    nullable: true,
  })
  EENHEDEN: number | null;
  @ApiProperty({
    description: "Aantal strippen voordat de transcatie verwerkt is.",
    type: "string",
    format: "Decimal.js",
    nullable: true,
  })
  SALDO_VOOR: Prisma.Decimal | null;
  @ApiProperty({
    description: "Aantal strippen NA de transactie, dus het nieuwe saldo",
    type: "string",
    format: "Decimal.js",
    nullable: true,
  })
  SALDO_NA: Prisma.Decimal | null;
  @ApiProperty({
    description: "Response van een extern systeem bijv Mollie of e-boekhouden",
    type: "string",
    nullable: true,
  })
  REFERENTIE: string | null;
  @ApiProperty({
    description:
      "Referentie naar een extern system, bijv Mollie of e-boekhouden",
    type: "string",
    nullable: true,
  })
  EXT_REF: string | null;
  @ApiProperty({
    description: "Omschrijving van de transactie, komt zo ook op de factuur",
    type: "string",
  })
  OMSCHRIJVING: string;
  @ApiProperty({
    description:
      "Betwist de gebruiker de transactie? DDWV transacties worden automatisch aangemaakt, de gebruiker kan aangeven dat een transactie niet klopt",
    type: "boolean",
  })
  BETWIST: boolean;
  @ApiProperty({
    description: "Toelichting waarom de transactie betwist wordt",
    type: "string",
    nullable: true,
  })
  BEZWAAR: string | null;
  @ApiProperty({
    description:
      "Is de transactie betaald bijv Mollie. Mag alleen gezet worden door een Systeem account (LIDTYPE_ID 613)",
    type: "boolean",
  })
  BETAALD: boolean;
  @ApiProperty({
    description:
      "URL naar de betaalpagina van een extern systeem, bijv Mollie. Mag alleen gezet worden door een Systeem account (LIDTYPE_ID 613)",
    type: "string",
    nullable: true,
  })
  BETAAL_URL: string | null;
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
