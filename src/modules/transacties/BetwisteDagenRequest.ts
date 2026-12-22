import {IsInt} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";
import {OptionalNumberTransform} from "../../core/helpers/Transformers";

export class BetwisteDagenRequest
{
   @IsInt()
   @OptionalNumberTransform()
   @ApiProperty(
      {
         required: true,
         description: 'Jaar waarin gezocht wordt naar vliegdagen met betwiste transacties',
         type: Number
      })
   JAAR: number;
}
