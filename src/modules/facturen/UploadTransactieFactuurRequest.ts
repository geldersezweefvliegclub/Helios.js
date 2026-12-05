import {ApiProperty} from "@nestjs/swagger";
import {IsDate, IsUUID} from "class-validator";
import {OptionalDateTransform} from "../../core/helpers/Transformers";

// zie uploadTransactieFactuur() in class.Facturen.inc.php
export class UploadTransactieFactuurRequest
{
   @IsUUID()
   @ApiProperty(
      {
         required: true,
         description: 'GUID van de vlieger waarvan de DDWV-transacties gefactureerd worden',
         type: String
      })
   public LID_GUID: string;

   // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public LID_ID?: number;

   @IsDate()
   @OptionalDateTransform()
   @ApiProperty(
      {
         required: true,
         description: 'Vliegdag waarvoor de DDWV-transacties gefactureerd worden',
         type: Date
      })
   DATUM: Date;
}
