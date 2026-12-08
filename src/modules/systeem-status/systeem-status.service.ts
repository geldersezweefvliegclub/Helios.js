import {HttpException, HttpStatus, Injectable, Logger} from '@nestjs/common';
import {OnEvent} from '@nestjs/event-emitter';
import {GuidModel, IHeliosService} from "../../core/services/IHeliosService";
import {IHeliosGetObjectsResponse} from "../../core/DTO/IHeliosGetObjectsResponse";
import {GetSystemStatusRequest} from "./GetSystemStatusRequest";
import {GetSystemStatusResponse} from "./GetSystemStatusResponse";
import {safeStringify} from "../../core/helpers/LogHelper";
import {HeartbeatEvent, MQTT_HEARTBEAT} from "../../mqtt/mqtt.events";
import {MqttService} from "../../mqtt/mqtt.service";

// Houdt de status van alle applicaties bij aan de hand van hun heartbeat op MQTT (gezc/heartbeat). MqttService zet een
// ontvangen heartbeat om naar het event MQTT_HEARTBEAT. Er is geen tabel: de laatste heartbeat per applicatie staat in
// het geheugen en is na een herstart van Helios.js weer leeg
@Injectable()
export class SysteemStatusService extends IHeliosService
{
   private readonly logger = new Logger(SysteemStatusService.name);
   private readonly heartbeats = new Map<string, HeartbeatEvent>();

   // een heartbeat die ouder is dan dit aantal seconden geeft STATUS_GOED = false (HEARTBEAT_TIMEOUT in .env, standaard
   // 3 minuten: de applicaties sturen iedere minuut een heartbeat, dus dan zijn er drie gemist en is de applicatie gestopt)
   private readonly timeoutSeconden = Number(process.env.HEARTBEAT_TIMEOUT?.trim() || 180);

   constructor(private readonly mqttService: MqttService)
   {
      super();
   }

   // de status van alle applicaties waarvan een heartbeat ontvangen is, gesorteerd op naam
   GetSystemStatus(params: GetSystemStatusRequest): IHeliosGetObjectsResponse<GetSystemStatusResponse>
   {
      this.logger.verbose(`SysteemStatusService.GetSystemStatus(${safeStringify({params})})`);
      const nu = Date.now();
      const dataset = [...this.heartbeats.values()]
         .sort((a, b) => a.naam.localeCompare(b.naam))
         .map(heartbeat => this.MaakSystemStatusResponse(heartbeat, nu));
      return this.buildGetObjectsResponse(dataset, dataset.length, params.HASH);
   }

   // true als alles goed is: iedere applicatie meldt STATUS_GOED en heeft binnen de timeout een heartbeat gestuurd.
   // Zonder heartbeats (bijv. na ResetSystemStatus) is de status true
   GetBoolStatus(): boolean
   {
      this.logger.verbose(`SysteemStatusService.GetBoolStatus()`);
      const nu = Date.now();
      return [...this.heartbeats.values()].every(heartbeat => heartbeat.statusGoed && !this.isVerlopen(heartbeat, nu));
   }

   // wist alle ontvangen heartbeats, bijv. nadat een applicatie bewust gestopt is, ook de bewaarde (retained)
   // heartbeats op de broker: anders komen ze na een herstart van Helios.js terug. Draaiende applicaties melden zich
   // binnen een minuut weer
   async ResetSystemStatus(): Promise<void>
   {
      this.logger.verbose(`SysteemStatusService.ResetSystemStatus()`);
      const topics = [...new Set([...this.heartbeats.values()].map(heartbeat => heartbeat.topic))];
      this.heartbeats.clear();

      for (const topic of topics)
      {
         await this.mqttService.wisRetained(topic).catch((err: Error) =>
            this.logger.warn(`Bewaarde heartbeat op ${topic} niet gewist: ${err.message}`));
      }
   }

   // bewaart de heartbeat; een nieuwe heartbeat met dezelfde naam vervangt de vorige
   @OnEvent(MQTT_HEARTBEAT)
   VerwerkHeartbeat(event: HeartbeatEvent): void
   {
      this.logger.verbose(`SysteemStatusService.VerwerkHeartbeat(${safeStringify({naam: event.naam, statusGoed: event.statusGoed})})`);
      this.heartbeats.set(event.naam, event);
   }

   // geen tabel, dus ook geen GUID
   protected guidModel(): GuidModel
   {
      throw new HttpException("SysteemStatus heeft geen tabel", HttpStatus.INTERNAL_SERVER_ERROR);
   }

   // is de laatste heartbeat van deze applicatie ouder dan de timeout (applicatie gestopt)?
   private isVerlopen(heartbeat: HeartbeatEvent, nu: number): boolean
   {
      return nu - heartbeat.ontvangen.getTime() > this.timeoutSeconden * 1000;
   }

   private MaakSystemStatusResponse(heartbeat: HeartbeatEvent, nu: number): GetSystemStatusResponse
   {
      const tijdVerlopen = this.isVerlopen(heartbeat, nu);
      const details = heartbeat.details !== null && typeof heartbeat.details === 'object' && !Array.isArray(heartbeat.details)
         ? heartbeat.details as Record<string, unknown>
         : (heartbeat.details === undefined ? {} : {DETAILS: heartbeat.details});

      return {
         NAAM: heartbeat.naam,
         STATUS_GOED: heartbeat.statusGoed && !tijdVerlopen,
         DETAILS: JSON.stringify({
            LAATSTE_HEARTBEAT: heartbeat.ontvangen.toISOString(),
            ...(tijdVerlopen ? {MELDING: `Geen heartbeat ontvangen in de laatste ${this.timeoutSeconden} seconden`} : {}),
            ...details
         })
      };
   }
}
