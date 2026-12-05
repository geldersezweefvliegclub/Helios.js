import {GetObjectsDateRequest} from "../../core/DTO/IHeliosFilter";
import {IsInt, IsOptional, IsUUID} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";
import {OptionalNumberTransform} from "../../core/helpers/Transformers";

// query parameters voor Startlijst.GetLogboek, zie class.Startlijst.inc.php GetLogboek()
export class GetLogboekRequest extends GetObjectsDateRequest
{
   @IsOptional()
   @IsUUID()
   @ApiProperty({name: 'LID_GUID', required: false, type: String, description: 'Logboek van een specifiek lid, als vlieger of als inzittende. Standaard het ingelogde lid'})
   public LID_GUID?: string;

   // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public LID_ID?: number;

   @IsOptional()
   @IsUUID()
   @ApiProperty({name: 'VLIEGTUIG_GUID', required: false, type: String, description: 'Logboek beperken tot een specifiek vliegtuig'})
   public VLIEGTUIG_GUID?: string;

   // intern: het ID na het omzetten van VLIEGTUIG_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public VLIEGTUIG_ID?: number;

   @IsOptional()
   @OptionalNumberTransform()
   @IsInt()
   @ApiProperty(
      {
         name: 'JAAR',
         description: 'Alle vluchten van het opgegeven jaar',
         required: false,
         type: Number
      })
   public JAAR?: number;
}
