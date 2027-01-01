import {ApiProperty, OmitType} from "@nestjs/swagger";
import {OperVliegtuigBerichtDto} from "../../generated/nestjs-dto/operVliegtuigBericht.dto";

// CHAT_BERICHT_JSON kan groot zijn en zit daarom niet in de lijst, wel in GetObject
export class GetObjectsOperVliegtuigBerichtenResponse extends OmitType(OperVliegtuigBerichtDto, ['CHAT_BERICHT_JSON'] as const)
{
   @ApiProperty({
      type: String,
      required: true,
      description: 'Registratie & callsign van het vliegtuig',
   })
   REG_CALL: string

   @ApiProperty({
      type: String,
      required: true,
      nullable: true,
      description: 'Naam van het lid dat het bericht geplaatst heeft',
   })
   GEPLAATST_DOOR: string | null

   @ApiProperty({
      type: String,
      required: true,
      nullable: true,
      description: 'Titel van de melding in het journaal',
   })
   JOURNAAL_TITEL: string | null
}
