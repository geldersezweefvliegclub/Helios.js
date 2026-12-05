import {ApiTags, ApiProperty} from "@nestjs/swagger";
import {OperAanwezigLidDto} from "../../generated/nestjs-dto/operAanwezigLid.dto";

// Een aanmelding met alleen de velden van het lid die Pegasus, helios2email en de Samenvatting gebruiken. De PHP
// view gaf alle velden van het lid mee (adres, telefoon, geboortedatum, ...); die zijn hier bewust weggelaten
@ApiTags('AanwezigLeden')
export class GetObjectsOperAanwezigLedenResponse extends OperAanwezigLidDto
{
   @ApiProperty({type: String, required: false, description: 'Registratie en callsign van het overland vliegtuig'})
   REG_CALL?: string | null;

   @ApiProperty({type: String, required: false, description: 'Naam van het lid'})
   NAAM?: string;

   @ApiProperty({type: String, required: false, description: 'Email van het lid'})
   EMAIL?: string | null;

   @ApiProperty({type: Number, required: false, description: 'Lidtype ID van het lid'})
   LIDTYPE_ID?: number;

   @ApiProperty({type: Boolean, required: false, description: 'Is het lid instructeur'})
   INSTRUCTEUR?: boolean;

   @ApiProperty({type: Boolean, required: false, description: 'Is het lid startleider'})
   STARTLEIDER?: boolean;

   @ApiProperty({type: Boolean, required: false, description: 'Is het lid lierist'})
   LIERIST?: boolean;

   @ApiProperty({type: Boolean, required: false, description: 'Heeft het lid een zelfstart abonnement'})
   ZELFSTART_ABONNEMENT?: boolean;

   @ApiProperty({type: Number, required: false, description: 'Vliegstatus type ID van het lid'})
   STATUSTYPE_ID?: number | null;

   @ApiProperty({type: String, required: false, description: 'Code van de vliegstatus van het lid'})
   STATUS?: string | null;

   @ApiProperty({type: Number, required: false, description: 'Sorteervolgorde van de vliegstatus van het lid'})
   STATUS_SORTEER_VOLGORDE?: number | null;

   @ApiProperty({type: String, required: false, description: 'Totale vliegtijd van het lid als vlieger op de dag van de aanmelding (HH:mm)'})
   VLIEGTIJD?: string | null;

   @ApiProperty({type: Number, required: false, description: 'Aantal starts van het lid als vlieger op de dag van de aanmelding'})
   STARTS?: number;

   @ApiProperty({type: String, required: false, description: 'Vliegcurrency-indicator van het lid over de laatste 26 weken (rood/geel/groen), enkel zichtbaar voor Beheerder/Instructeur/CIMT'})
   STATUS_BAROMETER?: string;
}
