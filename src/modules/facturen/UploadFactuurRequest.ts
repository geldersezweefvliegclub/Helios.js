import {ApiProperty} from "@nestjs/swagger";
import {IsUUID} from "class-validator";

// zie UploadFactuur() in class.Facturen.inc.php
export class UploadFactuurRequest
{
   @IsUUID()
   @ApiProperty({name: 'GUID', required: true, type: String, description: 'GUID van de factuur waarvoor de factuurgegevens op de MQTT bus gepubliceerd worden'})
   public GUID: string;

   // intern: het ID na het omzetten van GUID door de controller (geen decorator: van buiten niet toegestaan)
   public ID?: number;
}
