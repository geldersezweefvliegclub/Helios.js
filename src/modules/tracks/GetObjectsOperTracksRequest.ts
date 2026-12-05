import {GetObjectsRequest} from "../../core/DTO/IHeliosFilter";
import {IsOptional, IsUUID} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";

export class GetObjectsOperTracksRequest extends GetObjectsRequest {
    // specifieke velden voor GetObjects
    @IsOptional()
    @IsUUID()
    @ApiProperty({name: 'LID_GUID', required: false, type: String, description: 'Opvragen tracks van een specifiek lid'})
    public LID_GUID?: string;

    // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
    public LID_ID?: number;

    @IsOptional()
    @IsUUID()
    @ApiProperty({name: 'INSTRUCTEUR_GUID', required: false, type: String, description: 'Opvragen tracks van een specifieke instructeur'})
    public INSTRUCTEUR_GUID?: string;

    // intern: het ID na het omzetten van INSTRUCTEUR_GUID door de controller (geen decorator: van buiten niet toegestaan)
    public INSTRUCTEUR_ID?: number;
}