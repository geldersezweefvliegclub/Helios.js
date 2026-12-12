import {
   Body,
   Controller, Get, Header, HttpCode, Post,
   HttpException,
   HttpStatus,
   Logger,
   Query, UseGuards, UseInterceptors
} from '@nestjs/common';
import {NoFilesInterceptor} from "@nestjs/platform-express";
import {Prisma, RefLid} from '@prisma/client';
import {IHeliosGetObjectsResponse} from "../../core/DTO/IHeliosGetObjectsResponse";
import {
   HeliosController, HeliosCreateObject, HeliosDeleteObject,
   HeliosGetObject, HeliosGetObjects, HeliosRemoveObject,
   HeliosRestoreObject, HeliosUpdateObject
} from "../../core/controllers/helios/helios.controller";
import {LedenService} from "./leden.service";
import {RefLidDto} from "../../generated/nestjs-dto/refLid.dto";
import { GetObjectsRefLedenRequest} from "./GetObjectsRefLedenRequest";
import {CreateRefLidDto} from "../../generated/nestjs-dto/create-refLid.dto";
import {UpdateRefLidDto} from "../../generated/nestjs-dto/update-refLid.dto";
import {GetObjectsRefLedenResponse} from "./GetObjectsRefLedenResponse";
import {ApiBasicAuth, ApiConsumes, ApiExtraModels, ApiOperation, ApiResponse, ApiTags, getSchemaPath} from "@nestjs/swagger";
import {CurrentUser} from "../login/current-user.decorator";
import {avatarBestandsnaam, avatarUrl, BaseUrl} from "../../core/helpers/AvatarUrl";
import {PermissieService} from "../authorisatie/permissie.service";
import {AuthGuard} from "@nestjs/passport";
import {VerjaardagenResponse} from "./VerjaardagenResponse";
import {NieuwLidNummerRequest} from "./NieuwLidNummerRequest";
import {NieuwLidNummerResponse} from "./NieuwLidNummerResponse";
import {UploadAvatarRequest} from "./UploadAvatarRequest";
import {LidType} from "../../core/enums/LidType";
import {Rol, RolKolom} from "../../core/enums/Rol";
import {safeStringify} from "../../core/helpers/LogHelper";
import {parseDateOnly, toDateOnly} from "../../core/helpers/TimeDate";
import {bodyHeeftData} from "../../core/helpers/RequestGuards";
import { hash } from "bcryptjs";

@Controller('Leden')
@ApiTags('Leden')
export class LedenController extends HeliosController
{
   private readonly logger = new Logger(LedenController.name);

   constructor(private readonly ledenService: LedenService,
               private readonly permissieService:PermissieService)
   {
      super()
   }

   @HeliosGetObject(RefLidDto)
   async GetObject(
      @CurrentUser() currentUser: RefLid,
      @BaseUrl() basis: string,
      @Query('GUID') guid: string): Promise<RefLidDto>
   {
      this.logger.verbose(`LedenController.GetObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Leden.GetObject');
      const id = await this.ledenService.Guid2Id(guid);
      this.heeftDataToegangGetObject(currentUser, id);
      const obj =  await this.ledenService.GetObject(id);
      return this.naarClient(obj, currentUser, basis);
   }

   @HeliosGetObjects(GetObjectsRefLedenResponse)
   async GetObjects(
      @CurrentUser() currentUser: RefLid,
      @BaseUrl() basis: string,
      @Query() queryParams: GetObjectsRefLedenRequest): Promise<IHeliosGetObjectsResponse<GetObjectsRefLedenResponse>>
   {
      this.logger.verbose(`LedenController.GetObjects(${safeStringify({currentUser, queryParams})})`);
      this.permissieService.heeftToegang(currentUser, 'Leden.GetObjects');
      await this.ledenService.ParamsGuids2Ids(queryParams);
      this.heeftDataToegangGetObjects(currentUser);

      // een DDWV-only lid krijgt een smallere beperking (enkel DDWV leden/crew) dan een gewoon lid (alle "clubleden" types)
      if (this.permissieService.isDDWVer(currentUser)) {
         queryParams.DDWV_BEPERKING = true;
      }
      else if (!this.permissieService.isBeheerderDDWV(currentUser) && !this.permissieService.heeftOnbeperkteDataToegang(currentUser) && !this.permissieService.isStarttoren(currentUser)) {
         const toegestaneTypes = [
            LidType.Student, LidType.Erelid, LidType.Lid, LidType.Jeugdlid,
            LidType.PrivateOwner, LidType.Veteraan, LidType.Donateur, LidType.DDWV,
         ];
         queryParams.TYPES = queryParams.TYPES
            ? queryParams.TYPES.filter(t => toegestaneTypes.includes(t))
            : toegestaneTypes;
      }

      // haal de objects op uit de database op basis van de query parameters
      const objs = await this.ledenService.GetObjects (queryParams);

      // verwijder de privacygevoelige data uit de response, ook extra velden
      objs.dataset = objs.dataset.map(obj => this.naarClient(obj, currentUser, basis) as GetObjectsRefLedenResponse);
      return objs;
   }

   @HeliosCreateObject(CreateRefLidDto, RefLidDto)
   // NAAM (of ACHTERNAAM) en LIDTYPE_ID zijn verplicht (BAD_REQUEST), LIDNR/INLOGNAAM/GMAIL moeten uniek zijn (CONFLICT)
   async AddObject(
      @CurrentUser() currentUser: RefLid,
      @BaseUrl() basis: string,
      @Body() data: CreateRefLidDto): Promise<RefLidDto>
   {
      this.logger.verbose(`LedenController.AddObject(${safeStringify({currentUser, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Leden.AddObject');
      this.heeftDataToegangAddObject(currentUser);
      bodyHeeftData(data);

      if (!data.NAAM && !data.ACHTERNAAM)
         throw new HttpException(`NAAM is verplicht`, HttpStatus.BAD_REQUEST);
      if (!data.LIDTYPE_ID)
         throw new HttpException(`Lidtype is verplicht`, HttpStatus.BAD_REQUEST);

      const insert = await this.normaliserenData(data, true, currentUser, true, basis) as Prisma.RefLidUncheckedCreateInput;
      const obj = await this.ledenService.AddObject(insert, currentUser.ID);
      return this.naarClient(obj, currentUser, basis);
   }

   @HeliosUpdateObject(UpdateRefLidDto, RefLidDto)
   // LIDNR/INLOGNAAM/GMAIL moeten uniek zijn (CONFLICT) - staat al generiek in HeliosUpdateObject
   async UpdateObject(
      @CurrentUser() currentUser: RefLid,
      @BaseUrl() basis: string,
      @Query('GUID') guid: string, @Body() data: UpdateRefLidDto): Promise<RefLid>
   {
      this.logger.verbose(`LedenController.UpdateObject(${safeStringify({currentUser, guid, data})})`);
      this.permissieService.heeftToegang(currentUser, 'Leden.UpdateObject');
      const id = await this.ledenService.Guid2Id(guid ?? data.GUID);   // de GUID uit de query of de body
      this.heeftDataToegangUpdateObject(currentUser, id);
      bodyHeeftData(data);

      const ikBenHetZelf = currentUser.ID === id;
      const dbLid = await this.ledenService.GetObject(id).catch(() => undefined);
      const update = await this.normaliserenData(data, false, currentUser, ikBenHetZelf, basis, dbLid) as Prisma.RefLidUncheckedUpdateInput;
      const obj = await this.ledenService.UpdateObject(id, update, currentUser.ID);
      return this.naarClient(obj, currentUser, basis);
   }

   @HeliosDeleteObject()
   async DeleteObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`LedenController.DeleteObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Leden.DeleteObject');
      const id = await this.ledenService.Guid2Id(guid);
      this.heeftDataToegangDeleteObject(currentUser);

      const data: Prisma.RefLidUpdateInput = {
         VERWIJDERD: true
      }
      await this.ledenService.UpdateObject(id, data, currentUser.ID);
   }

   @HeliosRemoveObject()
   async RemoveObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`LedenController.RemoveObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Leden.RemoveObject');
      const id = await this.ledenService.Guid2Id(guid);
      this.heeftDataToegangRemoveObject(currentUser);
      if (currentUser.ID === id) {
         throw new HttpException(`Je kunt jezelf niet verwijderen`, HttpStatus.UNAUTHORIZED);
      }
      await this.ledenService.RemoveObject(id, currentUser.ID);
   }

   @HeliosRestoreObject()
   async RestoreObject(
      @CurrentUser() currentUser: RefLid,
      @Query('GUID') guid: string): Promise<void>
   {
      this.logger.verbose(`LedenController.RestoreObject(${safeStringify({currentUser, guid})})`);
      this.permissieService.heeftToegang(currentUser, 'Leden.RestoreObject');
      const id = await this.ledenService.Guid2Id(guid);
      this.heeftDataToegangRestoreObject(currentUser);

      const data: Prisma.RefLidUpdateInput = {
         VERWIJDERD: false
      }
      await this.ledenService.UpdateObject(id, data, currentUser.ID);
   }


   // verwijder de privacygevoelige data uit de response
   privacyMask<T extends Omit<RefLid, 'TEGOED'>>(obj: T, currentUser: RefLid): T
   {
      const ikBenHetZelf = this.permissieService.ikBenHetZelf(obj, currentUser);
      const isBeheerder = this.permissieService.isBeheerder(currentUser);
      const isBeheerderDDWV = this.permissieService.isBeheerderDDWV(currentUser);
      const isInstructeur = this.permissieService.isInstructeur(currentUser);
      const isCIMT = this.permissieService.isCIMT(currentUser);
      const isStarttoren = this.permissieService.isStarttoren(currentUser);
      const isRooster = this.permissieService.isRooster(currentUser);
      const isSysteemAccount = this.permissieService.isSysteemAccount(currentUser);

      this.logger.verbose(`LedenController.privacyMask(${safeStringify({obj, currentUser})})`);
      if (!ikBenHetZelf && !isBeheerder && !isBeheerderDDWV) {
         // verwijder de geheime info uit de response
         obj.INLOGNAAM = null;
      }

      obj.WACHTWOORD = null;

      // de privacy regels gelden niet voor een systeem account (helios-sync, helios2email, ...): die krijgt alle
      // gegevens van het lid, behalve wachtwoord en inlognaam
      if (isSysteemAccount) {
         return this.datumVelden(obj);
      }

      // startverbod mag alleen door beheerder, beheerder DDWV, instructeur, CIMT of starttoren worden
      // gezien. Of door het lid zelf natuurlijk
      if (!isBeheerder && !isBeheerderDDWV && !isInstructeur && !isCIMT && !isStarttoren && !ikBenHetZelf) {
         obj.STARTVERBOD = false;
      }

      // brevetnummer, knvvl nummer & zusterclub is alleen zichtbaar voor beheerders en beheerders DDWV, of het lid zelf
      if (!isBeheerder && !isBeheerderDDWV && !isCIMT && !ikBenHetZelf) {
         obj.BREVET_NUMMER = null;
         obj.KNVVL_LIDNUMMER = null;
         obj.ZUSTERCLUB_ID = null;
      }

      // buddy is alleen zichtbaar voor beheerders, instructeurs en CIMT, of het lid zelf
      if (!isBeheerder && !isInstructeur && !isCIMT && !ikBenHetZelf) {
          obj.BUDDY_ID = null;
          obj.BUDDY_ID2 = null;
      }

      // medical en noodnummer zijn onvoorwaardelijk verborgen voor niet-geprivilegieerde bekijkers - dit
      // staat los van de PRIVACY instelling van het lid zelf
      if (!isBeheerder && !isBeheerderDDWV && !isInstructeur && !isCIMT && !isStarttoren && !ikBenHetZelf) {
          obj.MEDICAL = null
          obj.NOODNUMMER = null
      }

      // DIENSTEN enkel zichtbaar voor beheerder, roostermaker, of het lid zelf
      if (!isBeheerder && !isRooster && !ikBenHetZelf) {
         obj.DIENSTEN = null;
      }

      // OPMERKINGEN enkel zichtbaar voor beheerder, instructeur, CIMT, roostermaker, of het lid zelf
      if (!isBeheerder && !isInstructeur && !isCIMT && !isRooster && !ikBenHetZelf) {
         obj.OPMERKINGEN = null;
      }

      // de PRIVACY instelling van het BEKEKEN lid OF van de kijker zelf bepaalt of onderstaande velden
      // gemaskeerd worden: een privacy-bewuste kijker
      // krijgt deze velden ook van ANDERE leden verborgen, niet alleen van zichzelf. Geprivilegieerde
      // bekijkers (beheerder, beheerder DDWV, instructeur, CIMT, starttoren) zien deze velden altijd
      if (!isBeheerder && !isBeheerderDDWV && !isInstructeur && !isCIMT && !isStarttoren && !ikBenHetZelf
         && (obj.PRIVACY === true || currentUser.PRIVACY === true))
      {
         obj.ADRES = "****";
         obj.POSTCODE = "****";
         obj.WOONPLAATS = "****";
         obj.TELEFOON = null
         obj.MOBIEL = null
         obj.GEBOORTE_DATUM = null
         obj.AVATAR = null;
         obj.LIDNR = null;
         obj.STATUSTYPE_ID = null;
      }

      return this.datumVelden(obj);
   }

   // GEBOORTE_DATUM en MEDICAL zijn datums zonder tijdscomponent, geef enkel de datum (yyyy-MM-dd) terug
   // het lid zoals de client het krijgt: privacyMask() en AVATAR als URL voor het adres van dit request
   private naarClient<T extends Omit<RefLid, 'TEGOED'>>(obj: T, currentUser: RefLid, basis: string): T
   {
      const result = this.privacyMask(obj, currentUser);
      result.AVATAR = avatarUrl(result.AVATAR, basis) ?? null;
      return result;
   }

   private datumVelden<T extends Omit<RefLid, 'TEGOED'>>(obj: T): T
   {
      obj.GEBOORTE_DATUM = toDateOnly(obj.GEBOORTE_DATUM) as unknown as Date;
      obj.MEDICAL = toDateOnly(obj.MEDICAL) as unknown as Date;
      return obj;
   }


   //------------- Specifieke endpoints staan hieronder --------------------//

   @Get("GetVerjaardagen")
   @ApiExtraModels(VerjaardagenResponse)
   @ApiBasicAuth()
   @UseGuards(AuthGuard(['jwt', 'basic-auth']))
   @ApiOperation({ summary: 'Komende verjaardagen.' })
   @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Verkeerde input data.' })
   @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Geen toegang.' })
   @ApiResponse({ status: HttpStatus.OK, description: 'Data opgehaald.',   schema: {
         type: 'object',
         properties:
            {
               items: {$ref: getSchemaPath(VerjaardagenResponse)},

            }
      }})
   async GetVerjaardagen(
      @CurrentUser() currentUser: RefLid,
      @Query('AANTAL') aantal?: number): Promise<VerjaardagenResponse[]>
   {
      this.logger.verbose(`LedenController.GetVerjaardagen(${safeStringify({currentUser, aantal})})`);
      this.permissieService.heeftToegang(currentUser, 'Leden.GetVerjaardagen');
      this.heeftDataToegangGetVerjaardagen(currentUser);

      // DDWV-only leden krijgen geen verjaardagen te zien
      if (this.permissieService.isDDWVer(currentUser))
         return [];

      const jarigen = await this.ledenService.GetVerjaardagen(aantal);

      // een gebruiker met PRIVACY aan ziet ook de naam en leeftijd van de jarigen niet,
      // behalve beheerder, systeem account, CIMT en instructeur
      const privacyMasker = currentUser.PRIVACY === true
         && !this.permissieService.heeftOnbeperkteDataToegang(currentUser)
         && !this.permissieService.isCIMT(currentUser)
         && !this.permissieService.isInstructeur(currentUser);

      if (privacyMasker)
      {
         jarigen.forEach(jarige =>
         {
            jarige.NAAM = "****";
            jarige.LEEFTIJD = undefined;
         });
      }

      return jarigen;
   }

   @Get("NieuwLidNummer")
   @ApiBasicAuth()
   @UseGuards(AuthGuard(['jwt', 'basic-auth']))
   @ApiOperation({summary: 'Genereer een nieuw, uniek lidnummer (jaar + 2-cijferig volgnummer).'})
   @ApiResponse({status: HttpStatus.BAD_REQUEST, description: 'Verkeerde input data.'})
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Geen toegang.'})
   @ApiResponse({status: HttpStatus.CONFLICT, description: 'Geen volgnummer meer beschikbaar voor dit jaar.'})
   @ApiResponse({status: HttpStatus.OK, description: 'Lidnummer gegenereerd.', type: NieuwLidNummerResponse})
   async NieuwLidNummer(
      @CurrentUser() currentUser: RefLid,
      @Query() queryParams: NieuwLidNummerRequest): Promise<NieuwLidNummerResponse>
   {
      this.logger.verbose(`LedenController.NieuwLidNummer(${safeStringify({currentUser, queryParams})})`);
      this.permissieService.heeftToegang(currentUser, 'Leden.NieuwLidNummer');
      this.heeftDataToegangNieuwLidNummer(currentUser);
      const LIDNR = await this.ledenService.NieuwLidNummer(queryParams.JAAR);
      return {LIDNR};
   }

   @Post("UploadAvatar")
   @ApiBasicAuth()
   @UseGuards(AuthGuard(['jwt', 'basic-auth']))
   // Pegasus stuurt ID en FILE (data-URI) als multipart/form-data velden. NoFilesInterceptor leest
   // die tekstvelden in @Body() in; zonder interceptor blijft de body leeg. fieldSize omhoog: een 512x512 PNG als
   // base64 data-URI is al snel groter dan de standaard limiet van 1 MB
   @UseInterceptors(NoFilesInterceptor({limits: {fieldSize: 10 * 1024 * 1024}}))
   @Header('Content-Type', 'application/json')
   @HttpCode(HttpStatus.OK)
   @ApiConsumes('multipart/form-data', 'application/json')
   @ApiOperation({summary: 'Upload een avatar-afbeelding voor een lid.'})
   @ApiResponse({status: HttpStatus.BAD_REQUEST, description: 'Verkeerde input data.'})
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Geen toegang.'})
   @ApiResponse({status: HttpStatus.NOT_FOUND, description: 'Lid niet gevonden.'})
   @ApiResponse({status: HttpStatus.UNPROCESSABLE_ENTITY, description: 'Onjuiste bestandsextensie.'})
   @ApiResponse({status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Avatar kon niet opgeslagen worden (AVATAR_DIR ontbreekt of is niet schrijfbaar).'})
   @ApiResponse({status: HttpStatus.OK, description: 'Avatar geupload, geeft de URL terug.', type: String})
   async UploadAvatar(
      @CurrentUser() currentUser: RefLid,
      @BaseUrl() basis: string,
      @Body() data: UploadAvatarRequest): Promise<string>
   {
      this.logger.verbose(`LedenController.UploadAvatar(${safeStringify({currentUser, id: data?.ID})})`);
      this.permissieService.heeftToegang(currentUser, 'Leden.UploadAvatar');
      data.ID = await this.ledenService.Guid2Id(data.GUID);
      bodyHeeftData(data);
      this.heeftDataToegangUploadAvatar(currentUser, data.ID);

      const bestandsnaam = await this.ledenService.UploadAvatar(data.ID, data.FILE, currentUser.ID);

      // als JSON string teruggeven: een kale string stuurt Nest als text/html,
      // waarop response.json() in Pegasus faalt
      return JSON.stringify(avatarUrl(bestandsnaam, basis));
   }

   // gedeelde verwerking van AddObject en UpdateObject.
   // Bewust een ALLOWLIST (in plaats van de vorige denylist-aanpak die enkel NAAM/VERWIJDERD/LAATSTE_AANPASSING/ID
   // uitsloot): elk veld staat achter een eigen rolcontrole, zodat een lid nooit velden als
   // BEHEERDER, CIMT of LIDTYPE_ID op zichzelf kan zetten via een gewone AddObject/UpdateObject aanroep.
   // LIDTYPE_ID, STATUSTYPE_ID, ZUSTERCLUB_ID, BUDDY_ID en BUDDY_ID2 hoeven niet omgezet te worden naar
   // relatie-connects: met het Unchecked Prisma inputtype zijn dit al platte, nullable kolommen, dus een
   // meegegeven null zet de relatie direct los (zowel bij create als update) zonder aparte afhandeling
   private async normaliserenData(
      data: CreateRefLidDto | UpdateRefLidDto,
      naamAltijdOpbouwen: boolean,
      currentUser: RefLid,
      ikBenHetZelf: boolean,
      basis: string,
      dbLid?: RefLid): Promise<Prisma.RefLidUncheckedCreateInput | Prisma.RefLidUncheckedUpdateInput>
   {
      // een systeem account mag dezelfde velden zetten als de beheerder, zie PermissieService.heeftOnbeperkteDataToegang
      const isBeheerder = this.permissieService.heeftOnbeperkteDataToegang(currentUser);
      const isBeheerderDDWV = this.permissieService.isBeheerderDDWV(currentUser);
      const isCIMT = this.permissieService.isCIMT(currentUser);
      const isRooster = this.permissieService.isRooster(currentUser);

      const result: Record<string, unknown> = {};
      const dataArray = data as Record<string, unknown>;
      const zet = (veld: string) =>
      {
         if (Object.prototype.hasOwnProperty.call(dataArray, veld))
            result[veld] = dataArray[veld];
      };

      // beheerder of beheerder DDWV
      if (isBeheerder || isBeheerderDDWV)
      {
         zet('DDWV_CREW');
         zet('ZUSTERCLUB_ID');
         zet('LIDTYPE_ID');
         zet('INLOGNAAM');
         zet('LIDNR');
      }

      // beheerder of roostermaker
      if (isBeheerder || isRooster)
      {
         zet('LIERIST');
         zet('LIERIST_IO');
         zet('STARTLEIDER');
         zet('SLEEPVLIEGER');
         zet('GASTENVLIEGER');
         zet('DIENSTEN');
      }

      // beheerder, roostermaker of CIMT
      if (isBeheerder || isRooster || isCIMT)
      {
         zet('OPMERKINGEN');
      }

      // beheerder of CIMT
      if (isBeheerder || isCIMT)
      {
         zet('INSTRUCTEUR');
         zet('STATUSTYPE_ID');
         zet('BUDDY_ID');
         zet('BUDDY_ID2');
      }

      // enkel beheerder
      if (isBeheerder)
      {
         zet('GMAIL');
         zet('CIMT');
         zet('ROOSTER');
         zet('STARTTOREN');
         zet('DDWV_BEHEERDER');
         zet('TECHNICUS');
         zet('BEHEERDER');
         zet('RAPPORTEUR');
         zet('STARTVERBOD');
         zet('OPGEZEGD');
         zet('AVATAR');
         // de URL die GetObject(s) gaf weer terug naar de bestandsnaam, zie avatarBestandsnaam()
         if (Object.prototype.hasOwnProperty.call(result, 'AVATAR'))
            result.AVATAR = avatarBestandsnaam(result.AVATAR as string | null, basis);
      }

      // rollen (ROLLEN_ID) en de bijbehorende booleans, zie RollenBooleanEnCSV(). Of de rollen bestaan wordt bij het
      // opslaan gecontroleerd in LedenService
      // TODO aanpassen aks booleans verwijderd zijn

      await this.RollenBooleanEnCSV(dataArray, result, currentUser, ikBenHetZelf, dbLid);

      // zelf, beheerder of beheerder DDWV
      if (ikBenHetZelf || isBeheerder || isBeheerderDDWV)
      {
         zet('VOORNAAM');
         zet('TUSSENVOEGSEL');
         zet('ACHTERNAAM');
         zet('ADRES');
         zet('POSTCODE');
         zet('WOONPLAATS');
         zet('TELEFOON');
         zet('MOBIEL');
         zet('NOODNUMMER');
         zet('EMAIL');
         zet('GMAIL_VOORKEUR');
         zet('CLUBBLAD_POST');
         zet('GEBOORTE_DATUM');
         zet('MEDICAL');
         zet('SLEUTEL1');
         zet('SLEUTEL2');
         zet('BEROEP');
         zet('KNVVL_LIDNUMMER');
         zet('BREVET_NUMMER');
         zet('PRIVACY');
         zet('WACHTWOORD');

         // een expliciet meegegeven NAAM wint altijd; anders bouw 'm op uit voornaam, tussenvoegsel en
         // achternaam. Bij een update wordt enkel opgebouwd
         // als er daadwerkelijk nieuwe naamgegevens zijn meegegeven, anders blijft de bestaande NAAM ongewijzigd
         const expliciteNaam = data.NAAM as string | null | undefined;
         const voornaam = data.VOORNAAM as string | null | undefined;
         const achternaam = data.ACHTERNAAM as string | null | undefined;
         if (typeof expliciteNaam === "string" && expliciteNaam.trim().length > 0)
         {
            result.NAAM = expliciteNaam;
         }
         else if (naamAltijdOpbouwen || (typeof voornaam === "string" && typeof achternaam === "string"))
         {
            result.NAAM = [voornaam, data.TUSSENVOEGSEL, achternaam]
               .map(deel => (deel ?? "").toString().trim())
               .filter(deel => deel.length > 0)
               .join(" ");
         }

         // de minimale wachtwoordlengte hangt af van de rollen van het account (zie minimaleWachtwoordLengte), met de
         // rollen zoals ze na deze aanvraag zijn. Een leeg wachtwoord betekent "niet wijzigen"
         if (result.WACHTWOORD)
         {
            const wachtwoord = result.WACHTWOORD as string;
            const minimaal = this.permissieService.minimaleWachtwoordLengte({...dbLid, ...result} as RefLid);
            if (wachtwoord.length < minimaal)
               throw new HttpException(`Wachtwoord moet minimaal ${minimaal} tekens zijn`, HttpStatus.BAD_REQUEST);
            result.WACHTWOORD = await hash(wachtwoord, 10);
         }
         else
         {
            delete result.WACHTWOORD;
         }

         // zorg dat de datums omgezet worden in ISO 8601 formaat
         result.MEDICAL = parseDateOnly(result.MEDICAL as Date | string | null);
         result.GEBOORTE_DATUM = parseDateOnly(result.GEBOORTE_DATUM as Date | string | null);

         // daginfo e-mail enkel voor CIMT, instructeur of beheerder
         const magEmailDaginfo = [Rol.CIMT, Rol.Instructeur, Rol.Beheerder]
            .some(rol => this.heeftRol(result, dbLid, rol));
         if (!magEmailDaginfo)
            result.EMAIL_DAGINFO = false;
         else
            zet('EMAIL_DAGINFO');
      }

      return result as Prisma.RefLidUncheckedCreateInput | Prisma.RefLidUncheckedUpdateInput;
   }

   // bepaalt of een rol "aan" staat: eerst via ROLLEN_ID (nieuwe waarde in deze aanvraag, anders de database),
   // daarna via het oude rol-veld: de nieuwe waarde in deze aanvraag, anders de bestaande databasewaarde, en
   // bij volledige onbekendheid wordt aangenomen van wel
   private heeftRol(result: Record<string, unknown>, dbLid: RefLid | undefined, rol: Rol): boolean
   {
      // nieuwe methode
      const rollenId = Object.prototype.hasOwnProperty.call(result, 'ROLLEN_ID')
         ? result.ROLLEN_ID as string | null
         : dbLid?.ROLLEN_ID;
      if ((rollenId ?? "").split(",").filter(Boolean).map(Number).includes(rol))
         return true;

      // via booleans (oude methode)
      const veld = RolKolom[rol];
      if (Object.prototype.hasOwnProperty.call(result, veld))
         return result[veld] === true;
      if (dbLid && Object.prototype.hasOwnProperty.call(dbLid, veld))
         return (dbLid as unknown as Record<string, unknown>)[veld] === true;
      return true;
   }

   // Overgangssituatie: rollen staan zowel in ROLLEN_ID als in de oude booleans (zie RolKolom). Uitgangspunt is
   // de huidige set (ROLLEN_ID plus de booleans die aan staan). Daarop worden de wijzigingen uit deze aanvraag
   // toegepast: verschillen in ROLLEN_ID t.o.v. de database (nieuwe client) en gewijzigde booleans die door de
   // allowlist in normaliserenData() zijn gekomen (oude client). Daarna worden ROLLEN_ID en de booleans gelijk
   // getrokken, zodat een ingetrokken rol niet via de oude boolean actief blijft
   // TODO: zodra de oude booleans verwijderd zijn, kan deze functie ook verwijderd worden en wordt ROLLEN_ID
   // direct in normaliserenData() gezet op basis van de nieuwe waarde in de aanvraag of de bestaande waarde
   private async RollenBooleanEnCSV(
      dataArray: Record<string, unknown>,
      result: Record<string, unknown>,
      currentUser: RefLid,
      ikBenHetZelf: boolean,
      dbLid?: RefLid): Promise<void>
   {
      const rolKolommen = Object.entries(RolKolom).map(([rol, kolom]) => ({rol: Number(rol) as Rol, kolom}));

      const dbRollen = (dbLid?.ROLLEN_ID ?? "").split(",").filter(Boolean).map(Number);
      const huidigeRollen = new Set<number>(dbRollen);
      rolKolommen.filter(({kolom}) => dbLid?.[kolom]).forEach(({rol}) => huidigeRollen.add(rol));
      const nieuweRollen = new Set<number>(huidigeRollen);

      if (Object.prototype.hasOwnProperty.call(dataArray, 'ROLLEN_ID'))
      {
         // of de gevraagde rollen bestaan wordt bij het opslaan gecontroleerd in LedenService
         const gevraagd = ((dataArray.ROLLEN_ID as string | null) ?? "").split(",").filter(Boolean).map(Number);
         gevraagd.filter(rol => !dbRollen.includes(rol)).forEach(rol => nieuweRollen.add(rol));
         dbRollen.filter(rol => !gevraagd.includes(rol)).forEach(rol => nieuweRollen.delete(rol));
      }

      for (const {rol, kolom} of rolKolommen)
      {
         if (!Object.prototype.hasOwnProperty.call(result, kolom) || result[kolom] === (dbLid?.[kolom] ?? false))
            continue;
         if (result[kolom] === true)
            nieuweRollen.add(rol);
         else
            nieuweRollen.delete(rol);
      }

      const gewijzigd = [
         ...[...nieuweRollen].filter(rol => !huidigeRollen.has(rol)),
         ...[...huidigeRollen].filter(rol => !nieuweRollen.has(rol)),
      ];
      if (gewijzigd.length === 0)
      {
         // niets gewijzigd: laat de booleans die eventueel via de allowlist zijn meegekomen ongemoeid
         rolKolommen.forEach(({kolom}) => delete result[kolom]);
         return;
      }

      const nietToegestaan = gewijzigd.filter(rol => !this.magRolWijzigen(currentUser, rol));
      if (nietToegestaan.length > 0)
         throw new HttpException(`Geen rechten om rol(len) ${nietToegestaan.join(',')} te wijzigen`, HttpStatus.UNAUTHORIZED);
      if (ikBenHetZelf && huidigeRollen.has(Rol.Beheerder) && !nieuweRollen.has(Rol.Beheerder))
         throw new HttpException(`Een beheerder kan de rol beheerder niet bij zichzelf intrekken`, HttpStatus.UNAUTHORIZED);

      result.ROLLEN_ID = nieuweRollen.size > 0 ? [...nieuweRollen].sort((a, b) => a - b).join(',') : null;
      rolKolommen.forEach(({rol, kolom}) => result[kolom] = nieuweRollen.has(rol));
   }

   // wie welke rol mag toekennen of intrekken, gelijk aan de allowlist voor de oude booleans in normaliserenData().
   // Rollen die later via types worden toegevoegd (niet in de Rol enum) mogen alleen door een beheerder gewijzigd worden
   private magRolWijzigen(currentUser: RefLid, rol: number): boolean
   {
      // een systeem account net als de beheerder, zie PermissieService.heeftOnbeperkteDataToegang
      const isBeheerder = this.permissieService.heeftOnbeperkteDataToegang(currentUser);
      switch (rol)
      {
         case Rol.DDWVCrew:
            return isBeheerder || this.permissieService.isBeheerderDDWV(currentUser);
         case Rol.Lierist:
         case Rol.LIO:
         case Rol.Startleider:
         case Rol.Sleepvlieger:
         case Rol.Gastenvlieger:
            return isBeheerder || this.permissieService.isRooster(currentUser);
         case Rol.Instructeur:
            return isBeheerder || this.permissieService.isCIMT(currentUser);
         default:
            return isBeheerder;
      }
   }

   // controleer of de gebruiker toegang heeft tot de data van Leden/GetObject
   private heeftDataToegangGetObject(currentUser: RefLid, id: number): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // zelf, beheerder, instructeur, CIMT, beheerder DDWV of roostermaker
      if (currentUser.ID !== Number(id)
         && !this.permissieService.isBeheerder(currentUser)
         && !this.permissieService.isInstructeur(currentUser)
         && !this.permissieService.isCIMT(currentUser)
         && !this.permissieService.isBeheerderDDWV(currentUser)
         && !this.permissieService.isRooster(currentUser))
         throw new HttpException("Geen leesrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Leden/GetObjects
   private heeftDataToegangGetObjects(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Leden/AddObject
   private heeftDataToegangAddObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // alleen de beheerder of de beheerder DDWV, ook als de permissietabel het endpoint aan een andere rol geeft.
      if (!this.permissieService.isBeheerder(currentUser) && !this.permissieService.isBeheerderDDWV(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Leden/UpdateObject
   private heeftDataToegangUpdateObject(currentUser: RefLid, id: number): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // zelf, beheerder, beheerder DDWV, CIMT of roostermaker
      if (currentUser.ID !== id
         && !this.permissieService.isBeheerder(currentUser)
         && !this.permissieService.isBeheerderDDWV(currentUser)
         && !this.permissieService.isCIMT(currentUser)
         && !this.permissieService.isRooster(currentUser))
         throw new HttpException(`Niet toegestaan om ander lid te wijzigen`, HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Leden/DeleteObject
   private heeftDataToegangDeleteObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // alleen de beheerder of de beheerder DDWV, ook als de permissietabel het endpoint aan een andere rol geeft.
      if (!this.permissieService.isBeheerder(currentUser) && !this.permissieService.isBeheerderDDWV(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Leden/RemoveObject
   private heeftDataToegangRemoveObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // definitief verwijderen alleen door de beheerder, ook als de permissietabel (ref_permissie) RemoveObject
      // aan een andere rol geeft
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Leden/RestoreObject
   private heeftDataToegangRestoreObject(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // alleen de beheerder of de beheerder DDWV, ook als de permissietabel het endpoint aan een andere rol geeft.
      if (!this.permissieService.isBeheerder(currentUser) && !this.permissieService.isBeheerderDDWV(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Leden/GetVerjaardagen
   private heeftDataToegangGetVerjaardagen(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // throw new HttpException("Geen toegang", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Leden/NieuwLidNummer
   private heeftDataToegangNieuwLidNummer(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // een lidnummer uitgeven hoort bij een lid aanmaken: alleen de beheerder of de beheerder DDWV
      if (!this.permissieService.isBeheerder(currentUser) && !this.permissieService.isBeheerderDDWV(currentUser))
         throw new HttpException("Geen schrijfrechten", HttpStatus.UNAUTHORIZED);
   }

   // controleer of de gebruiker toegang heeft tot de data van Leden/UploadAvatar
   private heeftDataToegangUploadAvatar(currentUser: RefLid, id: number): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // zelf, beheerder of beheerder DDWV
      if (currentUser.ID !== id
         && !this.permissieService.isBeheerder(currentUser)
         && !this.permissieService.isBeheerderDDWV(currentUser))
         throw new HttpException(`Niet toegestaan om avatar van ander lid te uploaden`, HttpStatus.UNAUTHORIZED);
   }
}
