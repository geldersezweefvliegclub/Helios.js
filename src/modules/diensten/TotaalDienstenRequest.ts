import {IsInt, IsOptional, IsUUID} from "class-validator";
import {Type} from "class-transformer";
import {ApiProperty} from "@nestjs/swagger";

// DTO voor Diensten/TotaalDiensten, zie TotaalDiensten() in class.Diensten.inc.php
export class TotaalDienstenRequest {
   @Type(() => Number)
   @IsInt()
   @ApiProperty({
      name: 'JAAR',
      required: true,
      type: Number,
      description: 'Jaartal waarover de diensten geteld worden'
   })
   JAAR: number;

   @IsOptional()
   @IsUUID()
   @ApiProperty({name: 'LID_GUID', required: false, type: String, description: 'Beperk de telling tot een specifiek lid'})
   public LID_GUID?: string;

   // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public LID_ID?: number;
}
