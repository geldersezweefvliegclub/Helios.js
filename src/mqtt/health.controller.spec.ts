import type {Response} from 'express';
import {HealthController} from './health.controller';
import {HeartbeatService} from './heartbeat.service';
import {HeartbeatBericht} from './mqtt.types';

describe('HealthController', () =>
{
   const bericht = (goed: boolean): HeartbeatBericht => ({
      NAAM: 'Helios API/Test', STATUS_GOED: goed, TIJD: new Date().toISOString(),
      DETAILS: {UPTIME: 1, VERSIE: '1.0.0', LAATSTE_FOUT_TIJD: null, LAATSTE_FOUT: null},
   });

   function aanroep(b: HeartbeatBericht): {status: number | undefined, body: HeartbeatBericht}
   {
      let status: number | undefined;
      const res = {status: (s: number) => { status = s; return res; }} as unknown as Response;
      const controller = new HealthController({health: () => b} as unknown as HeartbeatService);
      return {body: controller.health(res), status};
   }

   it('STATUS_GOED geeft 200 en het heartbeat bericht', () =>
   {
      const b = bericht(true);
      expect(aanroep(b)).toEqual({status: 200, body: b});
   });

   it('STATUS_GOED onwaar geeft 503', () =>
   {
      expect(aanroep(bericht(false)).status).toBe(503);
   });
});
