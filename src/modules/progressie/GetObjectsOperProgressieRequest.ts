import {GetObjectsRequest} from "../../core/DTO/IHeliosFilter";
import {IsOptional, IsUUID, IsInt} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";
import {CSVTransform} from "../../core/helpers/Transformers";

export class GetObjectsOperProgressieRequest extends GetObjectsRequest {
    // specifieke velden voor GetObjects, zie route.Progressie.php / class.Progressie.inc.php GetObjects()
    @IsOptional()
    @IsUUID()
    @ApiProperty({name: 'LID_GUID', required: false, type: String, description: 'Opvragen progressie van een specifiek lid'})
    public LID_GUID?: string;

    // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
    public LID_ID?: number;

    @IsOptional()
    @IsUUID()
    @ApiProperty({name: 'INSTRUCTEUR_GUID', required: false, type: String, description: 'Opvragen progressie afgetekend door een specifieke instructeur'})
    public INSTRUCTEUR_GUID?: string;

    // intern: het ID na het omzetten van INSTRUCTEUR_GUID door de controller (geen decorator: van buiten niet toegestaan)
    public INSTRUCTEUR_ID?: number;

    @IsOptional()
    @CSVTransform()
    @IsInt({each: true})
    @ApiProperty(
        {
            name: 'IN',
            description: 'CSV lijst van competentie IDs om progressie van op te halen',
            required: false,
            type: String
        })
    public IN?: number[];
}
