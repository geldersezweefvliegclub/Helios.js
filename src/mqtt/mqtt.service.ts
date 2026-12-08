import {Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {EventEmitter2} from '@nestjs/event-emitter';
import {connect, MqttClient} from "mqtt";
import {HEARTBEAT_ABONNEMENT, HEARTBEAT_TOPIC, RawHeartbeatMessage, RawMqttMessage} from './mqtt.types';
import {lastWill} from './heartbeat.bericht';
import {HeartbeatEvent, MQTT_HEARTBEAT, MQTT_VERBONDEN} from './mqtt.events';

// wachttijd tussen pogingen om een verbroken verbinding met de broker te herstellen
const RECONNECT_PERIOD = 5000;

// De verbinding van Helios.js met de MQTT broker, opgezet zoals in helios2chat:
//  - bij het opstarten één verbinding; de MQTT client verbindt na een storing zelf opnieuw (iedere 5 seconden) en
//    abonneert dan opnieuw. Na iedere (her)verbinding het event MQTT_VERBONDEN
//  - ontvangen berichten worden per topic omgezet naar een event (zie mqtt.events.ts), de modules luisteren met @OnEvent
//  - publish() verstuurt een bericht in de envelope {type, table, data, timestamp}, zoals postMqttMessage() in de PHP versie
// Instellingen in .env: MQTT_HOST (verplicht, leeg = MQTT uit), MQTT_PORT (1883), MQTT_CLIENT_ID (helios-js),
// MQTT_USERNAME en MQTT_PASSWORD. Zonder MQTT_USERNAME wordt anoniem verbonden en MQTT_PASSWORD genegeerd
@Injectable()
export class MqttService implements OnApplicationBootstrap, OnApplicationShutdown
{
   private readonly logger = new Logger(MqttService.name);
   private client: MqttClient | undefined;

   // de topics waarop Helios.js luistert
   private readonly topics = [HEARTBEAT_ABONNEMENT];

   constructor(private readonly configService: ConfigService,
               private readonly eventEmitter: EventEmitter2)
   {
   }

   onApplicationBootstrap(): void
   {
      const host = this.configService.get<string>('MQTT_HOST')?.trim();
      if (!host)
      {
         this.logger.warn(`MQTT staat uit: MQTT_HOST is niet gezet in de omgeving (.env)`);
         return;
      }

      const port = Number(this.configService.get<string>('MQTT_PORT')?.trim() || 1883);
      const clientId = this.configService.get<string>('MQTT_CLIENT_ID')?.trim() || 'helios-js';
      const username = this.configService.get<string>('MQTT_USERNAME')?.trim() || undefined;
      const password = this.configService.get<string>('MQTT_PASSWORD') || undefined;
      this.logger.log(`MQTT broker ${host}:${port} (client ${clientId}, ${username ? 'gebruiker ' + username : 'anoniem'})`);

      // na een verbroken verbinding herstelt de MQTT client hem zelf, iedere RECONNECT_PERIOD ms. Valt de verbinding
      // onverwacht weg, dan verstuurt de broker namens Helios.js de Last Will: een heartbeat met STATUS_GOED = false
      const opties = {clientId, reconnectPeriod: RECONNECT_PERIOD, will: lastWill()};
      this.client = connect(`mqtt://${host}:${port}`, username ? {...opties, username, password} : opties);

      this.client.on('connect', () =>
      {
         this.logger.log(`Verbonden met de MQTT broker ${host}:${port}`);
         this.eventEmitter.emit(MQTT_VERBONDEN);
         this.client!.subscribe(this.topics, (err) =>
         {
            if (err)
               this.logger.error(`Abonneren op ${this.topics.join(', ')} mislukt: ${err.message}`);
            else
               this.logger.log(`Geabonneerd op ${this.topics.join(', ')}`);
         });
      });

      this.client.on('message', (topic, payload) => this.handleMessage(topic, payload));
      this.client.on('error', (err) => this.logger.error(`MQTT fout: ${err.message}`));
      this.client.on('offline', () =>
         this.logger.warn(`MQTT broker niet bereikbaar, opnieuw verbinden iedere ${RECONNECT_PERIOD / 1000} seconden`));
   }

   async onApplicationShutdown(): Promise<void>
   {
      await this.client?.endAsync();
   }

   // is MQTT_HOST gezet? Zo niet, dan publiceert de event listener niets (net als PHP zonder $mqtt_settings)
   isGeconfigureerd(): boolean
   {
      return this.client !== undefined;
   }

   // is er nu een verbinding met de broker?
   isVerbonden(): boolean
   {
      return this.client?.connected ?? false;
   }

   // verstuurt een bericht als JSON op een topic, zonder envelope (bijv. de heartbeat). Zonder verbinding een fout.
   // Met retain bewaart de broker het bericht als laatste van dit topic
   async publishRaw(topic: string, bericht: unknown, retain = false): Promise<void>
   {
      if (!this.isVerbonden())
         throw new Error(`Geen verbinding met de MQTT broker`);
      await this.client!.publishAsync(topic, JSON.stringify(bericht), {qos: 0, retain});
   }

   // wist het bewaarde (retained) bericht van een topic op de broker: een leeg retained bericht
   async wisRetained(topic: string): Promise<void>
   {
      if (!this.isVerbonden())
         throw new Error(`Geen verbinding met de MQTT broker`);
      await this.client!.publishAsync(topic, '', {qos: 0, retain: true});
   }

   // publiceert op topic "gezc/<queue>" (bijv. gezc/helios), zoals postMqttMessage() in de PHP versie.
   // Zonder verbinding met de broker een fout: het bericht wordt niet bewaard om later te versturen
   async publish(queue: string, type: string, table: string, data: unknown): Promise<void>
   {
      const topic = `gezc/${queue}`;
      this.logger.verbose(`MqttService.publish(${JSON.stringify({topic, type, table})})`);
      if (!this.client)
         throw new Error(`MQTT is niet geconfigureerd (MQTT_HOST ontbreekt in .env)`);
      if (!this.client.connected)
         throw new Error(`Geen verbinding met de MQTT broker`);

      const bericht: RawMqttMessage = {
         type: type,
         table: table,
         data: data,
         timestamp: new Date().toISOString()
      };
      await this.client.publishAsync(topic, JSON.stringify(bericht), {qos: 0});
      this.logger.verbose(`MqttService.publish() => verstuurd op ${topic}`);
   }

   // verdeelt een ontvangen bericht naar de verwerking van zijn topic
   private handleMessage(topic: string, payload: Buffer): void
   {
      if (topic === HEARTBEAT_TOPIC || topic.startsWith(`${HEARTBEAT_TOPIC}/`))
         this.handleHeartbeatMessage(topic, payload);
      else
         this.logger.debug(`Geen verwerking voor topic ${topic}`);
   }

   // een heartbeat: {NAAM, STATUS_GOED, DETAILS}, los of als data in de envelope. Zonder geldige JSON of NAAM genegeerd
   private handleHeartbeatMessage(topic: string, payload: Buffer): void
   {
      // een leeg bericht wist het retained bericht op de broker (ResetSystemStatus), geen heartbeat
      if (payload.length === 0)
         return;

      let raw: RawHeartbeatMessage | RawMqttMessage<RawHeartbeatMessage>;
      try
      {
         raw = JSON.parse(payload.toString());
      }
      catch
      {
         this.logger.warn(`Geen geldige JSON op ${topic}: ${payload.toString()}`);
         return;
      }

      const heartbeat = ((raw as RawMqttMessage<RawHeartbeatMessage>)?.data ?? raw) as RawHeartbeatMessage;
      const naam = typeof heartbeat?.NAAM === 'string' ? heartbeat.NAAM.trim() : '';
      if (!naam)
      {
         this.logger.warn(`Heartbeat zonder NAAM op ${topic}: ${payload.toString()}`);
         return;
      }

      // de tijd van versturen: een retained heartbeat die na een herstart binnenkomt kan al oud zijn
      const verstuurd = typeof heartbeat.TIJD === 'string' ? new Date(heartbeat.TIJD) : undefined;
      const tijd = verstuurd && !isNaN(verstuurd.getTime()) ? verstuurd : new Date();

      this.logger.verbose(`MQTT heartbeat van ${naam}`);
      this.eventEmitter.emit(MQTT_HEARTBEAT,
         new HeartbeatEvent(naam, heartbeat.STATUS_GOED !== false, heartbeat.DETAILS, tijd, topic));
   }
}
