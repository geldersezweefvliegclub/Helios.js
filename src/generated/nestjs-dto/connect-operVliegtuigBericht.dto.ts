import { ApiProperty } from "@nestjs/swagger";
import { IsInt, IsOptional, IsString } from "class-validator";

export class ConnectOperVliegtuigBerichtDto {
  @ApiProperty({
    description: "Het unieke ID van het bericht",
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
      "Unieke verwijzing naar het originele bericht, bijvoorbeeld de naam in Google Chat (spaces/.../messages/...) of de URL",
    maxLength: 255,
    type: "string",
    required: false,
  })
  @IsOptional()
  @IsString()
  EXT_REF?: string;
}
