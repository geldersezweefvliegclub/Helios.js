import {GetObjectsDateRequest } from "../../core/DTO/IHeliosFilter";
import {CSVStringTransform, CSVTransform, OptionalBooleanTransform, OptionalNumberTransform} from "../../core/helpers/Transformers";
import {ApiProperty} from "@nestjs/swagger";
import {IsOptional, IsInt, IsUUID} from "class-validator";

export class GetObjectsOperAanwezigLedenRequest extends GetObjectsDateRequest
{
   // specifieke velden voor GetObjects
   @IsOptional()
   @CSVStringTransform()
   @IsUUID(undefined, {each: true})
   @ApiProperty({name: 'LID_GUID', required: false, type: String, description: 'Alleen de aanmeldingen van deze leden, CSV lijst van GUIDs'})
   public LID_GUID?: string[];

   // intern: de IDs na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public LID_ID?: number[];

   @IsOptional()
   @ApiProperty(
      {
         required: false,
         description: 'Zoek in de naam van het lid',
         type: String
      })
   public SELECTIE?: string;

   @IsOptional()
   @CSVTransform()
   @IsInt({each: true})
   @ApiProperty(
      {
         required: false,
         description: 'CSV lijst van IDs van lidtypes (601,602)',
         type: String
      })
   public TYPES?: number[];

   @IsOptional()
   @OptionalBooleanTransform()
   @ApiProperty(
      {
         required: false,
         description: 'Als "true", dan worden alleen leden opgehaald die nog niet vertrokken zijn',
         type: "boolean"
      })
   public NIET_VERTROKKEN?: boolean;

   @IsOptional()
   @OptionalNumberTransform()
   @ApiProperty(
      {
         required: false,
         description: 'Enkel aanmeldingen op dit vliegveld (VELD_ID)',
         type: Number
      })
   public VLIEGVELD?: number;
}
