import {ApiProperty} from "@nestjs/swagger";
import {IsInt, IsOptional, IsUUID} from "class-validator";
import {OptionalNumberTransform, CSVStringTransform} from "../../core/helpers/Transformers";

export class HeeftCompetentieRequest
{
   @IsInt()
   @OptionalNumberTransform()
   @ApiProperty(
      {
         required: true,
         description: 'Competentie ID waarvoor gecontroleerd wordt welke leden een progressie record hebben',
         type: Number
      })
   COMPETENTIE_ID: number;

   @IsOptional()
   @CSVStringTransform()
   @IsUUID(undefined, {each: true})
   @ApiProperty({name: 'LID_GUID', required: false, type: String, description: 'CSV lijst van lid GUIDs om te controleren - niet meegeven controleert alle leden'})
   public LID_GUID?: string[];

   // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public LID_ID?: number[];
}
