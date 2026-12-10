import {Body, Controller, Get, HttpException, HttpStatus, Logger, Query, UseGuards} from '@nestjs/common';
import {ReserveringService} from "./reservering.service";
import {PermissieService} from "../authorisatie/permissie.service";
import {
   HeliosController,
   HeliosCreateObject, HeliosDeleteObject,
   HeliosGetObject,
   HeliosGetObjects, HeliosRemoveObject, HeliosRestoreObject,
   HeliosUpdateObject
} from "../../core/controllers/helios/helios.controller";
import {OperReserveringDto} from "../../generated/nestjs-dto/operReservering.dto";
import {CurrentUser} from "../login/current-user.decorator";
import {Prisma, RefLid} from "@prisma/client";
import {GetObjectsOperReserveringResponse} from "./GetObjectsOperReserveringResponse";
import {GetObjectsOperReserveringRequest} from "./GetObjectsOperReserveringRequest";
import {IHeliosGetObjectsResponse} from "../../core/DTO/IHeliosGetObjectsResponse";
import {CreateOperReserveringDto} from "../../generated/nestjs-dto/create-operReservering.dto";
import {UpdateOperReserveringDto} from "../../generated/nestjs-dto/update-operReservering.dto";
import {ApiBasicAuth, ApiOperation, ApiResponse, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "@nestjs/passport";
import {safeStringify} from "../../core/helpers/LogHelper";
import {bodyHeeftData} from "../../core/helpers/RequestGuards";
import {DatumZonderTijd, parseDateOnly, toDateOnly} from "../../core/helpers/TimeDate";
import {DateTime} from "luxon";

import {LedenService} from "../leden/leden.service";
import {VliegtuigenService} from "../vliegtuigen/vliegtuigen.service";
@Controller('Reservering')
@ApiTags('Reservering')
export class ReserveringController extends HeliosController
{
   private readonly logger = new Logger(ReserveringController.name);

   constructor(private readonly reserveringService: ReserveringService,
               private readonly permissieService: PermissieService,
               private readonly ledenService: LedenService,
               private readonly vliegtuigenService: VliegtuigenService)
   {
      super()
   }

   @HeliosGetObject(OperReserveringDto)
   async GetObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<OperReserveringDto>
   {
      this.logger.verbose(`ReserveringController.GetObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Reservering.GetObject');
      const id = await this.reserveringService.Guid2Id(guid);
      this.heeftDataToegangGetObject(currentUser);
      const obj = await this.reserveringService.GetObject(id);
      return {...obj, DATUM: toDateOnly(obj.DATUM) as unknown as Date};
   }

   @HeliosGetObjects(GetObjectsOperReserveringResponse)
   async GetObjects(
      @CurrentUser() currentUser: RefLid,
      @Query() queryParams: GetObjectsOperReserveringRequest): Promise<IHeliosGetObjectsResponse<GetObjectsOperReserveringResponse>>
   {
      this.logger.verbose(`ReserveringController.GetObjects(${safeStringify({currentUser, queryParams})})`);
      this.permissieService.heeftToegang(currentUser, 'Reservering.GetObjects');
      queryParams.LID_ID = await this.ledenService.OptioneelGuid2Id(queryParams.LID_GUID);
      queryParams.VLIEGTUIG_ID = await this.vliegtuigenService.OptioneelGuid2Id(queryParams.VLIEGTUIG_GUID);
      await this.reserveringService.ParamsGuids2Ids(queryParams);
      this.heeftDataToegangGetObjects(currentUser);
      return await this.reserveringService.GetObjects(queryParams);
   }

   @HeliosCreateObject(CreateOperReserveringDto, OperReserveringDto)
   @ApiResponse({status: HttpStatus.CONFLICT, description: 'Er staat al een reservering open (een lid mag één open reservering hebben), of de kist is al gereserveerd.'})
   @ApiResponse({status: HttpStatus.FORBIDDEN, description: 'Geen rechten om IS_GEBOEKT te zetten.'})
   async AddObject(
      @CurrentUser() currentUser: RefLid,
      @Body() data: CreateOperReserveringDto): Promise<OperReserveringDto>
   {
      this.logger.verbose(`ReserveringController.AddObject(${safeStringify({currentUser, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Reservering.AddObject');
      this.heeftDataToegangAddObject(currentUser, data);
      bodyHeeftData(data);

      // INGEVOERD_ID wordt enkel intern gezet
      if ('INGEVOERD_ID' in data)
         throw new HttpException("INGEVOERD_ID kan niet extern gezet worden", HttpStatus.BAD_REQUEST);

      // DATUM en VLIEGTUIG_ID zijn verplicht
      if (data.DATUM === undefined)
         throw new HttpException("Datum is verplicht", HttpStatus.BAD_REQUEST);
      if (data.VLIEGTUIG_ID === undefined)
         throw new HttpException("VliegtuigID is verplicht", HttpStatus.BAD_REQUEST);

      // een lid reserveert altijd voor zichzelf, ook zonder LID_ID; datum en aantal volgens de reserveringsregels
      if (data.LID_ID === undefined && !this.isBeheer(currentUser))
         data.LID_ID = currentUser.ID;
      await this.controleerReserveringsregels(currentUser, parseDateOnly(data.DATUM as Date | string) as Date);

      // IS_GEBOEKT mag alleen door een (DDWV) beheerder of systeem account gezet worden
      if (data.IS_GEBOEKT !== undefined && !this.isBeheer(currentUser))
         throw new HttpException("Geen rechten om IS_GEBOEKT te zetten", HttpStatus.FORBIDDEN);

      const insert = await this.normaliserenData(data) as CreateOperReserveringDto;
      const obj = await this.reserveringService.AddObject(insert, currentUser);
      return {...obj, DATUM: toDateOnly(obj.DATUM) as unknown as Date};
   }

   @HeliosUpdateObject(UpdateOperReserveringDto, OperReserveringDto)
   @ApiResponse({status: HttpStatus.CONFLICT, description: 'Er staat al een reservering open (een lid mag één open reservering hebben), of de kist is al gereserveerd.'})
   @ApiResponse({status: HttpStatus.FORBIDDEN, description: 'Geen rechten om IS_GEBOEKT te zetten.'})
   async UpdateObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string, @Body() data: UpdateOperReserveringDto): Promise<OperReserveringDto>
   {
      this.logger.verbose(`ReserveringController.UpdateObject(${safeStringify({currentUser, guid, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Reservering.UpdateObject');
      const id = await this.reserveringService.Guid2Id(guid ?? data.GUID);   // de GUID uit de query of de body
      await this.heeftDataToegangUpdateObject(currentUser, id, data);
      bodyHeeftData(data);

      // de eigen reservering verzetten mag alleen naar een datum die aan de reserveringsregels voldoet
      if (data.DATUM !== undefined)
         await this.controleerReserveringsregels(currentUser, parseDateOnly(data.DATUM as Date | string) as Date, id);

      if ('INGEVOERD_ID' in data)
         throw new HttpException("INGEVOERD_ID kan niet extern gezet worden", HttpStatus.BAD_REQUEST);

      if (data.IS_GEBOEKT !== undefined && !this.isBeheer(currentUser))
         throw new HttpException("Geen rechten om IS_GEBOEKT te zetten", HttpStatus.FORBIDDEN);

      const update = await this.normaliserenData(data) as UpdateOperReserveringDto;
      const obj = await this.reserveringService.UpdateObject(id, update, currentUser.ID);
      return {...obj, DATUM: toDateOnly(obj.DATUM) as unknown as Date};
   }

   @HeliosDeleteObject()
   async DeleteObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`ReserveringController.DeleteObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Reservering.DeleteObject');
      const id = await this.reserveringService.Guid2Id(guid);
      await this.heeftDataToegangDeleteObject(currentUser, id);

      const data: Prisma.OperReserveringUncheckedUpdateInput = {
         VERWIJDERD: true
      }
      await this.reserveringService.UpdateObject(id, data, currentUser.ID);
   }

   @HeliosRemoveObject()
   async RemoveObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`ReserveringController.RemoveObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Reservering.RemoveObject');
      const id = await this.reserveringService.Guid2Id(guid);
      this.heeftDataToegangRemoveObject(currentUser);
      await this.reserveringService.RemoveObject(id, currentUser.ID);
   }

   @HeliosRestoreObject()
   async RestoreObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`ReserveringController.RestoreObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Reservering.RestoreObject');
      const id = await this.reserveringService.Guid2Id(guid);
      this.heeftDataToegangRestoreObject(currentUser);

      const data: Prisma.OperReserveringUncheckedUpdateInput = {
         VERWIJDERD: false
      }
      await this.reserveringService.UpdateObject(id, data, currentUser.ID);
   }

   //------------- Specifieke endpoints staan hieronder --------------------//

   @Get("MagNogReserveren")
   @ApiBasicAuth()
   @UseGuards(AuthGuard(['jwt', 'basic-auth']))
   @ApiOperation({summary: 'Controleert of de ingelogde gebruiker dit jaar nog een vliegtuig mag reserveren.'})
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Geen toegang.'})
   @ApiResponse({status: HttpStatus.OK, description: 'True als de gebruiker nog mag reserveren.', schema: {type: 'boolean'}})
   async MagNogReserveren(
      @CurrentUser() currentUser: RefLid): Promise<boolean>
   {
      this.logger.verbose(`ReserveringController.MagNogReserveren(${safeStringify({currentUser})})`);
      this.permissieService.heeftToegang(currentUser, 'Reservering.MagNogReserveren');
      this.heeftDataToegangMagNogReserveren(currentUser);
      return await this.reserveringService.MagNogReserveren(currentUser.ID);
   }

   // gedeelde verwerking van AddObject en UpdateObject: verwijdert de niet-instelbare velden en normaliseert
   // de DATUM (enkel een kalenderdatum, geen tijd) naar een geldig Date object
   private async normaliserenData(
      data: CreateOperReserveringDto | UpdateOperReserveringDto): Promise<CreateOperReserveringDto | UpdateOperReserveringDto>
   {
      // VERWIJDERD, LAATSTE_AANPASSING en ID zijn nooit direct instelbaar door de client - ook al accepteert
      // de DTO ze (zodat een eerder opgehaald record ongewijzigd teruggestuurd kan worden), een meegegeven
      // waarde wordt hier altijd genegeerd
      delete data.VERWIJDERD;
      delete data.LAATSTE_AANPASSING;
      delete data.ID;
      delete data.GUID;

      if (data.DATUM !== undefined)
         data.DATUM = parseDateOnly(data.DATUM as Date | string) as Date;

      return data;
   }

   // controleer of de gebruiker toegang heeft tot de data van Reservering/GetObject
   private heeftDataToegangGetObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // alleen clubvliegers, starttoren of beheerder mogen reserveringen zien
      if (!this.permissieService.isClubVlieger(currentUser)
         && !this.permissieService.isStarttoren(currentUser)
         && !this.permissieService.isBeheerder(currentUser)
         && !this.permissieService.isInstructeur(currentUser)
         && !this.permissieService.isCIMT(currentUser))
         throw new HttpException("Geen leesrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Reservering/GetObjects
   private heeftDataToegangGetObjects(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // alleen clubvliegers, starttoren of beheerder mogen reserveringen zien
      if (!this.permissieService.isClubVlieger(currentUser)
         && !this.permissieService.isStarttoren(currentUser)
         && !this.permissieService.isBeheerder(currentUser)
         && !this.permissieService.isInstructeur(currentUser)
         && !this.permissieService.isCIMT(currentUser))
         throw new HttpException("Geen leesrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Reservering/AddObject
   private heeftDataToegangAddObject(currentUser: RefLid, data: CreateOperReserveringDto): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // een lid reserveert alleen voor zichzelf, een (DDWV) beheerder voor iedereen (zie magReserveren() in Pegasus)
      if (this.isBeheer(currentUser))
         return;

      if (data.LID_ID !== undefined && data.LID_ID !== currentUser.ID)
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Reservering/UpdateObject
   private async heeftDataToegangUpdateObject(currentUser: RefLid, id: number, data: UpdateOperReserveringDto): Promise<void>
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // een lid past alleen de eigen reservering aan en kan die niet op naam van een ander zetten, een (DDWV) beheerder
      // alles - net als bij DeleteObject
      if (this.isBeheer(currentUser))
         return;

      const bestaand = await this.reserveringService.GetObject(id);
      if (bestaand.LID_ID !== currentUser.ID || (data.LID_ID !== undefined && data.LID_ID !== currentUser.ID))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Reservering/DeleteObject
   private async heeftDataToegangDeleteObject(currentUser: RefLid, id: number): Promise<void>
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // verwijderen mag door de vlieger zelf, of door (DDWV) beheerder
      if (this.permissieService.isBeheerder(currentUser) || this.permissieService.isBeheerderDDWV(currentUser))
         return;

      const bestaand = await this.reserveringService.GetObject(id);
      if (!this.permissieService.ikBenHetZelf({ID: bestaand.LID_ID} as RefLid, currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Reservering/RemoveObject
   private heeftDataToegangRemoveObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // definitief verwijderen alleen door de beheerder, ook als de permissietabel (ref_permissie) RemoveObject
      // aan een andere rol geeft
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Reservering/RestoreObject
   private heeftDataToegangRestoreObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Reservering/MagNogReserveren
   private heeftDataToegangMagNogReserveren(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // beheerder, systeem account (zie PermissieService.heeftOnbeperkteDataToegang) en beheerder DDWV zijn
   // uitgezonderd van de reserveringsregels (zie magReserveren() in Pegasus)
   private isBeheer(currentUser: RefLid): boolean
   {
      return this.permissieService.heeftOnbeperkteDataToegang(currentUser) || this.permissieService.isBeheerderDDWV(currentUser);
   }

   // reserveringsregels voor een lid, gelijk aan magReserveren() in reservering-page.component.ts van Pegasus:
   // vanaf morgen, maximaal 2 maanden vooruit en maar één open reservering. uitgezonderdId: de reservering die
   // verzet wordt telt niet mee
   private async controleerReserveringsregels(currentUser: RefLid, datum: Date, uitgezonderdId?: number): Promise<void>
   {
      if (this.isBeheer(currentUser))
         return;

      const vandaag = DatumZonderTijd(new Date());
      if (datum.getTime() <= vandaag.getTime())
         throw new HttpException("Reserveren kan vanaf morgen", HttpStatus.BAD_REQUEST);

      const uiterlijk = DateTime.fromJSDate(vandaag, {zone: 'utc'}).plus({months: 2}).toJSDate();
      if (datum.getTime() > uiterlijk.getTime())
         throw new HttpException("Reserveren kan maximaal 2 maanden vooruit", HttpStatus.BAD_REQUEST);

      if (!(await this.reserveringService.MagNogReserveren(currentUser.ID, uitgezonderdId)))
         throw new HttpException("Er staat al een reservering open", HttpStatus.CONFLICT);
   }
}
