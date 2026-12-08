import {HttpException, HttpStatus} from '@nestjs/common';
import {SysteemStatusService} from './systeem-status.service';
import {HeartbeatEvent} from '../../mqtt/mqtt.events';
import {MqttService} from '../../mqtt/mqtt.service';

describe('SysteemStatusService', () =>
{
   let service: SysteemStatusService;
   let gewist: string[];

   beforeEach(() =>
   {
      gewist = [];
      service = new SysteemStatusService({wisRetained: async (topic: string) => {gewist.push(topic);}} as unknown as MqttService);
   });

   afterEach(() => jest.useRealTimers());

   it('geeft een lege dataset zonder heartbeats', () =>
   {
      const resultaat = service.GetSystemStatus({});
      expect(resultaat.dataset).toEqual([]);
      expect(resultaat.totaal).toBe(0);
   });

   it('geeft de heartbeats gesorteerd op naam, met LAATSTE_HEARTBEAT en de details', () =>
   {
      service.VerwerkHeartbeat(new HeartbeatEvent('helios-sync', false, {fout: 'e-boekhouden'}, new Date(), `gezc/heartbeat/${'helios-sync'}`));
      service.VerwerkHeartbeat(new HeartbeatEvent('flarm', true, undefined, new Date(), `gezc/heartbeat/${'flarm'}`));

      const {dataset} = service.GetSystemStatus({});
      expect(dataset.map(d => d.NAAM)).toEqual(['flarm', 'helios-sync']);
      expect(dataset[0].STATUS_GOED).toBe(true);
      expect(dataset[1].STATUS_GOED).toBe(false);
      expect(JSON.parse(dataset[1].DETAILS)).toMatchObject({fout: 'e-boekhouden'});
      expect(JSON.parse(dataset[1].DETAILS).LAATSTE_HEARTBEAT).toBeDefined();
   });

   it('de laatste heartbeat van een applicatie telt', () =>
   {
      service.VerwerkHeartbeat(new HeartbeatEvent('flarm', false, undefined, new Date(), `gezc/heartbeat/${'flarm'}`));
      service.VerwerkHeartbeat(new HeartbeatEvent('flarm', true, undefined, new Date(), `gezc/heartbeat/${'flarm'}`));
      const {dataset} = service.GetSystemStatus({});
      expect(dataset).toHaveLength(1);
      expect(dataset[0].STATUS_GOED).toBe(true);
   });

   it('een te oude heartbeat geeft STATUS_GOED = false met een melding', () =>
   {
      service.VerwerkHeartbeat(new HeartbeatEvent('flarm', true, undefined, new Date(Date.now() - 10 * 60 * 1000), 'gezc/heartbeat/flarm'));

      const [status] = service.GetSystemStatus({}).dataset;
      expect(status.STATUS_GOED).toBe(false);
      expect(JSON.parse(status.DETAILS).MELDING).toContain('180 seconden');
   });

   it('GetBoolStatus is true zonder heartbeats en als alles goed is', () =>
   {
      expect(service.GetBoolStatus()).toBe(true);
      service.VerwerkHeartbeat(new HeartbeatEvent('flarm', true, undefined, new Date(), `gezc/heartbeat/${'flarm'}`));
      service.VerwerkHeartbeat(new HeartbeatEvent('helios-sync', true, undefined, new Date(Date.now() - 2 * 60 * 1000), 'gezc/heartbeat/helios-sync'));
      expect(service.GetBoolStatus()).toBe(true);
   });

   it('GetBoolStatus is false als een applicatie een fout meldt', () =>
   {
      service.VerwerkHeartbeat(new HeartbeatEvent('flarm', true, undefined, new Date(), `gezc/heartbeat/${'flarm'}`));
      service.VerwerkHeartbeat(new HeartbeatEvent('helios-sync', false, undefined, new Date(), `gezc/heartbeat/${'helios-sync'}`));
      expect(service.GetBoolStatus()).toBe(false);
   });

   it('GetBoolStatus is false als een applicatie al 3 minuten niets gemeld heeft', () =>
   {
      service.VerwerkHeartbeat(new HeartbeatEvent('flarm', true, undefined, new Date(Date.now() - 181 * 1000), 'gezc/heartbeat/flarm'));
      expect(service.GetBoolStatus()).toBe(false);
   });

   it('ResetSystemStatus wist alle heartbeats, ook de bewaarde op de broker', async () =>
   {
      service.VerwerkHeartbeat(new HeartbeatEvent('flarm', false, undefined, new Date(), `gezc/heartbeat/${'flarm'}`));
      await service.ResetSystemStatus();
      expect(gewist).toEqual(['gezc/heartbeat/flarm']);
      expect(service.GetSystemStatus({}).dataset).toEqual([]);
      expect(service.GetBoolStatus()).toBe(true);
   });

   it('geeft 304 als de hash ongewijzigd is', () =>
   {
      service.VerwerkHeartbeat(new HeartbeatEvent('flarm', true, undefined, new Date(), `gezc/heartbeat/${'flarm'}`));
      const {hash} = service.GetSystemStatus({});
      try
      {
         service.GetSystemStatus({HASH: hash});
         fail('verwacht 304');
      }
      catch (err)
      {
         expect(err).toBeInstanceOf(HttpException);
         expect((err as HttpException).getStatus()).toBe(HttpStatus.NOT_MODIFIED);
      }
   });
});
