import {EventEmitter2} from '@nestjs/event-emitter';
import {JournaalService} from './journaal.service';
import {DbService} from '../../database/db-service/db.service';
import {GetObjectsOperJournaalRequest} from './GetObjectsOperJournaalRequest';

// De zoekfilters van GetObjects komen in de where van Prisma terecht
describe('JournaalService.GetObjects filters', () =>
{
   const findMany = jest.fn(async () => []);
   const dbService = {operJournaal: {findMany, count: jest.fn(async () => 0)}};
   const service = new JournaalService(dbService as unknown as DbService, {emit: jest.fn()} as unknown as EventEmitter2);

   // de condities uit de AND van de laatste findMany aanroep
   const condities = async (params: Partial<GetObjectsOperJournaalRequest>) =>
   {
      findMany.mockClear();
      await service.GetObjects(Object.assign(new GetObjectsOperJournaalRequest(), params));
      const args = (findMany.mock.calls[0] as unknown as [{where: {AND: Record<string, unknown>[]}}])[0];
      return args.where.AND;
   };

   it('filtert op de gekozen types rollend materieel (ROLLEND_ID)', async () =>
   {
      expect(await condities({ROLLEND_ID: [851, 852]})).toContainEqual({ROLLEND_ID: {in: [851, 852]}});
   });

   it('zonder ROLLEND_ID geen filter op rollend materieel', async () =>
   {
      expect(await condities({})).toContainEqual({ROLLEND_ID: {in: undefined}});
   });

   it('ROLLEND=true: alleen meldingen met rollend materieel', async () =>
   {
      expect(await condities({ROLLEND: true})).toContainEqual({ROLLEND_ID: {not: null}});
   });
});
