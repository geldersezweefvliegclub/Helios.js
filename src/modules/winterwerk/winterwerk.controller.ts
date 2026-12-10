
import {Body, Controller, Logger, Query, HttpException, HttpStatus} from '@nestjs/common';
import {ApiTags} from "@nestjs/swagger";
import {WinterwerkService} from "./winterwerk.service";
import {PermissieService} from "../authorisatie/permissie.service";
import {
   HeliosController,
   HeliosCreateObject, HeliosDeleteObject,
   HeliosGetObject,
   HeliosGetObjects, HeliosRemoveObject, HeliosRestoreObject,
   HeliosUpdateObject
} from "../../core/controllers/helios/helios.controller";
import {OperWinterwerkDto} from "../../generated/nestjs-dto/operWinterwerk.dto";
import {CurrentUser} from "../login/current-user.decorator";
import {Prisma, RefLid} from "@prisma/client";
import {GetObjectsOperWinterwerkResponse} from "./GetObjectsOperWinterwerkResponse";
import {GetObjectsOperWinterwerkRequest} from "./GetObjectsOperWinterwerkRequest";
import {IHeliosGetObjectsResponse} from "../../core/DTO/IHeliosGetObjectsResponse";
import {CreateOperWinterwerkDto} from "../../generated/nestjs-dto/create-operWinterwerk.dto";
import {UpdateOperWinterwerkDto} from "../../generated/nestjs-dto/update-operWinterwerk.dto";
import {safeStringify} from "../../core/helpers/LogHelper";
import {bodyHeeftData} from "../../core/helpers/RequestGuards";
import {parseDateOnly, parseTimeOnly, toDateOnly, toTimeOnly} from "../../core/helpers/TimeDate";

@Controller('Winterwerk')
@ApiTags('Winterwerk')
export class WinterwerkController extends HeliosController
{
   private readonly logger = new Logger(WinterwerkController.name);

   constructor(private readonly WinterwerkService: WinterwerkService,
               private readonly permissieService:PermissieService)
   {
      super()
   }

   @HeliosGetObject(OperWinterwerkDto)
   async GetObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<OperWinterwerkDto>
   {
      this.logger.verbose(`WinterwerkController.GetObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Winterwerk.GetObject');
      const id = await this.WinterwerkService.Guid2Id(guid);
      this.heeftDataToegangGetObject(currentUser);
      const obj = await this.WinterwerkService.GetObject(id);
      return {
         ...obj,
         DATUM: toDateOnly(obj.DATUM) as unknown as Date,
         AANVANG: toTimeOnly(obj.AANVANG) as unknown as Date,
         EINDE: toTimeOnly(obj.EINDE) as unknown as Date,
      };
   }

   @HeliosGetObjects(GetObjectsOperWinterwerkResponse)
   async GetObjects(
      @CurrentUser() currentUser: RefLid,
      @Query() queryParams: GetObjectsOperWinterwerkRequest): Promise<IHeliosGetObjectsResponse<GetObjectsOperWinterwerkResponse>>
   {
      this.logger.verbose(`WinterwerkController.GetObjects(${safeStringify({currentUser, queryParams})})`);
      this.permissieService.heeftToegang(currentUser, 'Winterwerk.GetObjects');
      await this.WinterwerkService.ParamsGuids2Ids(queryParams);
      this.heeftDataToegangGetObjects(currentUser);
      return await this.WinterwerkService.GetObjects(queryParams);
   }

   @HeliosCreateObject(CreateOperWinterwerkDto, OperWinterwerkDto)
   async AddObject(
      @CurrentUser() currentUser: RefLid,
      @Body() data: CreateOperWinterwerkDto): Promise<OperWinterwerkDto>
   {
      this.logger.verbose(`WinterwerkController.AddObject(${safeStringify({currentUser, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Winterwerk.AddObject');
      this.heeftDataToegangAddObject(currentUser);
      bodyHeeftData(data);

      const insert = await this.normaliserenData(data) as Prisma.OperWinterwerkUncheckedCreateInput;
      const obj = await this.WinterwerkService.AddObject(insert, currentUser.ID);
      return {
         ...obj,
         DATUM: toDateOnly(obj.DATUM) as unknown as Date,
         AANVANG: toTimeOnly(obj.AANVANG) as unknown as Date,
         EINDE: toTimeOnly(obj.EINDE) as unknown as Date,
      };
   }

   @HeliosUpdateObject(UpdateOperWinterwerkDto, OperWinterwerkDto)
   async UpdateObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string, @Body() data: UpdateOperWinterwerkDto): Promise<OperWinterwerkDto>
   {
      this.logger.verbose(`WinterwerkController.UpdateObject(${safeStringify({currentUser, guid, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Winterwerk.UpdateObject');
      const id = await this.WinterwerkService.Guid2Id(guid ?? data.GUID);   // de GUID uit de query of de body
      this.heeftDataToegangUpdateObject(currentUser);
      bodyHeeftData(data);

      const update = await this.normaliserenData(data) as Prisma.OperWinterwerkUncheckedUpdateInput;
      const obj = await this.WinterwerkService.UpdateObject(id, update, currentUser.ID);
      return {
         ...obj,
         DATUM: toDateOnly(obj.DATUM) as unknown as Date,
         AANVANG: toTimeOnly(obj.AANVANG) as unknown as Date,
         EINDE: toTimeOnly(obj.EINDE) as unknown as Date,
      };
   }

   @HeliosDeleteObject()
   async DeleteObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`WinterwerkController.DeleteObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Winterwerk.DeleteObject');
      const id = await this.WinterwerkService.Guid2Id(guid);
      this.heeftDataToegangDeleteObject(currentUser);

      const data: Prisma.OperWinterwerkUncheckedUpdateInput = {
         VERWIJDERD: true
      }
      await this.WinterwerkService.UpdateObject(id, data, currentUser.ID);
   }

   @HeliosRemoveObject()
   async RemoveObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`WinterwerkController.RemoveObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Winterwerk.RemoveObject');
      const id = await this.WinterwerkService.Guid2Id(guid);
      this.heeftDataToegangRemoveObject(currentUser);
      await this.WinterwerkService.RemoveObject(id, currentUser.ID);
   }

   @HeliosRestoreObject()
   async RestoreObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`WinterwerkController.RestoreObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Winterwerk.RestoreObject');
      const id = await this.WinterwerkService.Guid2Id(guid);
      this.heeftDataToegangRestoreObject(currentUser);

      const data: Prisma.OperWinterwerkUncheckedUpdateInput = {
         VERWIJDERD: false
      }
      await this.WinterwerkService.UpdateObject(id, data, currentUser.ID);
   }

   // gedeelde verwerking van AddObject en UpdateObject: verwijdert de niet-instelbare velden en
   // normaliseert de datum- en tijdvelden
   private async normaliserenData(
      data: CreateOperWinterwerkDto | UpdateOperWinterwerkDto): Promise<Prisma.OperWinterwerkUncheckedCreateInput | Prisma.OperWinterwerkUncheckedUpdateInput>
   {
      // VERWIJDERD en LAATSTE_AANPASSING zijn nooit direct instelbaar door de client - ook al accepteert de
      // DTO ze (zodat een eerder opgehaald record ongewijzigd teruggestuurd kan worden), een meegegeven
      // waarde wordt hier altijd genegeerd
      delete data.ID;
      delete data.GUID;
      delete data.VERWIJDERD;
      delete data.LAATSTE_AANPASSING;

      // zorg dat de datum en tijden omgezet worden in ISO 8601 formaat
      data.DATUM = parseDateOnly(data.DATUM as Date | string) as Date;
      data.AANVANG = parseTimeOnly(data.AANVANG as Date | string) as Date;
      data.EINDE = parseTimeOnly(data.EINDE as Date | string) as Date;

      return data as Prisma.OperWinterwerkUncheckedCreateInput | Prisma.OperWinterwerkUncheckedUpdateInput;
   }

   //------------- Specifieke endpoints staan hieronder --------------------//

   // controleer of de gebruiker toegang heeft tot de data van Winterwerk/GetObject
   private heeftDataToegangGetObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Winterwerk/GetObjects
   private heeftDataToegangGetObjects(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Winterwerk/AddObject
   private heeftDataToegangAddObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Winterwerk/UpdateObject
   private heeftDataToegangUpdateObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Winterwerk/DeleteObject
   private heeftDataToegangDeleteObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Winterwerk/RemoveObject
   private heeftDataToegangRemoveObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // definitief verwijderen alleen door de beheerder, ook als de permissietabel (ref_permissie) RemoveObject
      // aan een andere rol geeft
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Winterwerk/RestoreObject
   private heeftDataToegangRestoreObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }
}
