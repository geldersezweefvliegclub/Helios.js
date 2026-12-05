import {ApiProperty} from "@nestjs/swagger";
import {IsInt, IsNotEmpty, IsOptional, IsString, IsUUID} from "class-validator";

// body voor AanwezigLeden/Afmelden - het lid moet al aangemeld zijn, anders volgt een 409
export class AfmeldenRequest
{
   @IsOptional()
   @IsUUID()
   @ApiProperty({name: 'GUID', required: false, type: String, description: 'GUID van de aanmelding, indien bekend'})
   public GUID?: string;

   // intern: het ID na het omzetten van GUID door de controller (geen decorator: van buiten niet toegestaan)
   public ID?: number;

   @ApiProperty({type: "integer", format: "int32", description: "Lid dat zich afmeldt"})
   @IsNotEmpty()
   @IsInt()
   LID_ID: number;

   @ApiProperty({type: "string", format: "date-time", required: false, nullable: true})
   @IsOptional()
   @IsString()
   VERTREK?: Date | string | null;
}
