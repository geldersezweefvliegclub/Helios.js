import {GetObjectsDateRequest} from "../../core/DTO/IHeliosFilter";
import {IsOptional, IsUUID} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";

export class GetObjectsOperReserveringRequest extends GetObjectsDateRequest {
    // specifieke velden voor GetObjects, zie route.Reservering.php / class.Reservering.inc.php
    @IsOptional()
    @IsUUID()
    @ApiProperty({name: 'LID_GUID', required: false, type: String, description: 'Opvragen reserveringen van een specifiek lid'})
    public LID_GUID?: string;

    // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
    public LID_ID?: number;

    @IsOptional()
    @IsUUID()
    @ApiProperty({name: 'VLIEGTUIG_GUID', required: false, type: String, description: 'Opvragen reserveringen van een specifiek vliegtuig'})
    public VLIEGTUIG_GUID?: string;

    // intern: het ID na het omzetten van VLIEGTUIG_GUID door de controller (geen decorator: van buiten niet toegestaan)
    public VLIEGTUIG_ID?: number;
}