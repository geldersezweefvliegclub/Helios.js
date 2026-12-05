import {HttpException, HttpStatus} from '@nestjs/common';
import {GuidModel, IHeliosService} from './IHeliosService';

const GUID_A = '11111111-1111-4111-8111-111111111111';
const GUID_B = '22222222-2222-4222-8222-222222222222';
const ONBEKEND = '33333333-3333-4333-8333-333333333333';
const tabel: Record<string, number> = {[GUID_A]: 1, [GUID_B]: 2};

// een service met een nagebootste tabel van twee records
class TestService extends IHeliosService
{
   protected guidModel(): GuidModel
   {
      return {
         findUnique: async ({where}) => tabel[where.GUID] ? {ID: tabel[where.GUID]} : null,
         findMany: async ({where}) => where.GUID.in.filter(g => tabel[g]).map(g => ({ID: tabel[g]})),
      };
   }
}

describe('IHeliosService GUID naar ID', () =>
{
   const service = new TestService();
   const status = async (actie: Promise<unknown>) => actie.then(() => 200, (e: HttpException) => e.getStatus());

   it('IdVanGuid geeft het ID van het record', async () =>
   {
      expect(await service.IdVanGuid(GUID_B)).toBe(2);
   });

   it('IdVanGuid: 400 zonder GUID of met een ongeldige GUID, 404 als het record niet bestaat', async () =>
   {
      expect(await status(service.IdVanGuid(undefined))).toBe(HttpStatus.BAD_REQUEST);
      expect(await status(service.IdVanGuid('12'))).toBe(HttpStatus.BAD_REQUEST);
      expect(await status(service.IdVanGuid(ONBEKEND))).toBe(HttpStatus.NOT_FOUND);
   });

   it('OptioneelIdVanGuid: zonder GUID undefined in plaats van een fout', async () =>
   {
      expect(await service.OptioneelIdVanGuid(undefined)).toBeUndefined();
      expect(await service.OptioneelIdVanGuid(GUID_A)).toBe(1);
   });

   it('IdsVanGuids slaat onbekende GUIDs over', async () =>
   {
      expect(await service.IdsVanGuids([GUID_A, ONBEKEND, GUID_B])).toEqual([1, 2]);
      expect(await service.IdsVanGuids(undefined)).toBeUndefined();
   });

   it('GuidsNaarIds zet GUID en GUIDs om naar ID en IDs; een onbekende GUID geeft geen resultaat', async () =>
   {
      expect(await service.GuidsNaarIds({GUID: GUID_A})).toEqual({ID: 1});
      expect(await service.GuidsNaarIds({GUIDs: [GUID_B, ONBEKEND]})).toEqual({IDs: [2]});
      expect(await service.GuidsNaarIds({GUID: ONBEKEND})).toEqual({ID: 0});
   });
});
