import {Transform} from "class-transformer";
import {IsDate, IsOptional, IsUUID} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";

/**
 * DTO class voor het opvragen van een ENKEL OperDagInfo.prisma object
 */
export class GetObjectOperDagInfoRequest {
    @IsOptional()
    @IsUUID()
    @ApiProperty({name: "GUID", required: false, type: String, description: 'GUID van de dag info (of DATUM)'})
    GUID?: string;

    @Transform(({value}) => new Date(value))
    @IsDate()
    @IsOptional()
    @ApiProperty(
        {
            name: 'DATUM',
            required: false,
            type: Date
        })
    public DATUM: Date;
}
