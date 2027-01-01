import {HttpStatus} from '@nestjs/common';
import {EventEmitter2} from '@nestjs/event-emitter';
import {VliegtuigBerichtenService} from './vliegtuig-berichten.service';
import {DbService} from '../../database/db-service/db.service';
import {GetObjectsOperVliegtuigBerichtenRequest} from './GetObjectsOperVliegtuigBerichtenRequest';

const BERICHT = {ID: 1, VLIEGTUIG_ID: 224, DATUM: new Date(), EXT_REF: 'spaces/A/messages/1', BERICHT: 'Band is vervangen', CHAT_BERICHT_JSON: '{"text":"x"}', VERWIJDERD: false};

describe('VliegtuigBerichtenService', () =>
{
   const findMany = jest.fn(async () => []);
   const findUnique = jest.fn();
   const create = jest.fn(async () => BERICHT);
   const update = jest.fn(async () => BERICHT);
   const emit = jest.fn();
   const dbService = {operVliegtuigBericht: {findMany, findUnique, create, update, count: jest.fn(async () => 0)}};
   const service = new VliegtuigBerichtenService(dbService as unknown as DbService, {emit} as unknown as EventEmitter2);

   beforeEach(() => { jest.clearAllMocks(); findUnique.mockResolvedValue(null); });

   // de argumenten van findMany na GetObjects met deze parameters
   const zoek = async (params: Partial<GetObjectsOperVliegtuigBerichtenRequest>) =>
   {
      await service.GetObjects(Object.assign(new GetObjectsOperVliegtuigBerichtenRequest(), params));
      return (findMany.mock.calls[0] as unknown as [{where: {AND: Record<string, unknown>[]}, omit: unknown}])[0];
   };

   it('zonder datum worden alle jaren doorzocht, niet alleen het huidige jaar', async () =>
   {
      expect((await zoek({})).where.AND).toContainEqual({DATUM: {gte: undefined, lte: undefined}});
   });

   it('met alleen een einddatum is het begin onbeperkt', async () =>
   {
      expect((await zoek({EIND_DATUM: new Date(2020, 4, 1)})).where.AND)
         .toContainEqual({DATUM: {gte: undefined, lte: new Date(2020, 4, 1, 23, 59, 59, 999)}});
   });

   it('CHAT_BERICHT_JSON zit niet in de lijst', async () =>
   {
      expect((await zoek({})).omit).toEqual({CHAT_BERICHT_JSON: true});
   });

   it('een bericht dat al bestaat geeft 409', async () =>
   {
      findUnique.mockResolvedValue({ID: 7});
      await expect(service.AddObject({...BERICHT}, 1)).rejects.toMatchObject({status: HttpStatus.CONFLICT});
      expect(create).not.toHaveBeenCalled();
   });

   it('bij wijzigen mag het bericht zijn eigen EXT_REF houden', async () =>
   {
      findUnique.mockResolvedValue(BERICHT);
      await service.UpdateObject(1, {EXT_REF: BERICHT.EXT_REF}, 1);
      expect(update).toHaveBeenCalled();
   });

   it('CHAT_BERICHT_JSON gaat niet mee in het event voor audit en MQTT, wel naar de database', async () =>
   {
      await service.AddObject({...BERICHT}, 1);
      expect(create).toHaveBeenCalledWith({data: BERICHT});
      const [, , , data, result] = emit.mock.calls[0];
      expect(data).not.toHaveProperty('CHAT_BERICHT_JSON');
      expect(result).not.toHaveProperty('CHAT_BERICHT_JSON');
      expect(result).toHaveProperty('BERICHT', BERICHT.BERICHT);
   });
});
