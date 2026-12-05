import {ApiProperty} from "@nestjs/swagger";
import {IsArray, IsInt, IsUUID} from "class-validator";

// zie AanmakenFacturen() in class.Facturen.inc.php
export class AanmakenFacturenRequest
{
   @IsInt()
   @ApiProperty(
      {
         required: true,
         description: 'Jaar waarvoor de facturen aangemaakt worden',
         type: Number
      })
   JAAR: number;

   @IsArray()
   @IsUUID(undefined, {each: true})
   @ApiProperty(
      {
         required: true,
         description: 'GUIDs van de leden waarvoor een factuur aangemaakt wordt',
         type: [String]
      })
   public LID_GUID: string[];

   // intern: de IDs na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public LID_ID?: number[];
}
