import {GetObjectsDateRequest} from "../../core/DTO/IHeliosFilter";
import {IsDate, IsOptional, IsUUID} from "class-validator";
import {OptionalDateTransform} from "../../core/helpers/Transformers";
import {ApiProperty} from "@nestjs/swagger";


export class GetObjectsOperTransactiesRequest extends GetObjectsDateRequest
{
   // specifieke velden voor GetObjects
    @IsOptional()
    @IsUUID()
    @ApiProperty({name: 'LID_GUID', required: false, type: String, description: 'Opvragen documenten van een specifiek lid'})
    public LID_GUID?: string;

    // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
    public LID_ID?: number;

    @IsOptional()
    @ApiProperty(
        {
            required: false,
            description: 'Referentie naar een extern systeem, bijv Mollie of e-boekhouden',
            type: String
        })
    EXT_REF?: string;

    @IsOptional()
    @IsDate()
    @OptionalDateTransform()
    @ApiProperty(
        {
            required: false,
            description: 'Enkel transacties van deze vliegdag (DDWV)',
            type: Date
        })
    VLIEGDAG?: Date;
}

