import {ApiProperty} from "@nestjs/swagger";
import {IsNotEmpty, IsOptional, IsString, IsUUID} from "class-validator";

// body voor AanwezigLeden/Afmelden - het lid moet al aangemeld zijn, anders volgt een 409
export class AfmeldenRequest
{
   @IsOptional()
   @IsUUID()
   @ApiProperty({name: 'GUID', required: false, type: String, description: 'GUID van de aanmelding, indien bekend'})
   public GUID?: string;

   // intern: het ID na het omzetten van GUID door de controller (geen decorator: van buiten niet toegestaan)
   public ID?: number;

   @ApiProperty({name: 'LID_GUID', type: String, description: "GUID van het lid dat zich afmeldt"})
   @IsNotEmpty()
   @IsUUID()
   public LID_GUID: string;

   // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public LID_ID?: number;

   @ApiProperty({type: "string", format: "date-time", required: false, nullable: true})
   @IsOptional()
   @IsString()
   VERTREK?: Date | string | null;
}
