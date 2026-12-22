import {ConfigService} from '@nestjs/config';
import {EventEmitter2} from '@nestjs/event-emitter';
import {MqttService} from './mqtt.service';
import {HeartbeatEvent, MQTT_HEARTBEAT} from './mqtt.events';
import {HEARTBEAT_TOPIC} from './mqtt.types';

describe('MqttService', () =>
{
   let events: {naam: string, event: HeartbeatEvent}[];
   let service: MqttService;

   // een ontvangen bericht aanbieden zoals de MQTT client dat doet
   const ontvang = (topic: string, bericht: string) =>
      (service as unknown as {handleMessage: (t: string, p: Buffer) => void}).handleMessage(topic, Buffer.from(bericht));

   beforeEach(() =>
   {
      events = [];
      const eventEmitter = {emit: (naam: string, event: HeartbeatEvent) => events.push({naam, event})} as unknown as EventEmitter2;
      service = new MqttService({get: () => undefined} as unknown as ConfigService, eventEmitter);
   });

   it('zet een heartbeat om naar het event MQTT_HEARTBEAT, met de TIJD uit het bericht en het topic', () =>
   {
      ontvang(`${HEARTBEAT_TOPIC}/helios-sync/Local`,
         JSON.stringify({NAAM: 'helios-sync', STATUS_GOED: false, TIJD: '2026-12-07T10:00:00.000Z', DETAILS: {versie: '1.0'}}));

      expect(events).toHaveLength(1);
      expect(events[0].naam).toBe(MQTT_HEARTBEAT);
      expect(events[0].event.naam).toBe('helios-sync');
      expect(events[0].event.statusGoed).toBe(false);
      expect(events[0].event.details).toEqual({versie: '1.0'});
      expect(events[0].event.ontvangen.toISOString()).toBe('2026-12-07T10:00:00.000Z');
      expect(events[0].event.topic).toBe('gezc/heartbeat/helios-sync/Local');
   });

   it('negeert een leeg bericht (gewist retained bericht)', () =>
   {
      ontvang(`${HEARTBEAT_TOPIC}/flarm/Local`, '');
      expect(events).toEqual([]);
   });

   it('leest een heartbeat uit de envelope, zonder STATUS_GOED is de status goed', () =>
   {
      ontvang(HEARTBEAT_TOPIC, JSON.stringify({type: 'heartbeat', table: '', data: {NAAM: 'flarm'}, timestamp: 'x'}));

      expect(events).toHaveLength(1);
      expect(events[0].event.naam).toBe('flarm');
      expect(events[0].event.statusGoed).toBe(true);
   });

   it('negeert een heartbeat zonder NAAM of zonder JSON, en berichten op andere topics', () =>
   {
      ontvang(HEARTBEAT_TOPIC, 'geen json');
      ontvang(HEARTBEAT_TOPIC, JSON.stringify({STATUS_GOED: true}));
      ontvang('gezc/anders', JSON.stringify({NAAM: 'x'}));
      ontvang('gezc/heartbeatx', JSON.stringify({NAAM: 'x'}));
      expect(events).toEqual([]);
   });

   it('staat uit zonder MQTT_HOST en geeft dan een fout bij publish', async () =>
   {
      service.onApplicationBootstrap();
      expect(service.isGeconfigureerd()).toBe(false);
      await expect(service.publish('helios/factuur', 'factuur_contributie', 'oper_facturen', {})).rejects.toThrow('MQTT_HOST');
   });
});
