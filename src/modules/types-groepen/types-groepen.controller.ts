import {
   Body,
   Controller,
   HttpException,
   HttpStatus,
   Logger,
   Query
} from '@nestjs/common';
import {TypesGroepenService} from "./types-groepen.service";
import {IHeliosGetObjectsResponse} from "../../core/DTO/IHeliosGetObjectsResponse";
import {
   HeliosController, HeliosCreateObject, HeliosDeleteObject,
   HeliosGetObject,
   HeliosGetObjects, HeliosRemoveObject,
   HeliosRestoreObject, HeliosUpdateObject
} from "../../core/controllers/helios/helios.controller";
import {RefTypesGroepDto} from "../../generated/nestjs-dto/refTypesGroep.dto";
import {GetObjectsRefTypesGroepenRequest} from "./GetObjectsRefTypesGroepenRequest";
import {Prisma, RefLid} from "@prisma/client";
import {CurrentUser} from "../login/current-user.decorator";
import {ApiResponse, ApiTags} from "@nestjs/swagger";
import {GetObjectsRefTypesGroepenResponse} from "./GetObjectsRefTypesGroepenResponse";
import {PermissieService} from "../authorisatie/permissie.service";
import {CreateRefTypesGroepDto} from "../../generated/nestjs-dto/create-refTypesGroep.dto";
import {UpdateRefTypesGroepDto} from "../../generated/nestjs-dto/update-refTypesGroep.dto";
import {safeStringify} from "../../core/helpers/LogHelper";
import {bodyHeeftData} from "../../core/helpers/RequestGuards";

@Controller('TypesGroepen')
@ApiTags('TypesGroepen')
export class TypesGroepenController extends HeliosController
{
   private readonly logger = new Logger(TypesGroepenController.name);

   constructor(private readonly permissieService:PermissieService,
               private readonly typesGroepenService: TypesGroepenService)
   {
      super()
   }

   @HeliosGetObject(RefTypesGroepDto)
   async GetObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<RefTypesGroepDto>
   {
      this.logger.verbose(`TypesGroepenController.GetObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'TypesGroepen.GetObject');
      const id = await this.permissieService.IdVanGuid(guid);
      this.heeftDataToegangGetObject(currentUser);
      return await this.typesGroepenService.GetObject(id);
   }

   @HeliosGetObjects(GetObjectsRefTypesGroepenResponse)
   async GetObjects(
      @CurrentUser() currentUser: RefLid,
      @Query() queryParams: GetObjectsRefTypesGroepenRequest): Promise<IHeliosGetObjectsResponse<GetObjectsRefTypesGroepenResponse>>
   {
      this.logger.verbose(`TypesGroepenController.GetObjects(${safeStringify({currentUser, queryParams})})`);
      this.permissieService.heeftToegang(currentUser, 'TypesGroepen.GetObjects');
      await this.permissieService.GuidsNaarIds(queryParams);
      this.heeftDataToegangGetObjects(currentUser);
      return await this.typesGroepenService.GetObjects(queryParams);
   }

   @HeliosCreateObject(CreateRefTypesGroepDto, RefTypesGroepDto)
   async AddObject(
      @CurrentUser() currentUser: RefLid,
      @Body() data: CreateRefTypesGroepDto): Promise<RefTypesGroepDto>
   {
      this.logger.verbose(`TypesGroepenController.AddObject(${safeStringify({currentUser, data})})`);
      this.permissieService.heeftToegang(currentUser, 'TypesGroepen.AddObject');
      this.heeftDataToegangAddObject(currentUser);
      bodyHeeftData(data);

      const insert = await this.normaliserenData(data) as Prisma.RefTypesGroepUncheckedCreateInput;
      return await this.typesGroepenService.AddObject(insert, currentUser.ID);
   }

   @HeliosUpdateObject(UpdateRefTypesGroepDto, RefTypesGroepDto)
   @ApiResponse({status: HttpStatus.FORBIDDEN, description: 'Groep is read-only.'})
   async UpdateObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string, @Body() data: UpdateRefTypesGroepDto): Promise<RefTypesGroepDto>
   {
      this.logger.verbose(`TypesGroepenController.UpdateObject(${safeStringify({currentUser, guid, data})})`);
      this.permissieService.heeftToegang(currentUser, 'TypesGroepen.UpdateObject');
      const id = await this.permissieService.IdVanGuid(guid ?? data.GUID);   // de GUID uit de query of de body
      this.heeftDataToegangUpdateObject(currentUser);
      bodyHeeftData(data);

      const update = await this.normaliserenData(data) as Prisma.RefTypesGroepUncheckedUpdateInput;
      return await this.typesGroepenService.UpdateObject(id, update, currentUser.ID);
   }

   @HeliosDeleteObject()
   @ApiResponse({status: HttpStatus.FORBIDDEN, description: 'Groep is read-only.'})
   async DeleteObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`TypesGroepenController.DeleteObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'TypesGroepen.DeleteObject');
      const id = await this.permissieService.IdVanGuid(guid);
      this.heeftDataToegangDeleteObject(currentUser);

      const data: Prisma.RefTypesGroepUncheckedUpdateInput = {
         VERWIJDERD: true
      }
      await this.typesGroepenService.UpdateObject(id, data, currentUser.ID);
   }

   @HeliosRemoveObject()
   @ApiResponse({status: HttpStatus.FORBIDDEN, description: 'Groep is read-only.'})
   async RemoveObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`TypesGroepenController.RemoveObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'TypesGroepen.RemoveObject');
      const id = await this.permissieService.IdVanGuid(guid);
      this.heeftDataToegangRemoveObject(currentUser);
      await this.typesGroepenService.RemoveObject(id, currentUser.ID);
   }

   @HeliosRestoreObject()
   @ApiResponse({status: HttpStatus.FORBIDDEN, description: 'Groep is read-only.'})
   async RestoreObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`TypesGroepenController.RestoreObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'TypesGroepen.RestoreObject');
      const id = await this.permissieService.IdVanGuid(guid);
      this.heeftDataToegangRestoreObject(currentUser);

      const data: Prisma.RefTypesGroepUncheckedUpdateInput = {
         VERWIJDERD: false
      }
      await this.typesGroepenService.UpdateObject(id, data, currentUser.ID);
   }

   // gedeelde verwerking van AddObject en UpdateObject: verwijdert de niet-instelbare velden
   private async normaliserenData(
      data: CreateRefTypesGroepDto | UpdateRefTypesGroepDto): Promise<Prisma.RefTypesGroepUncheckedCreateInput | Prisma.RefTypesGroepUncheckedUpdateInput>
   {
      // VERWIJDERD, LAATSTE_AANPASSING en ID zijn nooit direct instelbaar door de client - ook al accepteert de
      // DTO ze (zodat een eerder opgehaald record ongewijzigd teruggestuurd kan worden), een meegegeven
      // waarde wordt hier altijd genegeerd
      delete data.VERWIJDERD;
      delete data.LAATSTE_AANPASSING;
      delete data.ID;
      delete data.GUID;

      return data as Prisma.RefTypesGroepUncheckedCreateInput | Prisma.RefTypesGroepUncheckedUpdateInput;
   }

   //------------- Specifieke endpoints staan hieronder --------------------//

   // controleer of de gebruiker toegang heeft tot de data van TypesGroepen/GetObject
   private heeftDataToegangGetObject(_currentUser: RefLid): void
   {
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van TypesGroepen/GetObjects
   private heeftDataToegangGetObjects(_currentUser: RefLid): void
   {
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van TypesGroepen/AddObject
   private heeftDataToegangAddObject(currentUser: RefLid): void
   {
      // alleen de beheerder, zie heeftDataToegang(null, false) in AddObject() van class.TypesGroepen.inc.php
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van TypesGroepen/UpdateObject
   private heeftDataToegangUpdateObject(currentUser: RefLid): void
   {
      // alleen de beheerder, zie heeftDataToegang(null, false) in UpdateObject() van class.TypesGroepen.inc.php
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van TypesGroepen/DeleteObject
   private heeftDataToegangDeleteObject(currentUser: RefLid): void
   {
      // alleen de beheerder, zie heeftDataToegang(null, false) in VerwijderObject() van class.TypesGroepen.inc.php
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van TypesGroepen/RemoveObject
   private heeftDataToegangRemoveObject(currentUser: RefLid): void
   {
      // alleen de beheerder, bestaat niet in PHP; zelfde rechten als DeleteObject
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van TypesGroepen/RestoreObject
   private heeftDataToegangRestoreObject(currentUser: RefLid): void
   {
      // alleen de beheerder, zie heeftDataToegang(null, false) in HerstelObject() van class.TypesGroepen.inc.php
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }
}
