import {GetObjectsDateRequest} from "../../core/DTO/IHeliosFilter";
import {CSVStringTransform} from "../../core/helpers/Transformers";
import {ApiProperty} from "@nestjs/swagger";
import {IsOptional, IsString, IsUUID} from "class-validator";

export class GetObjectsOperVliegtuigBerichtenRequest extends GetObjectsDateRequest
{
   // specifieke velden voor GetObjects
   @IsOptional()
   @IsString()
   @ApiProperty(
      {
         required: false,
         description: 'Zoek in de velden BERICHT, GEPLAATST_DOOR, REGISTRATIE, CALLSIGN',
         type: String
      })
   SELECTIE?: string;

   @IsOptional()
   @CSVStringTransform()
   @IsUUID(undefined, {each: true})
   @ApiProperty({name: 'VLIEGTUIG_GUID', required: false, type: String, description: 'Zoek alle berichten op van dit vliegtuig(en). In CSV formaat'})
   public VLIEGTUIG_GUID?: string[];

   // intern: het ID na het omzetten van VLIEGTUIG_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public VLIEGTUIG_ID?: number[];

   @IsOptional()
   @CSVStringTransform()
   @IsUUID(undefined, {each: true})
   @ApiProperty({name: 'GEPLAATST_DOOR_GUID', required: false, type: String, description: 'Zoek alle berichten op die geplaatst zijn door dit lid. In CSV formaat'})
   public GEPLAATST_DOOR_GUID?: string[];

   // intern: het ID na het omzetten van GEPLAATST_DOOR_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public GEPLAATST_DOOR_ID?: number[];

   @IsOptional()
   @CSVStringTransform()
   @IsUUID(undefined, {each: true})
   @ApiProperty({name: 'JOURNAAL_GUID', required: false, type: String, description: 'Zoek alle berichten op bij deze melding(en) in het journaal. In CSV formaat'})
   public JOURNAAL_GUID?: string[];

   // intern: het ID na het omzetten van JOURNAAL_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public JOURNAAL_ID?: number[];

   @IsOptional()
   @IsString()
   @ApiProperty({name: 'THREAD', required: false, type: String, description: 'Zoek alle berichten op uit deze Google Chat thread'})
   public THREAD?: string;

   @IsOptional()
   @IsString()
   @ApiProperty({name: 'EXT_REF', required: false, type: String, description: 'Zoek het bericht op met deze verwijzing naar het originele bericht'})
   public EXT_REF?: string;
}
