import {Body, Controller, Get, HttpCode, HttpStatus, Logger, Post, Query, UseGuards, HttpException} from '@nestjs/common';
import {FacturenService} from "./facturen.service";
import {PermissieService} from "../authorisatie/permissie.service";
import {
   HeliosController,
   HeliosCreateObject, HeliosDeleteObject,
   HeliosGetObject,
   HeliosGetObjects, HeliosRemoveObject, HeliosRestoreObject,
   HeliosUpdateObject
} from "../../core/controllers/helios/helios.controller";
import {FactuurResponse} from "./FactuurResponse";
import {CurrentUser} from "../login/current-user.decorator";
import {avatarUrl, BaseUrl} from "../../core/helpers/AvatarUrl";
import {Prisma, RefLid} from "@prisma/client";
import {GetObjectsOperFacturenResponse} from "./GetObjectsOperFacturenResponse";
import {GetObjectsOperFacturenRequest} from "./GetObjectsOperFacturenRequest";
import {IHeliosGetObjectsResponse} from "../../core/DTO/IHeliosGetObjectsResponse";
import {CreateOperFactuurDto} from "../../generated/nestjs-dto/create-operFactuur.dto";
import {UpdateOperFactuurDto} from "../../generated/nestjs-dto/update-operFactuur.dto";
import {ApiBasicAuth, ApiExtraModels, ApiOperation, ApiResponse, ApiTags, getSchemaPath} from "@nestjs/swagger";
import {AuthGuard} from "@nestjs/passport";
import {safeStringify} from "../../core/helpers/LogHelper";
import {bodyHeeftData} from "../../core/helpers/RequestGuards";
import {NogTeFacturerenRequest} from "./NogTeFacturerenRequest";
import {NogTeFacturerenResponse} from "./NogTeFacturerenResponse";
import {AanmakenFacturenRequest} from "./AanmakenFacturenRequest";
import {UploadFactuurRequest} from "./UploadFactuurRequest";
import {UploadTransactieFactuurRequest} from "./UploadTransactieFactuurRequest";

import {LedenService} from "../leden/leden.service";
@Controller('Facturen')
@ApiTags('Facturen')
export class FacturenController  extends HeliosController
{
   private readonly logger = new Logger(FacturenController.name);

   constructor(private readonly FacturenService: FacturenService,
               private readonly permissieService:PermissieService,
               private readonly ledenService: LedenService)
   {
      super()
   }

   @HeliosGetObject(FactuurResponse)
   async GetObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<FactuurResponse>
   {
      this.logger.verbose(`FacturenController.GetObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Facturen.GetObject');
      const id = await this.FacturenService.Guid2Id(guid);
      this.heeftDataToegangGetObject(currentUser);
      const obj = await this.FacturenService.GetObject(id);
      return this.FacturenService.MaakFactuurResponse(obj);
   }

   @HeliosGetObjects(GetObjectsOperFacturenResponse)
   async GetObjects(
      @CurrentUser() currentUser: RefLid,
      @Query() queryParams: GetObjectsOperFacturenRequest): Promise<IHeliosGetObjectsResponse<GetObjectsOperFacturenResponse>>
   {
      this.logger.verbose(`FacturenController.GetObjects(${safeStringify({currentUser, queryParams})})`);
      this.permissieService.heeftToegang(currentUser, 'Facturen.GetObjects');
      queryParams.LID_ID = await this.ledenService.Guids2Ids(queryParams.LID_GUID);
      await this.FacturenService.ParamsGuids2Ids(queryParams);
      this.heeftDataToegangGetObjects(currentUser);
      return await this.FacturenService.GetObjects(queryParams);
   }

   @HeliosCreateObject(CreateOperFactuurDto, FactuurResponse)
   // NAAM wordt afgeleid van het gekoppelde lid (LID_ID) - service werpt dit als dat lid niet bestaat
   @ApiResponse({status: HttpStatus.NOT_FOUND, description: 'Lid (LID_ID) niet gevonden.'})
   async AddObject(
      @CurrentUser() currentUser: RefLid,
      @Body() data: CreateOperFactuurDto): Promise<FactuurResponse>
   {
      this.logger.verbose(`FacturenController.AddObject(${safeStringify({currentUser, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Facturen.AddObject');
      this.heeftDataToegangAddObject(currentUser);
      bodyHeeftData(data);

      const insert = await this.normaliserenData(data) as Prisma.OperFactuurUncheckedCreateInput;
      const obj = await this.FacturenService.AddObject(insert, currentUser.ID);
      return this.FacturenService.MaakFactuurResponse(obj);
   }

   @HeliosUpdateObject(UpdateOperFactuurDto, FactuurResponse)
   // Facturen-specifiek: een reeds geuploade factuur (FACTUUR_NUMMER gezet) mag niet meer verwijderd worden
   @ApiResponse({status: HttpStatus.METHOD_NOT_ALLOWED, description: 'Factuur is reeds geupload, kan niet meer verwijderd worden.'})
   async UpdateObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string, @Body() data: UpdateOperFactuurDto): Promise<FactuurResponse>
   {
      this.logger.verbose(`FacturenController.UpdateObject(${safeStringify({currentUser, guid, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Facturen.UpdateObject');
      const id = await this.FacturenService.Guid2Id(guid ?? data.GUID);   // de GUID uit de query of de body
      this.heeftDataToegangUpdateObject(currentUser);
      bodyHeeftData(data);

      const update = await this.normaliserenData(data) as Prisma.OperFactuurUncheckedUpdateInput;
      const obj = await this.FacturenService.UpdateObject(id, update, currentUser.ID);
      return this.FacturenService.MaakFactuurResponse(obj);
   }

   @HeliosDeleteObject()
   // Facturen-specifiek: een reeds geuploade factuur (FACTUUR_NUMMER gezet) mag niet meer verwijderd worden
   @ApiResponse({status: HttpStatus.METHOD_NOT_ALLOWED, description: 'Factuur is reeds geupload, kan niet meer verwijderd worden.'})
   async DeleteObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`FacturenController.DeleteObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Facturen.DeleteObject');
      const id = await this.FacturenService.Guid2Id(guid);
      this.heeftDataToegangDeleteObject(currentUser);

      const data: Prisma.OperFactuurUncheckedUpdateInput = {
         VERWIJDERD: true
      }
      await this.FacturenService.UpdateObject(id, data, currentUser.ID);
   }

   @HeliosRemoveObject()
   async RemoveObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`FacturenController.RemoveObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Facturen.RemoveObject');
      const id = await this.FacturenService.Guid2Id(guid);
      this.heeftDataToegangRemoveObject(currentUser);
      await this.FacturenService.RemoveObject(id, currentUser.ID);
   }

   @HeliosRestoreObject()
   async RestoreObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`FacturenController.RestoreObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Facturen.RestoreObject');
      const id = await this.FacturenService.Guid2Id(guid);
      this.heeftDataToegangRestoreObject(currentUser);

      const data: Prisma.OperFactuurUncheckedUpdateInput = {
         VERWIJDERD: false
      }
      await this.FacturenService.UpdateObject(id, data, currentUser.ID);
   }

   @Get('NogTeFactureren')
   @ApiBasicAuth()
   @UseGuards(AuthGuard(['jwt', 'basic-auth']))
   @ApiExtraModels(NogTeFacturerenResponse)
   @ApiOperation({summary: 'Leden die nog geen factuur hebben voor het opgegeven jaar.'})
   @ApiResponse({status: HttpStatus.BAD_REQUEST, description: 'Verkeerde input data.'})
   @ApiResponse({status: HttpStatus.NOT_MODIFIED, description: 'Data is ongewijzigd.'})
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Geen toegang.'})
   @ApiResponse({
      status: HttpStatus.OK, description: 'Data opgehaald.', schema: {
         type: 'object',
         properties: {
            dataset: {type: 'array', items: {$ref: getSchemaPath(NogTeFacturerenResponse)}},
            totaal: {type: 'number'},
            hash: {type: 'string'},
         }
      }
   })
   async NogTeFactureren(
      @CurrentUser() currentUser: RefLid,
      @BaseUrl() basis: string,
      @Query() queryParams: NogTeFacturerenRequest): Promise<IHeliosGetObjectsResponse<NogTeFacturerenResponse>>
   {
      this.logger.verbose(`FacturenController.NogTeFactureren(${safeStringify({currentUser, queryParams})})`);
      this.permissieService.heeftToegang(currentUser, 'Facturen.NogTeFactureren');
      this.heeftDataToegangNogTeFactureren(currentUser);
      const result = await this.FacturenService.NogTeFactureren(queryParams.JAAR, queryParams.HASH);
      // AVATAR als URL voor het adres van dit request, zie AvatarUrl.ts
      result.dataset = result.dataset.map(lid => ({...lid, AVATAR: avatarUrl(lid.AVATAR, basis) ?? null}));
      return result;
   }

   @Post('AanmakenFacturen')
   @ApiBasicAuth()
   @UseGuards(AuthGuard(['jwt', 'basic-auth']))
   @ApiExtraModels(FactuurResponse)
   @ApiOperation({summary: 'Maak voor elk opgegeven lid een contributiefactuur aan op basis van het lidmaatschapstype.'})
   @ApiResponse({status: HttpStatus.BAD_REQUEST, description: 'Verkeerde input data.'})
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Geen toegang.'})
   @ApiResponse({status: HttpStatus.NOT_FOUND, description: 'Lid, lidtype, of contributiebedrag niet gevonden.'})
   @ApiResponse({
      status: HttpStatus.CREATED, description: 'Facturen aangemaakt.',
      schema: {type: 'array', items: {$ref: getSchemaPath(FactuurResponse)}}
   })
   async AanmakenFacturen(
      @CurrentUser() currentUser: RefLid,
      @Body() data: AanmakenFacturenRequest): Promise<FactuurResponse[]>
   {
      this.logger.verbose(`FacturenController.AanmakenFacturen(${safeStringify({currentUser, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Facturen.AanmakenFacturen');
      data.LID_ID = await this.ledenGuids2Ids(data.LID_GUID);
      this.heeftDataToegangAanmakenFacturen(currentUser);
      bodyHeeftData(data);
      const facturen = await this.FacturenService.AanmakenFacturen(data.JAAR, data.LID_ID, currentUser.ID);
      return facturen.map((factuur) => this.FacturenService.MaakFactuurResponse(factuur));
   }

   @Post('UploadFactuur')
   @HttpCode(HttpStatus.ACCEPTED)
   @ApiBasicAuth()
   @UseGuards(AuthGuard(['jwt', 'basic-auth']))
   @ApiOperation({summary: 'Publiceert een MQTT bericht met de factuurgegevens van een bestaande factuur, voor verwerking door het externe interface-proces.'})
   @ApiResponse({status: HttpStatus.BAD_REQUEST, description: 'Verkeerde input data.'})
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Geen toegang.'})
   @ApiResponse({status: HttpStatus.NOT_FOUND, description: 'Factuur niet gevonden.'})
   @ApiResponse({status: HttpStatus.ACCEPTED, description: 'Bericht gepubliceerd op de MQTT bus.'})
   async UploadFactuur(
      @CurrentUser() currentUser: RefLid,
      @Body() data: UploadFactuurRequest): Promise<void>
   {
      this.logger.verbose(`FacturenController.UploadFactuur(${safeStringify({currentUser, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Facturen.UploadFactuur');
      data.ID = await this.FacturenService.Guid2Id(data.GUID);
      this.heeftDataToegangUploadFactuur(currentUser);
      bodyHeeftData(data);
      await this.FacturenService.UploadFactuur(data.ID);
   }

   @Post('UploadTransactieFactuur')
   @HttpCode(HttpStatus.ACCEPTED)
   @ApiBasicAuth()
   @UseGuards(AuthGuard(['jwt', 'basic-auth']))
   @ApiOperation({summary: 'Publiceert een MQTT bericht met de niet-gefactureerde DDWV-transacties van een lid op een vliegdag, voor verwerking door het externe interface-proces.'})
   @ApiResponse({status: HttpStatus.BAD_REQUEST, description: 'Verkeerde input data.'})
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Geen toegang.'})
   @ApiResponse({status: HttpStatus.NOT_FOUND, description: 'Lid of te factureren transacties niet gevonden.'})
   @ApiResponse({status: HttpStatus.ACCEPTED, description: 'Bericht gepubliceerd op de MQTT bus.'})
   async UploadTransactieFactuur(
      @CurrentUser() currentUser: RefLid,
      @Body() data: UploadTransactieFactuurRequest): Promise<void>
   {
      this.logger.verbose(`FacturenController.UploadTransactieFactuur(${safeStringify({currentUser, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Facturen.UploadTransactieFactuur');
      data.LID_ID = await this.ledenService.Guid2Id(data.LID_GUID);
      this.heeftDataToegangUploadTransactieFactuur(currentUser);
      bodyHeeftData(data);
      await this.FacturenService.UploadTransactieFactuur(data.LID_ID, data.DATUM);
   }

   // gedeelde verwerking van AddObject en UpdateObject: verwijdert de niet-instelbare velden
   private async normaliserenData(
      data: CreateOperFactuurDto | UpdateOperFactuurDto): Promise<Prisma.OperFactuurUncheckedCreateInput | Prisma.OperFactuurUncheckedUpdateInput>
   {
      // VERWIJDERD, LAATSTE_AANPASSING en ID zijn nooit direct instelbaar door de client - ook al accepteert de
      // DTO ze (zodat een eerder opgehaald record ongewijzigd teruggestuurd kan worden), een meegegeven
      // waarde wordt hier altijd genegeerd
      delete data.VERWIJDERD;
      delete data.LAATSTE_AANPASSING;
      delete data.ID;
      delete data.GUID;

      return data as Prisma.OperFactuurUncheckedCreateInput | Prisma.OperFactuurUncheckedUpdateInput;
   }

   // de IDs van de leden in LID_GUID. Anders dan bij een zoekfilter is een onbekende GUID hier een fout (404): er
   // wordt voor ieder opgegeven lid een factuur gemaakt, een lid mag niet stilletjes ontbreken
   private async ledenGuids2Ids(guids: string[]): Promise<number[]>
   {
      const uniek = [...new Set(guids)];
      const ids = await this.ledenService.Guids2Ids(uniek) ?? [];
      if (ids.length !== uniek.length)
         throw new HttpException("Een of meer leden in LID_GUID niet gevonden", HttpStatus.NOT_FOUND);
      return ids;
   }

   //------------- Specifieke endpoints staan hieronder --------------------//

   // controleer of de gebruiker toegang heeft tot de data van Facturen/GetObject
   private heeftDataToegangGetObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Facturen/GetObjects
   private heeftDataToegangGetObjects(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Facturen/AddObject
   private heeftDataToegangAddObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Facturen/UpdateObject
   private heeftDataToegangUpdateObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Facturen/DeleteObject
   private heeftDataToegangDeleteObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Facturen/RemoveObject
   private heeftDataToegangRemoveObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // definitief verwijderen alleen door de beheerder, ook als de permissietabel (ref_permissie) RemoveObject
      // aan een andere rol geeft
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Facturen/RestoreObject
   private heeftDataToegangRestoreObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Facturen/NogTeFactureren
   private heeftDataToegangNogTeFactureren(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Facturen/AanmakenFacturen
   private heeftDataToegangAanmakenFacturen(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Facturen/UploadFactuur
   private heeftDataToegangUploadFactuur(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Facturen/UploadTransactieFactuur
   private heeftDataToegangUploadTransactieFactuur(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }
}
