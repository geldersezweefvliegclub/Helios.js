import {Controller, Get, HttpCode, HttpException, HttpStatus, Logger, Post, Query, UseGuards} from '@nestjs/common';
import {ApiBasicAuth, ApiExtraModels, ApiOperation, ApiResponse, ApiTags, getSchemaPath} from "@nestjs/swagger";
import {AuthGuard} from "@nestjs/passport";
import {RefLid} from "@prisma/client";
import {SysteemStatusService} from "./systeem-status.service";
import {PermissieService} from "../authorisatie/permissie.service";
import {CurrentUser} from "../login/current-user.decorator";
import {IHeliosGetObjectsResponse} from "../../core/DTO/IHeliosGetObjectsResponse";
import {GetSystemStatusRequest} from "./GetSystemStatusRequest";
import {GetSystemStatusResponse} from "./GetSystemStatusResponse";
import {safeStringify} from "../../core/helpers/LogHelper";

@Controller('SysteemStatus')
@ApiTags('SysteemStatus')
export class SysteemStatusController
{
   private readonly logger = new Logger(SysteemStatusController.name);

   constructor(private readonly systeemStatusService: SysteemStatusService,
               private readonly permissieService: PermissieService)
   {
   }

   @Get("GetSystemStatus")
   @ApiBasicAuth()
   @UseGuards(AuthGuard(['jwt', 'basic-auth']))
   @ApiExtraModels(GetSystemStatusResponse)
   @ApiOperation({summary: 'Status van de applicaties, op basis van hun laatste heartbeat op MQTT (gezc/heartbeat).'})
   @ApiResponse({status: HttpStatus.BAD_REQUEST, description: 'Verkeerde input data.'})
   @ApiResponse({status: HttpStatus.NOT_MODIFIED, description: 'Data is ongewijzigd.'})
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Geen toegang.'})
   @ApiResponse({
      status: HttpStatus.OK, description: 'Status opgehaald.', schema: {
         type: 'object',
         properties: {
            dataset: {type: 'array', items: {'$ref': getSchemaPath(GetSystemStatusResponse)}},
            totaal: {type: 'number'},
            hash: {type: 'string'}
         }
      }
   })
   GetSystemStatus(
      @CurrentUser() currentUser: RefLid,
      @Query() queryParams: GetSystemStatusRequest): IHeliosGetObjectsResponse<GetSystemStatusResponse>
   {
      this.logger.verbose(`SysteemStatusController.GetSystemStatus(${safeStringify({currentUser, queryParams})})`);
      this.permissieService.heeftToegang(currentUser, 'SysteemStatus.GetSystemStatus');
      this.heeftDataToegangGetSystemStatus(currentUser);
      return this.systeemStatusService.GetSystemStatus(queryParams);
   }

   @Get("GetBoolStatus")
   @ApiBasicAuth()
   @UseGuards(AuthGuard(['jwt', 'basic-auth']))
   @ApiOperation({summary: 'Is alles goed? false als een applicatie een fout meldt (STATUS_GOED = false) of al 3 minuten geen heartbeat stuurt.'})
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Geen toegang.'})
   @ApiResponse({status: HttpStatus.OK, description: 'Status opgehaald.', schema: {type: 'boolean'}})
   GetBoolStatus(
      @CurrentUser() currentUser: RefLid): boolean
   {
      this.logger.verbose(`SysteemStatusController.GetBoolStatus(${safeStringify({currentUser})})`);
      this.permissieService.heeftToegang(currentUser, 'SysteemStatus.GetBoolStatus');
      this.heeftDataToegangGetBoolStatus(currentUser);
      return this.systeemStatusService.GetBoolStatus();
   }

   @Post("ResetSystemStatus")
   @HttpCode(HttpStatus.NO_CONTENT)
   @ApiBasicAuth()
   @UseGuards(AuthGuard(['jwt', 'basic-auth']))
   @ApiOperation({summary: 'Wist alle ontvangen heartbeats (ook de bewaarde op de MQTT broker), bijvoorbeeld nadat een applicatie bewust gestopt is.'})
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Geen toegang, alleen de beheerder.'})
   @ApiResponse({status: HttpStatus.NO_CONTENT, description: 'Heartbeats gewist.'})
   async ResetSystemStatus(
      @CurrentUser() currentUser: RefLid): Promise<void>
   {
      this.logger.verbose(`SysteemStatusController.ResetSystemStatus(${safeStringify({currentUser})})`);
      this.permissieService.heeftToegang(currentUser, 'SysteemStatus.ResetSystemStatus');
      this.heeftDataToegangResetSystemStatus(currentUser);
      this.logger.log(`Systeemstatus gewist door ${currentUser.NAAM}`);
      await this.systeemStatusService.ResetSystemStatus();
   }

   // controleer of de gebruiker toegang heeft tot de data van SysteemStatus/GetSystemStatus
   private heeftDataToegangGetSystemStatus(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // geen extra regels: de permissietabel (ref_permissie) bepaalt wie de status mag zien
   }

   // controleer of de gebruiker toegang heeft tot de data van SysteemStatus/GetBoolStatus
   private heeftDataToegangGetBoolStatus(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // geen extra regels: de permissietabel (ref_permissie) bepaalt wie de status mag zien
   }

   // controleer of de gebruiker toegang heeft tot de data van SysteemStatus/ResetSystemStatus
   private heeftDataToegangResetSystemStatus(currentUser: RefLid): void
   {
      if (this.permissieService.heeftOnbeperkteDataToegang(currentUser))
         return;
      // wissen alleen door de beheerder, ook als de permissietabel (ref_permissie) het aan een andere rol geeft
      if (!this.permissieService.isBeheerder(currentUser))
         throw new HttpException("Alleen de beheerder mag de systeemstatus wissen", HttpStatus.UNAUTHORIZED);
   }
}
