import {ApiProperty} from "@nestjs/swagger";
import {IsInt, IsString, IsUUID} from "class-validator";

// zie UploadAvatar() in class.Leden.inc.php
export class UploadAvatarRequest
{
   // als multipart/form-data veld komt ID binnen als tekst, omzetten naar een getal voor @IsInt()
   @IsUUID()
   @ApiProperty({name: 'GUID', required: true, type: String, description: 'GUID van het lid waarvan de avatar wordt geupload'})
   public GUID: string;

   // intern: het ID na het omzetten van GUID door de controller (geen decorator: van buiten niet toegestaan)
   public ID?: number;

   @IsString()
   @ApiProperty(
      {
         required: true,
         description: 'Afbeelding als data-URI (data:image/jpeg;base64,... / png / gif)',
         type: String
      })
   FILE: string;
}
