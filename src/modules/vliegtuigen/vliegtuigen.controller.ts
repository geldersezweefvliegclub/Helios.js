import {Body, Controller, HttpException, HttpStatus, Logger, Query} from '@nestjs/common';
import {ApiTags} from "@nestjs/swagger";
import {PermissieService} from "../authorisatie/permissie.service";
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
import {CurrentUser} from "../login/current-user.decorator";
import {Prisma, RefLid} from "@prisma/client";
import {GetRefVliegtuigenResponse} from "./GetRefVliegtuigenResponse";
import {GetObjectsRefVliegtuigenRequest} from "./GetObjectsRefVliegtuigenRequest";
import {IHeliosGetObjectsResponse} from "../../core/DTO/IHeliosGetObjectsResponse";
import {RefVliegtuigDto} from "../../generated/nestjs-dto/refVliegtuig.dto";
import {VliegtuigenService} from "./vliegtuigen.service";
import {CreateRefVliegtuigDto} from "../../generated/nestjs-dto/create-refVliegtuig.dto";
import {UpdateRefVliegtuigDto} from "../../generated/nestjs-dto/update-refVliegtuig.dto";
import {safeStringify} from "../../core/helpers/LogHelper";
import {bodyHeeftData} from "../../core/helpers/RequestGuards";

@Controller('Vliegtuigen')
@ApiTags('Vliegtuigen')
export class VliegtuigenController extends HeliosController
{
   private readonly logger = new Logger(VliegtuigenController.name);

   constructor(private readonly vliegtuigenService: VliegtuigenService,
               private readonly permissieService:PermissieService)
   {
      super()
   }

   @HeliosGetObject(RefVliegtuigDto)
   async GetObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<RefVliegtuigDto>
   {
      this.logger.verbose(`VliegtuigenController.GetObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Vliegtuigen.GetObject');
      const id = await this.vliegtuigenService.Guid2Id(guid);
      this.heeftDataToegangGetObject(currentUser);
      return await this.vliegtuigenService.GetObject(id);
   }

   @HeliosGetObjects(GetRefVliegtuigenResponse)
   async GetObjects(
      @CurrentUser() currentUser: RefLid,
      @Query() queryParams: GetObjectsRefVliegtuigenRequest): Promise<IHeliosGetObjectsResponse<GetRefVliegtuigenResponse>>
   {
      this.logger.verbose(`VliegtuigenController.GetObjects(${safeStringify({currentUser, queryParams})})`);
      this.permissieService.heeftToegang(currentUser, 'Vliegtuigen.GetObjects');
      await this.vliegtuigenService.ParamsGuids2Ids(queryParams);
      this.heeftDataToegangGetObjects(currentUser);
      return await this.vliegtuigenService.GetObjects (queryParams);
   }

   @HeliosCreateObject(CreateRefVliegtuigDto, GetRefVliegtuigenResponse)
   async AddObject(
      @CurrentUser() currentUser: RefLid,
      @Body() data: CreateRefVliegtuigDto): Promise<GetRefVliegtuigenResponse>
   {
      this.logger.verbose(`VliegtuigenController.AddObject(${safeStringify({currentUser, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Vliegtuigen.AddObject');
      this.heeftDataToegangAddObject(currentUser, data);
      bodyHeeftData(data);

      const insert = await this.normaliserenData(data) as Prisma.RefVliegtuigUncheckedCreateInput;
      return await this.vliegtuigenService.AddObject(insert, currentUser.ID);
   }

   @HeliosUpdateObject(UpdateRefVliegtuigDto, GetRefVliegtuigenResponse)
   async UpdateObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string, @Body() data: UpdateRefVliegtuigDto): Promise<GetRefVliegtuigenResponse>
   {
      this.logger.verbose(`VliegtuigenController.UpdateObject(${safeStringify({currentUser, guid, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Vliegtuigen.UpdateObject');
      const id = await this.vliegtuigenService.Guid2Id(guid ?? data.GUID);   // de GUID uit de query of de body
      await this.heeftDataToegangUpdateObject(currentUser, id, data);
      bodyHeeftData(data);

      const update = await this.normaliserenData(data) as Prisma.RefVliegtuigUncheckedUpdateInput;
      return await this.vliegtuigenService.UpdateObject(id, update, currentUser.ID);
   }

   @HeliosDeleteObject()
   async DeleteObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`VliegtuigenController.DeleteObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Vliegtuigen.DeleteObject');
      const id = await this.vliegtuigenService.Guid2Id(guid);
      this.heeftDataToegangDeleteObject(currentUser);

      const data: Prisma.RefVliegtuigUpdateInput = {
         VERWIJDERD: true
      }
      await this.vliegtuigenService.UpdateObject(id, data, currentUser.ID);
   }

   @HeliosRemoveObject()
   async RemoveObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`VliegtuigenController.RemoveObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Vliegtuigen.RemoveObject');
      const id = await this.vliegtuigenService.Guid2Id(guid);
      this.heeftDataToegangRemoveObject(currentUser);
      await this.vliegtuigenService.RemoveObject(id, currentUser.ID);
   }

   @HeliosRestoreObject()
   async RestoreObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`VliegtuigenController.RestoreObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Vliegtuigen.RestoreObject');
      const id = await this.vliegtuigenService.Guid2Id(guid);
      this.heeftDataToegangRestoreObject(currentUser);

      const data: Prisma.RefVliegtuigUpdateInput = {
         VERWIJDERD: false
      }
      await this.vliegtuigenService.UpdateObject(id, data, currentUser.ID);
   }

   // gedeelde verwerking van AddObject en UpdateObject: verwijdert de niet-instelbare velden.
   // TYPE_ID, BEVOEGDHEID_LOKAAL_ID en BEVOEGDHEID_OVERLAND_ID hoeven niet omgezet te worden naar
   // relatie-connects: met het Unchecked Prisma inputtype zijn dit al platte, nullable kolommen, dus
   // een meegegeven null zet de relatie direct los (zowel bij create als update) zonder aparte afhandeling
   private async normaliserenData(
      data: CreateRefVliegtuigDto | UpdateRefVliegtuigDto): Promise<Prisma.RefVliegtuigUncheckedCreateInput | Prisma.RefVliegtuigUncheckedUpdateInput>
   {
      // VERWIJDERD, LAATSTE_AANPASSING en ID zijn nooit direct instelbaar door de client - ook al accepteert
      // de DTO ze (zodat een eerder opgehaald record ongewijzigd teruggestuurd kan worden), een meegegeven
      // waarde wordt hier altijd genegeerd
      delete data.VERWIJDERD;
      delete data.LAATSTE_AANPASSING;
      delete data.ID;
      delete data.GUID;

      // Registratie moet uniek zijn, dus spaties verwijderen om te voorkomen dat er meerdere vliegtuigen met dezelfde registratie bestaan.
      // Bij UpdateObject is REGISTRATIE optioneel (een partiële update kan het veld weglaten), dus enkel trimmen als het is meegegeven.
      if (data.REGISTRATIE !== undefined) {
         data.REGISTRATIE = data.REGISTRATIE.trim();

         // de kolom is VarChar(8), te lang gaf een kale database fout. Zelfde grenzen als in de schema documentatie
         // (@minLength 4, @maxLength 8) en als registratieGeldig() in Pegasus
         if (data.REGISTRATIE.length < 4 || data.REGISTRATIE.length > 8)
            throw new HttpException("REGISTRATIE moet 4 tot 8 tekens lang zijn", HttpStatus.BAD_REQUEST);

         // formaat zoals PH-123 of D-KABC; bewust [A-Za-z] en niet [A-z], want dat staat ook een aantal leestekens toe
         if (!/^[A-Za-z]+-[A-Za-z0-9]+$/.test(data.REGISTRATIE))
            throw new HttpException("REGISTRATIE is onjuist", HttpStatus.BAD_REQUEST);
      }

      return data as Prisma.RefVliegtuigUncheckedCreateInput | Prisma.RefVliegtuigUncheckedUpdateInput;
   }

   //------------- Specifieke endpoints staan hieronder --------------------//

   // controleer of de gebruiker toegang heeft tot de data van Vliegtuigen/GetObject
   private heeftDataToegangGetObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Vliegtuigen/GetObjects
   private heeftDataToegangGetObjects(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Vliegtuigen/AddObject
   private heeftDataToegangAddObject(currentUser: RefLid, data: CreateRefVliegtuigDto): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // een clubkist aanmaken mag alleen de beheerder of een technicus, zelfde regel als heeftDataToegangUpdateObject
      if (data.CLUBKIST === true && !this.permissieService.isBeheerder(currentUser) && !this.permissieService.isTechnicus(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Vliegtuigen/UpdateObject
   private async heeftDataToegangUpdateObject(currentUser: RefLid, id: number, data: UpdateRefVliegtuigDto): Promise<void>
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // een clubkist mag alleen door de beheerder of een technicus aangepast worden. Dat geldt ook voor het omzetten
      // van een privékist naar een clubkist
      if (this.permissieService.isBeheerder(currentUser) || this.permissieService.isTechnicus(currentUser))
         return;

      const vliegtuig = await this.vliegtuigenService.GetObject(id);
      if (vliegtuig.CLUBKIST || data.CLUBKIST === true)
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Vliegtuigen/DeleteObject
   private heeftDataToegangDeleteObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // alleen de beheerder
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Vliegtuigen/RemoveObject
   private heeftDataToegangRemoveObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // alleen de beheerder; zelfde rechten als DeleteObject
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Vliegtuigen/RestoreObject
   private heeftDataToegangRestoreObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // alleen de beheerder
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }
}
