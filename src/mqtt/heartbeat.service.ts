import {BeforeApplicationShutdown, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown} from '@nestjs/common';
import {OnEvent} from '@nestjs/event-emitter';
import {Cron} from '@nestjs/schedule';
import {MqttService} from './mqtt.service';
import {MQTT_VERBONDEN} from './mqtt.events';
import {HeartbeatBericht} from './mqtt.types';
import {HeartbeatTransport} from './heartbeat.transport';
import {heartbeatNaam, heartbeatTopic, leesVersie} from './heartbeat.bericht';

// iedere minuut op seconde 0: alle applicaties versturen hun minuut heartbeat tegelijk
const MINUUT_CRON = '0 * * * * *';
const FOUTEN_BUFFER = 1000;           // fouten binnen deze tijd (ms) gaan samen in één heartbeat
const MAX_FOUTEN = 5;                 // meer fouten dan dit in de buffer: "Heel veel fouten"
const OVERSLAAN_NA_FOUT = 10 * 1000;  // geen minuut heartbeat binnen deze tijd (ms) na een fout heartbeat

// Verstuurt de heartbeat van Helios.js op gezc/heartbeat/<applicatie>/<INSTANCE>, retained, net als de koppelingen
// (zie module Systeemstatus):
//  - na het opstarten zodra er een MQTT verbinding is, en na iedere herverbinding
//  - iedere minuut, op seconde 0 (cron), zodat alle applicaties tegelijk een heartbeat afgeven
//  - bij een ERROR in de log (via HeartbeatTransport). Fouten worden een seconde gebufferd, zodat een storm van
//    foutmeldingen niet tot een storm van heartbeats leidt. Meer dan 5 fouten in die seconde: "Heel veel fouten".
//    Een minuut heartbeat binnen 10 seconden na een fout heartbeat wordt overgeslagen
//  - bij het netjes afsluiten een laatste heartbeat "Applicatie gestopt". Valt de verbinding onverwacht weg, dan
//    verstuurt de broker de Last Will (zie heartbeat.bericht.ts)
// STATUS_GOED is onwaar als er sinds de vorige heartbeat een fout gelogd is (bij de eerste: tijdens het opstarten)
@Injectable()
export class HeartbeatService implements OnApplicationBootstrap, BeforeApplicationShutdown, OnApplicationShutdown
{
   private readonly logger = new Logger(HeartbeatService.name);
   private readonly naam = heartbeatNaam();
   private readonly topic = heartbeatTopic();
   private readonly versie = leesVersie();

   private opgestart = false;
   private foutSindsVorigeHeartbeat = false;
   private laatsteFout: {melding: string, tijd: Date} | undefined;
   private aantalGebufferd = 0;
   private bufferTimer: NodeJS.Timeout | undefined;
   private laatsteFoutHeartbeat = 0;

   constructor(private readonly mqttService: MqttService)
   {
      HeartbeatTransport.zetOntvanger((melding, tijd) => this.registreerFout(melding, tijd));
   }

   onApplicationBootstrap(): void
   {
      this.opgestart = true;
      this.verstuur();                  // als de verbinding er nog niet is, gebeurt dit bij MQTT_VERBONDEN
   }

   // vóór het sluiten van de MQTT verbinding (onApplicationShutdown van MqttService): laat weten dat we stoppen
   async beforeApplicationShutdown(): Promise<void>
   {
      clearTimeout(this.bufferTimer);
      if (this.opgestart && this.mqttService.isVerbonden())
      {
         this.laatsteFout = {melding: 'Applicatie gestopt', tijd: new Date()};
         this.foutSindsVorigeHeartbeat = true;
         await this.mqttService.publishRaw(this.topic, this.maakBericht(), true)
            .catch((err: Error) => this.logger.warn(`Laatste heartbeat niet verstuurd: ${err.message}`));
      }
      this.opgestart = false;
   }

   onApplicationShutdown(): void
   {
      HeartbeatTransport.zetOntvanger(undefined);
   }

   // na het (her)verbinden met de broker direct een heartbeat
   @OnEvent(MQTT_VERBONDEN)
   onVerbonden(): void
   {
      this.verstuur();
   }

   // een ERROR uit de log: bufferen, na een seconde één heartbeat voor alle fouten in die seconde
   registreerFout(melding: string, tijd: Date): void
   {
      this.foutSindsVorigeHeartbeat = true;
      this.laatsteFout = {melding, tijd};
      this.aantalGebufferd++;
      if (!this.bufferTimer)
      {
         this.bufferTimer = setTimeout(() => this.foutHeartbeat(), FOUTEN_BUFFER);
         this.bufferTimer.unref();
      }
   }

   private foutHeartbeat(): void
   {
      if (this.aantalGebufferd > MAX_FOUTEN && this.laatsteFout)
         this.laatsteFout = {melding: 'Heel veel fouten', tijd: this.laatsteFout.tijd};
      this.aantalGebufferd = 0;
      this.bufferTimer = undefined;
      if (this.verstuur())
         this.laatsteFoutHeartbeat = Date.now();
   }

   @Cron(MINUUT_CRON, {name: 'heartbeat'})
   minuutHeartbeat(): void
   {
      if (Date.now() - this.laatsteFoutHeartbeat < OVERSLAAN_NA_FOUT)
         return;
      this.verstuur();
   }

   // verstuurt de heartbeat (retained), alleen na het opstarten en met een MQTT verbinding. Geeft terug of hij
   // verstuurd is. Een mislukte verzending wordt als waarschuwing gelogd: een ERROR zou weer een heartbeat geven
   private verstuur(): boolean
   {
      if (!this.opgestart || !this.mqttService.isVerbonden())
         return false;

      const bericht = this.maakBericht();
      this.foutSindsVorigeHeartbeat = false;
      this.mqttService.publishRaw(this.topic, bericht, true).catch((err: Error) =>
      {
         this.foutSindsVorigeHeartbeat = true;
         this.logger.warn(`Heartbeat niet verstuurd: ${err.message}`);
      });
      return true;
   }

   private maakBericht(): HeartbeatBericht
   {
      return {
         NAAM: this.naam,
         STATUS_GOED: !this.foutSindsVorigeHeartbeat,
         TIJD: new Date().toISOString(),
         DETAILS: {
            UPTIME: Math.round(process.uptime() / 360) / 10,       // uren, 1 decimaal
            VERSIE: this.versie,
            LAATSTE_FOUT_TIJD: this.laatsteFout?.tijd.toISOString() ?? null,
            LAATSTE_FOUT: this.laatsteFout?.melding ?? null,
         },
      };
   }
}
