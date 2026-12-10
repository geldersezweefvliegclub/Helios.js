import {Body, Controller, Get, HttpStatus, Logger, Query, UseGuards, HttpException} from '@nestjs/common';
import {
   HeliosController,
   HeliosCreateObject, HeliosDeleteObject,
   HeliosGetObject,
   HeliosGetObjects, HeliosRemoveObject, HeliosRestoreObject, HeliosUpdateObject
} from "../../core/controllers/helios/helios.controller";
import {PermissieService} from "../authorisatie/permissie.service";
import {CurrentUser} from "../login/current-user.decorator";
import {Prisma, RefCompetentie, RefLid} from "@prisma/client";
import {GetObjectsRefCompetentiesResponse} from "./GetObjectsRefCompetentiesResponse";
import {GetObjectsRefCompetentiesRequest} from "./GetObjectsRefCompetentiesRequest";
import {IHeliosGetObjectsResponse} from "../../core/DTO/IHeliosGetObjectsResponse";
import {CompetentiesService} from "./competenties.service";
import {RefCompetentieDto} from "../../generated/nestjs-dto/refCompetentie.dto";
import {CreateRefCompetentieDto} from "../../generated/nestjs-dto/create-refCompetentie.dto";
import {UpdateRefCompetentieDto} from "../../generated/nestjs-dto/update-refCompetentie.dto";
import {ApiBasicAuth, ApiExtraModels, ApiOperation, ApiResponse, ApiTags, getSchemaPath} from "@nestjs/swagger";
import {CompetentiesBoomResponse} from "./CompetentiesBoomResponse";
import {AuthGuard} from "@nestjs/passport";
import {TypesService} from "../types/types.service";
import {Boom} from "../../core/helpers/Boom";
import {TypesGroep} from "../../core/enums/TypesGroep";
import {safeStringify} from "../../core/helpers/LogHelper";
import {bodyHeeftData} from "../../core/helpers/RequestGuards";

@Controller('Competenties')
@ApiTags('Competenties')
export class CompetentiesController extends HeliosController
{
   private readonly logger = new Logger(CompetentiesController.name);

   constructor(private readonly typesService: TypesService,
               private readonly competentiesService: CompetentiesService,
               private readonly permissieService:PermissieService)
   {
      super()
   }

   @HeliosGetObject(RefCompetentieDto)
   async GetObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<RefCompetentieDto>
   {
      this.logger.verbose(`CompetentiesController.GetObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Competenties.GetObject');
      const id = await this.typesService.Guid2Id(guid);
      this.heeftDataToegangGetObject(currentUser);
      return await this.competentiesService.GetObject(id);
   }

   @HeliosGetObjects(GetObjectsRefCompetentiesResponse)
      async GetObjects(
      @CurrentUser() currentUser: RefLid,
      @Query() queryParams: GetObjectsRefCompetentiesRequest): Promise<IHeliosGetObjectsResponse<GetObjectsRefCompetentiesResponse>>
   {
      this.logger.verbose(`CompetentiesController.GetObjects(${safeStringify({currentUser, queryParams})})`);
      // controleer of de gebruiker de juiste rechten heeft
      this.permissieService.heeftToegang(currentUser, 'Competenties.GetObjects');
      await this.competentiesService.ParamsGuids2Ids(queryParams);
      this.heeftDataToegangGetObjects(currentUser);

      // haal de objects op uit de database op basis van de query parameters
      return await this.competentiesService.GetObjects (queryParams);
   }

   @HeliosCreateObject(CreateRefCompetentieDto, RefCompetentieDto)
   async AddObject(
      @CurrentUser() currentUser: RefLid,
      @Body() data: CreateRefCompetentieDto): Promise<RefCompetentieDto>
   {
      this.logger.verbose(`CompetentiesController.AddObject(${safeStringify({currentUser, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Competenties.AddObject');
      this.heeftDataToegangAddObject(currentUser);
      bodyHeeftData(data);

      const insert = await this.normaliserenData(data) as Prisma.RefCompetentieUncheckedCreateInput;
      return await this.competentiesService.AddObject(insert, currentUser.ID);
   }

   @HeliosUpdateObject(UpdateRefCompetentieDto, RefCompetentieDto)
   async UpdateObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string, @Body() data: UpdateRefCompetentieDto): Promise<RefCompetentie>
   {
      this.logger.verbose(`CompetentiesController.UpdateObject(${safeStringify({currentUser, guid, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Competenties.UpdateObject');
      const id = await this.typesService.Guid2Id(guid ?? data.GUID);   // de GUID uit de query of de body
      this.heeftDataToegangUpdateObject(currentUser);
      bodyHeeftData(data);

      const update = await this.normaliserenData(data) as Prisma.RefCompetentieUncheckedUpdateInput;
      return await this.competentiesService.UpdateObject(id, update, currentUser.ID);
   }

   @HeliosDeleteObject()
   async DeleteObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`CompetentiesController.DeleteObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Competenties.DeleteObject');
      const id = await this.typesService.Guid2Id(guid);
      this.heeftDataToegangDeleteObject(currentUser);

      const data: Prisma.RefCompetentieUncheckedUpdateInput = {
         VERWIJDERD: true
      }
      await this.competentiesService.UpdateObject(id, data, currentUser.ID);
   }

   @HeliosRemoveObject()
   async RemoveObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`CompetentiesController.RemoveObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Competenties.RemoveObject');
      const id = await this.typesService.Guid2Id(guid);
      this.heeftDataToegangRemoveObject(currentUser);
      await this.competentiesService.RemoveObject(id, currentUser.ID);
   }

   @HeliosRestoreObject()
   async RestoreObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`CompetentiesController.RestoreObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Competenties.RestoreObject');
      const id = await this.typesService.Guid2Id(guid);
      this.heeftDataToegangRestoreObject(currentUser);

      const data: Prisma.RefCompetentieUncheckedUpdateInput = {
         VERWIJDERD: false
      }
      await this.competentiesService.UpdateObject(id, data, currentUser.ID);
   }

   //------------- Specifieke endpoints staan hieronder --------------------//

   @Get("CompetentiesBoom")
   @ApiExtraModels(CompetentiesBoomResponse)
   @ApiBasicAuth()
   @UseGuards(AuthGuard(['jwt', 'basic-auth']))
   @ApiOperation({ summary: 'Boom van alle competenties.' })
   @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Verkeerde input data.' })
   @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Geen toegang.' })
   @ApiResponse({ status: HttpStatus.OK, description: 'Data opgehaald.',   schema: {
      type: 'object',
      properties:
         {
            items: {$ref: getSchemaPath(CompetentiesBoomResponse)},
         }
   }})
   async CompetentiesBoom(
      @CurrentUser() currentUser: RefLid): Promise<CompetentiesBoomResponse[]>
   {
      this.logger.verbose(`CompetentiesController.CompetentiesBoom(${safeStringify({currentUser})})`);
      this.permissieService.heeftToegang(currentUser, 'Competenties.CompetentiesBoom');
      this.heeftDataToegangCompetentiesBoom(currentUser);

      const retValue: CompetentiesBoomResponse[] = [];

      const blokken = await this.typesService.GetObjects({GROEP: TypesGroep.Opleidingsblok})
      for (let i=0 ; i < blokken.totaal ; i++)
      {
         const blok = blokken.dataset[i];
         const records = await this.competentiesService.GetObjects ({LEERFASE_ID: blok.ID});

         // alle toplevel (OUDER_ID) == null laten verwijzen naar de wortel
         const dataset =  records.dataset.map((item) =>
            item.OUDER_ID == null ? { ...item, OUDER_ID: -1 } : item
         );

         // van het type maken we een kunstmatig competentie record om zo de boom te kunnen bouwen
         dataset.push({
            ID: -1,
            GUID: blok.GUID,        // kunstmatig record, de GUID van het opleidingsblok
            LEERFASE_ID: blok.ID,
            VOLGORDE: blok.SORTEER_VOLGORDE,
            OMSCHRIJVING : blok.OMSCHRIJVING,
            OUDER_ID: undefined,

            BLOK: undefined,
            DOCUMENTATIE: undefined,
            GELDIGHEID: false,
            // todo check dit: false is niet correct aangezien score een int is van 1-5
            SCORE: undefined,
            VERWIJDERD: false,
            LAATSTE_AANPASSING: undefined
         })

         retValue.push(Boom.bouwBoom<CompetentiesBoomResponse>(dataset));
      }

      return Promise.resolve(retValue);
   }

   // gedeelde verwerking van AddObject en UpdateObject: verwijdert de niet-instelbare velden
   // (LEERFASE_ID is al een kale scalaire FK-kolom op het model, dus die kan ongewijzigd mee)
   private async normaliserenData(
      data: CreateRefCompetentieDto | UpdateRefCompetentieDto): Promise<Prisma.RefCompetentieUncheckedCreateInput | Prisma.RefCompetentieUncheckedUpdateInput>
   {
      // VERWIJDERD, LAATSTE_AANPASSING en ID zijn nooit direct instelbaar door de client - ook al accepteert de
      // DTO ze (zodat een eerder opgehaald record ongewijzigd teruggestuurd kan worden), een meegegeven
      // waarde wordt hier altijd genegeerd
      delete data.VERWIJDERD;
      delete data.LAATSTE_AANPASSING;
      delete data.ID;
      delete data.GUID;

      return data as Prisma.RefCompetentieUncheckedCreateInput | Prisma.RefCompetentieUncheckedUpdateInput;
   }

   // controleer of de gebruiker toegang heeft tot de data van Competenties/GetObject
   private heeftDataToegangGetObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Competenties/GetObjects
   private heeftDataToegangGetObjects(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Competenties/AddObject
   private heeftDataToegangAddObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Competenties/UpdateObject
   private heeftDataToegangUpdateObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Competenties/DeleteObject
   private heeftDataToegangDeleteObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Competenties/RemoveObject
   private heeftDataToegangRemoveObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // definitief verwijderen alleen door de beheerder, ook als de permissietabel (ref_permissie) RemoveObject
      // aan een andere rol geeft
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Competenties/RestoreObject
   private heeftDataToegangRestoreObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Competenties/CompetentiesBoom
   private heeftDataToegangCompetentiesBoom(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }
}
