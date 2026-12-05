import {GetObjectsRequest} from "../../core/DTO/IHeliosFilter";
import {IsOptional, IsUUID, IsInt} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";
import {CSVTransform, CSVStringTransform} from "../../core/helpers/Transformers";

export class GetObjectsHeliosDocumentenRequest extends GetObjectsRequest {
    // hier komen de specifieke velden voor GetObjects
    @IsOptional()
    @CSVStringTransform()
    @IsUUID(undefined, {each: true})
    @ApiProperty({name: 'LID_GUID', required: false, type: String, description: 'CSV lijst van lid GUIDs om documenten van op te halen. Niet meegeven filtert op documenten zonder gekoppeld lid'})
    public LID_GUID?: string[];

    // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
    public LID_ID?: number[];

    @IsOptional()
    @CSVTransform()
    @IsInt({each: true})
    @ApiProperty(
        {
            required: false,
            description: 'CSV lijst van groep IDs om documenten uit op te halen',
            type: String
        })
    GROEPEN?: number[];
}

