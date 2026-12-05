import {GetObjectsDateRequest} from "../../core/DTO/IHeliosFilter";
import {OptionalNumberTransform, CSVStringTransform} from "../../core/helpers/Transformers";
import {ApiProperty} from "@nestjs/swagger";
import {IsOptional, IsUUID} from "class-validator";

export class GetObjectsOperFacturenRequest extends GetObjectsDateRequest
{
   // specifieke velden voor GetObjects
   @IsOptional()
   @OptionalNumberTransform()
   @ApiProperty(
      {
         required: false,
         description: 'Enkel facturen van dit jaar (of zonder jaar)',
         type: Number
      })
   public JAAR?: number;

   @IsOptional()
   @CSVStringTransform()
   @IsUUID(undefined, {each: true})
   @ApiProperty({name: 'LID_GUID', required: false, type: String, description: 'CSV lijst van LID_GUIDs'})
   public LID_GUID?: string[];

   // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public LID_ID?: number[];

   @IsOptional()
   @ApiProperty(
      {
         required: false,
         description: 'Zoek in de velden NAAM, FACTUUR_NUMMER, OMSCHRIJVING, LIDNR',
         type: String
      })
   public SELECTIE?: string;
}

