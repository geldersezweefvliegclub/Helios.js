import 'reflect-metadata';
import {plainToInstance} from 'class-transformer';
import {validate} from 'class-validator';
import {GetObjectsOperProgressieRequest} from '../../modules/progressie/GetObjectsOperProgressieRequest';

// CSVTransform + @IsInt({each: true}): een lijst getallen in de query, ongeldige waarden geven een validatiefout
describe('CSVTransform met IsInt', () =>
{
   const controleer = async (IN: string) =>
   {
      const request = plainToInstance(GetObjectsOperProgressieRequest, {IN});
      const fouten = await validate(request, {whitelist: true, forbidNonWhitelisted: true});
      return {IN: request.IN, fout: fouten.some(f => f.property === 'IN')};
   };

   it('zet een CSV lijst om naar getallen', async () =>
   {
      expect(await controleer('253, 263')).toEqual({IN: [253, 263], fout: false});
   });

   it('laat lege waarden weg', async () =>
   {
      expect(await controleer('253,,263,')).toEqual({IN: [253, 263], fout: false});
   });

   it('geeft een fout bij een waarde die geen geheel getal is', async () =>
   {
      expect((await controleer('abc')).fout).toBe(true);
      expect((await controleer('253,abc')).fout).toBe(true);
      expect((await controleer('2.5')).fout).toBe(true);
   });
});
