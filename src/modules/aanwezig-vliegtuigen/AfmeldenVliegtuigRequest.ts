import {ApiProperty} from "@nestjs/swagger";
import {IsNotEmpty, IsOptional, IsString, IsUUID} from "class-validator";

// body voor AanwezigVliegtuigen/Afmelden - het vliegtuig moet al aangemeld zijn, anders volgt een 409,
// zie AanwezigVliegtuigen.Afmelden() in de PHP implementatie
export class AfmeldenVliegtuigRequest
{
   @IsOptional()
   @IsUUID()
   @ApiProperty({name: 'GUID', required: false, type: String, description: 'GUID van de aanmelding, indien bekend'})
   public GUID?: string;

   // intern: het ID na het omzetten van GUID door de controller (geen decorator: van buiten niet toegestaan)
   public ID?: number;

   @ApiProperty({name: 'VLIEGTUIG_GUID', type: String, description: "GUID van het vliegtuig dat wordt afgemeld"})
   @IsNotEmpty()
   @IsUUID()
   public VLIEGTUIG_GUID: string;

   // intern: het ID na het omzetten van VLIEGTUIG_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public VLIEGTUIG_ID?: number;

   @ApiProperty({type: "string", format: "date-time", required: false, nullable: true})
   @IsOptional()
   @IsString()
   VERTREK?: Date | string | null;
}
