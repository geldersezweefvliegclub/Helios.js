import { ApiProperty } from "@nestjs/swagger";
import { IsInt, IsOptional, IsString } from "class-validator";

export class ConnectAuthSleutelDto {
  @ApiProperty({
    description:
      "De primary ID van de sleutel, andere objecten refereren naar dit ID",
    type: "integer",
    format: "int32",
    required: false,
  })
  @IsOptional()
  @IsInt()
  ID?: number;
  @ApiProperty({
    description:
      "Unieke, niet te raden sleutel van het record (v7 GUID: oplopend, met willekeurig deel). De API vraagt records op en wijzigt ze met de GUID, niet met het ID",
    type: "string",
    required: false,
  })
  @IsOptional()
  @IsString()
  GUID?: string;
  @ApiProperty({
    description:
      "Kenmerk van de sleutel: sha256 (hex) van de publieke sleutel (SPKI DER). Staat als kid in de verklaring",
    type: "string",
    required: false,
  })
  @IsOptional()
  @IsString()
  KID?: string;
}
