import {GetObjectsDateRequest} from "../../core/DTO/IHeliosFilter";
import {IsInt, IsOptional, IsString, IsUUID} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";
import {OptionalBooleanTransform, OptionalNumberTransform} from "../../core/helpers/Transformers";

export class GetObjectsOperStartlijstRequest extends GetObjectsDateRequest {
    // specifieke velden voor GetObjects, zie route.Startlijst.php / class.Startlijst.inc.php GetObjects()
    @IsOptional()
    @IsUUID()
    @ApiProperty({name: 'LID_GUID', required: false, type: String, description: 'Opvragen vluchten van een specifiek lid, als vlieger of als inzittende'})
    public LID_GUID?: string;

    // intern: het ID na het omzetten van LID_GUID door de controller (geen decorator: van buiten niet toegestaan)
    public LID_ID?: number;

    @IsOptional()
    @IsUUID()
    @ApiProperty({name: 'VLIEGTUIG_GUID', required: false, type: String, description: 'Opvragen vluchten van een specifiek vliegtuig'})
    public VLIEGTUIG_GUID?: string;

    // intern: het ID na het omzetten van VLIEGTUIG_GUID door de controller (geen decorator: van buiten niet toegestaan)
    public VLIEGTUIG_ID?: number;

    @IsOptional()
    @OptionalNumberTransform()
    @IsInt()
    @ApiProperty(
        {
            name: 'STARTMETHODE_ID',
            description: 'Opvragen vluchten met een specifieke startmethode',
            required: false,
            type: Number
        })
    public STARTMETHODE_ID?: number;

    @IsOptional()
    @IsString()
    @ApiProperty(
        {
            name: 'SELECTIE',
            description: 'Zoeken op vlieger-/inzittendenaam of registratie/callsign van het vliegtuig',
            required: false,
            type: String
        })
    public SELECTIE?: string;

    @IsOptional()
    @OptionalBooleanTransform()
    @ApiProperty(
        {
            name: 'OPEN_STARTS',
            description: 'Als "true", dan worden alleen vluchten opgehaald die nog niet geland zijn of geen vlieger hebben',
            required: false,
            type: "boolean"
        })
    public OPEN_STARTS?: boolean;

    @IsOptional()
    @OptionalBooleanTransform()
    @ApiProperty(
        {
            name: 'DDWV',
            description: 'Als "true", dan worden alleen vluchten op DDWV dagen opgehaald',
            required: false,
            type: "boolean"
        })
    public DDWV?: boolean;
}