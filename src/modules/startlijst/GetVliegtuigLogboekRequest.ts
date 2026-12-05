import {GetObjectsDateRequest} from "../../core/DTO/IHeliosFilter";
import {IsOptional, IsUUID} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";

// query parameters voor Startlijst.GetVliegtuigLogboek, zie class.Startlijst.inc.php GetVliegtuigLogboek()
export class GetVliegtuigLogboekRequest extends GetObjectsDateRequest
{
   // overschrijft de generieke ID (van GetObjectsRequest, bedoeld om op het eigen record-ID te filteren) -
   // voor dit endpoint is ID het vliegtuig ID, exact zoals in de PHP implementatie
   @IsOptional()
   @IsUUID()
   @ApiProperty({name: 'GUID', required: false, type: String, description: 'Logboek voor specifiek vliegtuig, GUID is database GUID van het vliegtuig'})
   public GUID?: string;

   // intern: het ID na het omzetten van GUID door de controller (geen decorator: van buiten niet toegestaan)
   public ID?: number;
}
