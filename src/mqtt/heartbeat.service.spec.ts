import {HeartbeatService} from './heartbeat.service';
import {MqttService} from './mqtt.service';
import {HeartbeatBericht} from './mqtt.types';
import {HeartbeatTransport} from './heartbeat.transport';

describe('HeartbeatService', () =>
{
   let verstuurd: HeartbeatBericht[];
   let retained: boolean[];
   let verbonden: boolean;
   let service: HeartbeatService;

   beforeEach(() =>
   {
      jest.useFakeTimers();
      verstuurd = [];
      retained = [];
      verbonden = true;
      const mqttService = {
         isVerbonden: () => verbonden,
         publishRaw: async (topic: string, bericht: HeartbeatBericht, retain: boolean) =>
         {
            expect(topic).toBe(`gezc/heartbeat/Helios API/${process.env.INSTANCE || 'Local'}`);
            verstuurd.push(bericht);
            retained.push(retain);
         }
      } as unknown as MqttService;
      service = new HeartbeatService(mqttService);
   });

   afterEach(() =>
   {
      service.onApplicationShutdown();
      jest.useRealTimers();
   });

   it('verstuurt na het opstarten een heartbeat met naam, versie en uptime', () =>
   {
      service.onApplicationBootstrap();

      expect(verstuurd).toHaveLength(1);
      expect(verstuurd[0].NAAM).toBe(`Helios API/${process.env.INSTANCE || 'Local'}`);
      expect(verstuurd[0].STATUS_GOED).toBe(true);
      expect(typeof verstuurd[0].DETAILS.UPTIME).toBe('number');
      expect(verstuurd[0].DETAILS.VERSIE).toMatch(/\d+\.\d+\.\d+/);
      expect(verstuurd[0].DETAILS.LAATSTE_FOUT).toBeNull();
      expect(verstuurd[0].TIJD).toBeDefined();
      expect(retained[0]).toBe(true);
   });

   it('verstuurt bij het afsluiten een laatste heartbeat "Applicatie gestopt"', async () =>
   {
      service.onApplicationBootstrap();
      await service.beforeApplicationShutdown();

      expect(verstuurd).toHaveLength(2);
      expect(verstuurd[1].STATUS_GOED).toBe(false);
      expect(verstuurd[1].DETAILS.LAATSTE_FOUT).toBe('Applicatie gestopt');
      service.minuutHeartbeat();
      expect(verstuurd).toHaveLength(2);         // na het afsluiten geen heartbeats meer
   });

   it('zonder verbinding wacht de eerste heartbeat op MQTT_VERBONDEN', () =>
   {
      verbonden = false;
      service.onApplicationBootstrap();
      expect(verstuurd).toHaveLength(0);

      verbonden = true;
      service.onVerbonden();
      expect(verstuurd).toHaveLength(1);
   });

   it('een fout tijdens het opstarten geeft STATUS_GOED = false in de eerste heartbeat', () =>
   {
      new HeartbeatTransport().log({level: 'error', message: 'database niet bereikbaar', context: 'DbService'}, () => undefined);
      service.onApplicationBootstrap();

      expect(verstuurd[0].STATUS_GOED).toBe(false);
      expect(verstuurd[0].DETAILS.LAATSTE_FOUT).toBe('[DbService] database niet bereikbaar');
      expect(verstuurd[0].DETAILS.LAATSTE_FOUT_TIJD).not.toBeNull();
   });

   it('verstuurt bij iedere minuut (cron) een heartbeat', () =>
   {
      service.onApplicationBootstrap();
      for (let i = 0; i < 3; i++)
         service.minuutHeartbeat();
      expect(verstuurd).toHaveLength(4);
      expect(verstuurd.every(h => h.STATUS_GOED)).toBe(true);
   });

   it('buffert fouten een seconde en verstuurt dan één heartbeat met de laatste fout', () =>
   {
      service.onApplicationBootstrap();
      service.registreerFout('fout 1', new Date());
      service.registreerFout('fout 2', new Date());
      expect(verstuurd).toHaveLength(1);

      jest.advanceTimersByTime(1000);
      expect(verstuurd).toHaveLength(2);
      expect(verstuurd[1].STATUS_GOED).toBe(false);
      expect(verstuurd[1].DETAILS.LAATSTE_FOUT).toBe('fout 2');
   });

   it('meer dan 5 fouten per seconde: "Heel veel fouten"', () =>
   {
      service.onApplicationBootstrap();
      for (let i = 0; i < 6; i++)
         service.registreerFout(`fout ${i}`, new Date());
      jest.advanceTimersByTime(1000);

      expect(verstuurd).toHaveLength(2);
      expect(verstuurd[1].DETAILS.LAATSTE_FOUT).toBe('Heel veel fouten');
   });

   it('slaat de minuut heartbeat over binnen 10 seconden na een fout heartbeat', () =>
   {
      service.onApplicationBootstrap();
      jest.advanceTimersByTime(52 * 1000);
      service.registreerFout('fout', new Date());
      jest.advanceTimersByTime(1000);            // fout heartbeat op 53 s
      expect(verstuurd).toHaveLength(2);

      jest.advanceTimersByTime(7 * 1000);        // minuut heartbeat op 60 s: overgeslagen
      service.minuutHeartbeat();
      expect(verstuurd).toHaveLength(2);

      jest.advanceTimersByTime(60 * 1000);       // volgende minuut weer wel, en weer goed
      service.minuutHeartbeat();
      expect(verstuurd).toHaveLength(3);
      expect(verstuurd[2].STATUS_GOED).toBe(true);
      expect(verstuurd[2].DETAILS.LAATSTE_FOUT).toBe('fout');
   });
   it('health: voor de eerste heartbeat is de status niet goed', () =>
   {
      expect(service.health().STATUS_GOED).toBe(false);
   });

   it('health: geeft het laatst verstuurde heartbeat bericht', () =>
   {
      service.onApplicationBootstrap();
      expect(service.health()).toBe(verstuurd[0]);

      jest.advanceTimersByTime(20000);
      service.minuutHeartbeat();
      expect(service.health()).toBe(verstuurd[1]);
   });

   it('health: een fout maakt de status niet goed tot de volgende heartbeat', () =>
   {
      service.onApplicationBootstrap();
      service.registreerFout('[DbService] database niet bereikbaar', new Date());
      jest.advanceTimersByTime(1000);                       // fout heartbeat na de buffer
      expect(service.health().STATUS_GOED).toBe(false);
      expect(service.health().DETAILS.LAATSTE_FOUT).toBe('[DbService] database niet bereikbaar');

      jest.advanceTimersByTime(20000);
      service.minuutHeartbeat();
      expect(service.health().STATUS_GOED).toBe(true);
      expect(service.health().DETAILS.LAATSTE_FOUT).toBe('[DbService] database niet bereikbaar');
   });

   it('health: zonder MQTT verbinding wordt het bericht gemaakt maar niet verstuurd', () =>
   {
      verbonden = false;
      service.onApplicationBootstrap();
      expect(verstuurd).toHaveLength(0);
      expect(service.health().STATUS_GOED).toBe(true);

      service.registreerFout('[MqttService] broker niet bereikbaar', new Date());
      jest.advanceTimersByTime(1000);
      expect(service.health().STATUS_GOED).toBe(false);

      jest.advanceTimersByTime(20000);
      service.minuutHeartbeat();
      expect(service.health().STATUS_GOED).toBe(true);     // geen nieuwe fout sinds het vorige bericht
      expect(verstuurd).toHaveLength(0);
   });

   it('health: de eerste verstuurde heartbeat na een storing telt de fouten zonder verbinding wel mee', () =>
   {
      verbonden = false;
      service.onApplicationBootstrap();
      service.registreerFout('[MqttService] broker niet bereikbaar', new Date());
      jest.advanceTimersByTime(21000);
      service.minuutHeartbeat();
      expect(service.health().STATUS_GOED).toBe(true);

      verbonden = true;
      service.onVerbonden();
      expect(verstuurd[0].STATUS_GOED).toBe(false);
      expect(service.health()).toBe(verstuurd[0]);
   });

   it('health: na het afsluiten "Applicatie gestopt", ook zonder verbinding', async () =>
   {
      verbonden = false;
      service.onApplicationBootstrap();
      await service.beforeApplicationShutdown();
      expect(service.health().STATUS_GOED).toBe(false);
      expect(service.health().DETAILS.LAATSTE_FOUT).toBe('Applicatie gestopt');
   });
});
