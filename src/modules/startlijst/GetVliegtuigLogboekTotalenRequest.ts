import {IsInt, IsOptional, IsString, IsUUID} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";
import {OptionalNumberTransform} from "../../core/helpers/Transformers";

// query parameters voor Startlijst.GetVliegtuigLogboekTotalen, zie class.Startlijst.inc.php
// GetVliegtuigLogboekTotalen() - dit endpoint kent geen MAX/START/SORT (PHP wijst die af als onjuiste
// parameter), daarom géén GetObjectsRequest/GetObjectsDateRequest basisklasse
export class GetVliegtuigLogboekTotalenRequest
{
   @IsOptional()
   @IsString()
   @ApiProperty(
      {
         name: 'HASH',
         description: 'HASH van laatste aanroep. Bij ongewijzigde data volgt HTTP status code 304',
         required: false,
         type: String
      })
   public HASH?: string;

   @IsOptional()
   @OptionalNumberTransform()
   @IsInt()
   @ApiProperty(
      {
         name: 'JAAR',
         description: 'Jaar waarvoor de totalen opgehaald worden. Standaard het huidige jaar',
         required: false,
         type: Number
      })
   public JAAR?: number;

   @IsOptional()
   @IsUUID()
   @ApiProperty({name: 'GUID', required: false, type: String, description: 'Logboek-totalen voor specifiek vliegtuig, GUID is database GUID van het vliegtuig'})
   public GUID?: string;

   // intern: het ID na het omzetten van GUID door de controller (geen decorator: van buiten niet toegestaan)
   public ID?: number;
}
