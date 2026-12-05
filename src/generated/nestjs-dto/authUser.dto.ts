import { ApiProperty } from "@nestjs/swagger";

export class AuthUserDto {
  @ApiProperty({
    description:
      "De primary ID van de gebruiker, andere objecten refereren naar dit ID",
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
    description: "Verwijzing naar het lid",
    type: "integer",
    format: "int32",
  })
  LID_ID: number;
  @ApiProperty({
    description:
      "Unieke ID (jti) van het refresh token, één record per ingelogd apparaat",
    type: "string",
  })
  TOKEN_ID: string;
  @ApiProperty({
    description: "Hash van het refresh token om ingelogd te blijven",
    type: "string",
  })
  REFRESH_TOKEN: string;
  @ApiProperty({
    description: "Tijdstip waarop het refresh token verloopt",
    type: "string",
    format: "date-time",
  })
  VERLOOPT: Date;
  @ApiProperty({
    description: "Tijdstempel met de laatste wijziging van het record",
    type: "string",
    format: "date-time",
  })
  LAATSTE_AANPASSING: Date;
}
