import {GetObjectsDateRequest} from "../../core/DTO/IHeliosFilter";
import {IsOptional, IsUUID} from "class-validator";
import {OptionalBooleanTransform} from "../../core/helpers/Transformers";
import {ApiProperty} from "@nestjs/swagger";


export class GetObjectsOperDienstenRequest extends GetObjectsDateRequest
{
   // specifieke velden voor GetObjects
    @IsOptional()
    @IsUUID()
    @ApiProperty({name: 'LID_GUID', required: false, type: String, description: 'Opvragen documenten van een specifiek lid'})
    public LID_GUID?: string;

    // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
    public LID_ID?: number;

    @IsOptional()
    @OptionalBooleanTransform()
    @ApiProperty(
        {
            required: false,
            description: 'Als "true", dan enkel diensten waarbij het lid aanwezig was',
            type: "boolean"
        })
    AANWEZIG?: boolean;

    @IsOptional()
    @OptionalBooleanTransform()
    @ApiProperty(
        {
            required: false,
            description: 'Als "true", dan enkel diensten waarbij het lid afwezig was',
            type: "boolean"
        })
    AFWEZIG?: boolean;
}

