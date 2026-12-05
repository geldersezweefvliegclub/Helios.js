import {GetObjectsDateRequest} from "../../core/DTO/IHeliosFilter";
import {IsOptional, IsUUID} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";
import {OptionalNumberTransform} from "../../core/helpers/Transformers";

export class GetObjectsAuditRequest extends GetObjectsDateRequest
{
   // hier komen de specifieke velden voor GetObjects

   @IsOptional()
   @IsUUID()
   @ApiProperty({name: 'LID_GUID', required: false, type: String, description: 'Lid dat behoort bij audit record'})
   public LID_GUID?: string;

   // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public LID_ID?: number;

   @IsOptional()
   @ApiProperty(
      {
         required: false,
         description: 'Zoek in de velden NAAM, TABEL_NAAM, ACTIE, VOOR, DATA, RESULTAAT',
         type: String
      })
   SELECTIE?: string;

   @IsOptional()
   @OptionalNumberTransform()
   @ApiProperty(
      {
         required: false,
         description: 'Eerste ID van de op te halen records',
         type: Number
      })
   public BEGIN_ID?: number;

   @IsOptional()
   @OptionalNumberTransform()
   @ApiProperty(
      {
         required: false,
         description: 'Laatste ID van de op te halen records',
         type: Number
      })
   public EIND_ID?: number;

   @IsOptional()
   @ApiProperty(
      {
         required: false,
         description: 'Alleen audit records van deze tabel (TABEL_NAAM, bv. JournaalService)',
         type: String
      })
   TABEL?: string;
}