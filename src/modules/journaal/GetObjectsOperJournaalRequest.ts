import {GetObjectsDateRequest} from "../../core/DTO/IHeliosFilter";
import {CSVTransform, OptionalBooleanTransform, CSVStringTransform} from "../../core/helpers/Transformers";
import {ApiProperty} from "@nestjs/swagger";
import {IsOptional, IsUUID, IsInt} from "class-validator";

export class GetObjectsOperJournaalRequest extends GetObjectsDateRequest
{
   // specifieke velden voor GetObjects
   @IsOptional()
   @ApiProperty(
      {
         required: false,
         description: 'Zoek in de velden REGISTRATIE, CALLSIGN, OMSCHRIJVING, TITEL, MELDER',
         type: String
      })
   SELECTIE?: string;

   @IsOptional()
   @CSVStringTransform()
   @IsUUID(undefined, {each: true})
   @ApiProperty({name: 'VLIEGTUIG_GUID', required: false, type: String, description: 'Zoek alle journaals op van dit vliegtuig(en). In CSV formaat'})
   public VLIEGTUIG_GUID?: string[];

   // intern: het ID na het omzetten van VLIEGTUIG_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public VLIEGTUIG_ID?: number[];

   @IsOptional()
   @CSVTransform()
   @IsInt({each: true})
   @ApiProperty(
      {
         required: false,
         description: 'Zoek alle journaals op van dit rollend materieel. In CSV formaat',
         type: String
      })
   ROLLEND_ID?:  number[];

   @IsOptional()
   @CSVStringTransform()
   @IsUUID(undefined, {each: true})
   @ApiProperty({name: 'MELDER_GUID', required: false, type: String, description: 'Zoek alle journaals op die ingevoerd zijn door dit lid. In CSV formaat'})
   public MELDER_GUID?: string[];

   // intern: het ID na het omzetten van MELDER_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public MELDER_ID?: number[];

   @IsOptional()
   @CSVStringTransform()
   @IsUUID(undefined, {each: true})
   @ApiProperty({name: 'TECHNICUS_GUID', required: false, type: String, description: 'Zoek alle journaals op die toegekend zijn aan deze technicus. In CSV formaat'})
   public TECHNICUS_GUID?: string[];

   // intern: het ID na het omzetten van TECHNICUS_GUID door de controller (geen decorator: van buiten niet toegestaan)
   public TECHNICUS_ID?: number[];

   @IsOptional()
   @OptionalBooleanTransform()
   @ApiProperty(
      {
         required: false,
         description: 'Als "true", dan enkel journaals met rollend materieel (ROLLEND_ID niet leeg), als "false" enkel zonder',
         type: "boolean"
      })
   ROLLEND?: boolean;

   @IsOptional()
   @OptionalBooleanTransform()
   @ApiProperty(
      {
         required: false,
         description: 'Als "true", dan enkel journaals met een vliegtuig (VLIEGTUIG_ID niet leeg), als "false" enkel zonder',
         type: "boolean"
      })
   VLIEGEND?: boolean;

   @IsOptional()
   @CSVTransform()
   @IsInt({each: true})
   @ApiProperty(
      {
         required: false,
         description: 'Zoek alle journaals op die deze categorieen hebben. In CSV formaat',
         type: String
      })
   CATEGORIE_ID?:  number[];

   @IsOptional()
   @CSVTransform()
   @IsInt({each: true})
   @ApiProperty(
      {
         required: false,
         description: 'Zoek alle journaals op die deze status(es) hebben. In CSV formaat',
         type: String
      })
   STATUS_ID?:  number[];
}

