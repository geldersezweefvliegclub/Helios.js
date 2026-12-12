import {bestandsnaam, maakAccessLog} from './AccessLog';

describe('AccessLog', () =>
{
   it('maakt geen access log zonder ACCESS_LOG_DIR', () =>
   {
      const oud = process.env.ACCESS_LOG_DIR;
      delete process.env.ACCESS_LOG_DIR;
      expect(maakAccessLog()).toBeUndefined();
      if (oud !== undefined) process.env.ACCESS_LOG_DIR = oud;
   });

   it('het actieve bestand heet access.log, een geroteerd bestand access-JJJJ-MM-DD.log', () =>
   {
      const dag = new Date(2026, 11, 9);
      expect(bestandsnaam(null)).toBe('access.log');
      expect(bestandsnaam({index: 1, time: dag})).toBe('access-2026-12-09.log');
      expect(bestandsnaam({index: 2, time: dag})).toBe('access-2026-12-09-2.log');
   });
});
