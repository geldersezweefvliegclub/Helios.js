import {ApiProperty, ApiTags} from "@nestjs/swagger";

// De status van een applicatie, opgebouwd uit de laatste heartbeat die de applicatie op MQTT verstuurd heeft
@ApiTags('SysteemStatus')
export class GetSystemStatusResponse
{
   @ApiProperty({type: String, description: 'Naam van de applicatie die de heartbeat verstuurt'})
   NAAM: string;

   @ApiProperty({type: Boolean, description: 'Is de status goed? Onwaar als de applicatie dat meldt, of als de laatste heartbeat te oud is'})
   STATUS_GOED: boolean;

   @ApiProperty({type: String, description: 'JSON met LAATSTE_HEARTBEAT, eventueel een MELDING en de details uit de heartbeat'})
   DETAILS: string;
}
