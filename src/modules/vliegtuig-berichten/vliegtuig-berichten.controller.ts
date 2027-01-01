import {Body, Controller, Logger, Query, HttpException, HttpStatus} from '@nestjs/common';
import {
   HeliosController,
   HeliosCreateObject,
   HeliosDeleteObject,
   HeliosGetObject,
   HeliosGetObjects,
   HeliosRemoveObject,
   HeliosRestoreObject,
   HeliosUpdateObject
} from "../../core/controllers/helios/helios.controller";
import {PermissieService} from "../authorisatie/permissie.service";
import {CurrentUser} from "../login/current-user.decorator";
import {OperVliegtuigBericht, Prisma, RefLid} from "@prisma/client";
import {GetObjectsOperVliegtuigBerichtenResponse} from "./GetObjectsOperVliegtuigBerichtenResponse";
import {GetObjectsOperVliegtuigBerichtenRequest} from "./GetObjectsOperVliegtuigBerichtenRequest";
import {IHeliosGetObjectsResponse} from "../../core/DTO/IHeliosGetObjectsResponse";
import {VliegtuigBerichtenService} from "./vliegtuig-berichten.service";
import {ApiTags} from "@nestjs/swagger";
import {isJSON} from "class-validator";
import {OperVliegtuigBerichtDto} from "../../generated/nestjs-dto/operVliegtuigBericht.dto";
import {CreateOperVliegtuigBerichtDto} from "../../generated/nestjs-dto/create-operVliegtuigBericht.dto";
import {UpdateOperVliegtuigBerichtDto} from "../../generated/nestjs-dto/update-operVliegtuigBericht.dto";
import {safeStringify} from "../../core/helpers/LogHelper";
import {bodyHeeftData} from "../../core/helpers/RequestGuards";

import {LedenService} from "../leden/leden.service";
import {VliegtuigenService} from "../vliegtuigen/vliegtuigen.service";
import {JournaalService} from "../journaal/journaal.service";

@Controller('VliegtuigBerichten')
@ApiTags('VliegtuigBerichten')
export class VliegtuigBerichtenController extends HeliosController
{
   private readonly logger = new Logger(VliegtuigBerichtenController.name);

   constructor(private readonly vliegtuigBerichtenService: VliegtuigBerichtenService,
               private readonly permissieService:PermissieService,
               private readonly ledenService: LedenService,
               private readonly vliegtuigenService: VliegtuigenService,
               private readonly journaalService: JournaalService)
   {
      super()
   }

   @HeliosGetObject(OperVliegtuigBerichtDto)
   async GetObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<OperVliegtuigBerichtDto>
   {
      this.logger.verbose(`VliegtuigBerichtenController.GetObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'VliegtuigBerichten.GetObject');
      const id = await this.vliegtuigBerichtenService.Guid2Id(guid);
      this.heeftDataToegangGetObject(currentUser);
      return await this.vliegtuigBerichtenService.GetObject(id);
   }

   @HeliosGetObjects(GetObjectsOperVliegtuigBerichtenResponse)
   async GetObjects(
      @CurrentUser() currentUser: RefLid,
      @Query() queryParams: GetObjectsOperVliegtuigBerichtenRequest): Promise<IHeliosGetObjectsResponse<GetObjectsOperVliegtuigBerichtenResponse>>
   {
      this.logger.verbose(`VliegtuigBerichtenController.GetObjects(${safeStringify({currentUser, queryParams})})`);
      this.permissieService.heeftToegang(currentUser, 'VliegtuigBerichten.GetObjects');
      queryParams.VLIEGTUIG_ID = await this.vliegtuigenService.Guids2Ids(queryParams.VLIEGTUIG_GUID);
      queryParams.GEPLAATST_DOOR_ID = await this.ledenService.Guids2Ids(queryParams.GEPLAATST_DOOR_GUID);
      queryParams.JOURNAAL_ID = await this.journaalService.Guids2Ids(queryParams.JOURNAAL_GUID);
      await this.vliegtuigBerichtenService.ParamsGuids2Ids(queryParams);
      this.heeftDataToegangGetObjects(currentUser);
      return await this.vliegtuigBerichtenService.GetObjects(queryParams);
   }

   @HeliosCreateObject(CreateOperVliegtuigBerichtDto, OperVliegtuigBerichtDto)
   async AddObject(
      @CurrentUser() currentUser: RefLid,
      @Body() data: CreateOperVliegtuigBerichtDto): Promise<OperVliegtuigBerichtDto>
   {
      this.logger.verbose(`VliegtuigBerichtenController.AddObject(${safeStringify({currentUser, data})})`);
      this.permissieService.heeftToegang(currentUser, 'VliegtuigBerichten.AddObject');
      this.heeftDataToegangAddObject(currentUser);
      bodyHeeftData(data);

      const insert = await this.normaliserenData(data) as Prisma.OperVliegtuigBerichtUncheckedCreateInput;
      return await this.vliegtuigBerichtenService.AddObject(insert, currentUser.ID);
   }

   @HeliosUpdateObject(UpdateOperVliegtuigBerichtDto, OperVliegtuigBerichtDto)
   async UpdateObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string, @Body() data: UpdateOperVliegtuigBerichtDto): Promise<OperVliegtuigBericht>
   {
      this.logger.verbose(`VliegtuigBerichtenController.UpdateObject(${safeStringify({currentUser, guid, data})})`);
      this.permissieService.heeftToegang(currentUser, 'VliegtuigBerichten.UpdateObject');
      const id = await this.vliegtuigBerichtenService.Guid2Id(guid ?? data.GUID);   // de GUID uit de query of de body
      this.heeftDataToegangUpdateObject(currentUser);
      bodyHeeftData(data);

      const update = await this.normaliserenData(data) as Prisma.OperVliegtuigBerichtUncheckedUpdateInput;
      return await this.vliegtuigBerichtenService.UpdateObject(id, update, currentUser.ID);
   }

   @HeliosDeleteObject()
   async DeleteObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`VliegtuigBerichtenController.DeleteObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'VliegtuigBerichten.DeleteObject');
      const id = await this.vliegtuigBerichtenService.Guid2Id(guid);
      this.heeftDataToegangDeleteObject(currentUser);

      const data: Prisma.OperVliegtuigBerichtUncheckedUpdateInput = {
         VERWIJDERD: true
      }
      await this.vliegtuigBerichtenService.UpdateObject(id, data, currentUser.ID);
   }

   @HeliosRemoveObject()
   async RemoveObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`VliegtuigBerichtenController.RemoveObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'VliegtuigBerichten.RemoveObject');
      const id = await this.vliegtuigBerichtenService.Guid2Id(guid);
      this.heeftDataToegangRemoveObject(currentUser);
      await this.vliegtuigBerichtenService.RemoveObject(id, currentUser.ID);
   }

   @HeliosRestoreObject()
   async RestoreObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`VliegtuigBerichtenController.RestoreObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'VliegtuigBerichten.RestoreObject');
      const id = await this.vliegtuigBerichtenService.Guid2Id(guid);
      this.heeftDataToegangRestoreObject(currentUser);

      const data: Prisma.OperVliegtuigBerichtUncheckedUpdateInput = {
         VERWIJDERD: false
      }
      await this.vliegtuigBerichtenService.UpdateObject(id, data, currentUser.ID);
   }

   // gedeelde verwerking van AddObject en UpdateObject: verwijdert de niet-instelbare velden
   private async normaliserenData(
      data: CreateOperVliegtuigBerichtDto | UpdateOperVliegtuigBerichtDto): Promise<Prisma.OperVliegtuigBerichtUncheckedCreateInput | Prisma.OperVliegtuigBerichtUncheckedUpdateInput>
   {
      // VERWIJDERD, LAATSTE_AANPASSING en ID zijn nooit direct instelbaar door de client - ook al accepteert de
      // DTO ze (zodat een eerder opgehaald record ongewijzigd teruggestuurd kan worden), een meegegeven
      // waarde wordt hier altijd genegeerd
      delete data.VERWIJDERD;
      delete data.LAATSTE_AANPASSING;
      delete data.ID;
      delete data.GUID;

      if (data.CHAT_BERICHT_JSON && !isJSON(data.CHAT_BERICHT_JSON))
         throw new HttpException("CHAT_BERICHT_JSON is geen geldige JSON", HttpStatus.BAD_REQUEST);

      return data as Prisma.OperVliegtuigBerichtUncheckedCreateInput | Prisma.OperVliegtuigBerichtUncheckedUpdateInput;
   }

   //------------- Specifieke endpoints staan hieronder --------------------//

   // controleer of de gebruiker toegang heeft tot de data van VliegtuigBerichten/GetObject
   private heeftDataToegangGetObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van VliegtuigBerichten/GetObjects
   private heeftDataToegangGetObjects(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van VliegtuigBerichten/AddObject
   private heeftDataToegangAddObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van VliegtuigBerichten/UpdateObject
   private heeftDataToegangUpdateObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van VliegtuigBerichten/DeleteObject
   private heeftDataToegangDeleteObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van VliegtuigBerichten/RemoveObject
   private heeftDataToegangRemoveObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // definitief verwijderen alleen door de beheerder, ook als de permissietabel (ref_permissie) RemoveObject
      // aan een andere rol geeft
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van VliegtuigBerichten/RestoreObject
   private heeftDataToegangRestoreObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }
}
