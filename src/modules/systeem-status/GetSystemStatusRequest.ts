import {IsOptional, IsString} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";

export class GetSystemStatusRequest
{
   @IsOptional()
   @IsString()
   @ApiProperty({
      name: 'HASH',
      description: 'Hash van de data. Als de hash hetzelfde is als de hash van de data, dan komt HTTP 304 terug.',
      required: false,
      type: String
   })
   public HASH?: string;
}
