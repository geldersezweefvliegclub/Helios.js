import {HttpException, HttpStatus} from '@nestjs/common';
import {RefLid} from '@prisma/client';
import {maakPermissieService} from '../authorisatie/permissie.service.testhelper';
import {Rol} from '../../core/enums/Rol';
import {LidType} from '../../core/enums/LidType';
import {VliegtuigBerichtenController} from './vliegtuig-berichten.controller';
import {VliegtuigBerichtenService} from './vliegtuig-berichten.service';
import {LedenService} from '../leden/leden.service';
import {VliegtuigenService} from '../vliegtuigen/vliegtuigen.service';
import {JournaalService} from '../journaal/journaal.service';
import {CreateOperVliegtuigBerichtDto} from '../../generated/nestjs-dto/create-operVliegtuigBericht.dto';
import {GetObjectsOperVliegtuigBerichtenRequest} from './GetObjectsOperVliegtuigBerichtenRequest';

const lid = {ID: 50, NAAM: 'Lid', LIDTYPE_ID: LidType.Lid, ROLLEN_ID: null} as RefLid;
const koppeling = {ID: 90, NAAM: 'helios2chat', LIDTYPE_ID: LidType.SysteemAccount, ROLLEN_ID: null} as RefLid;
const beheerder = {ID: 1, NAAM: 'Beheerder', LIDTYPE_ID: LidType.Lid, ROLLEN_ID: `${Rol.Beheerder}`} as RefLid;

const status = async (actie: Promise<unknown>) => actie.then(() => 200, (e: HttpException) => e.getStatus());

describe('VliegtuigBerichten rechten', () =>
{
   const maakController = async (permissies: {ROL_ID: number, ENDPOINT: string}[]) =>
   {
      const {service: permissieService} = await maakPermissieService(permissies);
      const ok = jest.fn(async () => ({}));
      const service = {Guid2Id: async () => 1, ParamsGuids2Ids: ok, GetObject: ok, GetObjects: ok, AddObject: ok, UpdateObject: ok, RemoveObject: ok};
      const gids = {Guids2Ids: async () => undefined};
      return new VliegtuigBerichtenController(service as unknown as VliegtuigBerichtenService, permissieService,
         gids as unknown as LedenService, gids as unknown as VliegtuigenService, gids as unknown as JournaalService);
   };
   const data = () => ({VLIEGTUIG_ID: 1, DATUM: new Date(), EXT_REF: 'x'} as CreateOperVliegtuigBerichtDto);

   // de regels uit de migraties 20270101120000 en 20270101130000
   const PERMISSIES = [
      ...['GetObject', 'GetObjects'].map(e => ({ROL_ID: Rol.Iedereen, ENDPOINT: `VliegtuigBerichten.${e}`})),
      ...['GetObject', 'GetObjects', 'AddObject', 'UpdateObject'].map(e => ({ROL_ID: LidType.SysteemAccount, ENDPOINT: `VliegtuigBerichten.${e}`})),
   ];

   it.each([
      ['lid', lid, HttpStatus.UNAUTHORIZED, HttpStatus.UNAUTHORIZED],
      ['systeem account', koppeling, 200, HttpStatus.UNAUTHORIZED],
      ['beheerder', beheerder, 200, 200],
   ])('%s: lezen mag, toevoegen/wijzigen en verwijderen/herstellen volgens ref_permissie', async (_naam, user, schrijven, verwijderen) =>
   {
      const c = await maakController(PERMISSIES);
      expect(await status(c.GetObject(user, 'guid'))).toBe(200);
      expect(await status(c.GetObjects(user, new GetObjectsOperVliegtuigBerichtenRequest()))).toBe(200);
      expect(await status(c.AddObject(user, data()))).toBe(schrijven);
      expect(await status(c.UpdateObject(user, 'guid', data()))).toBe(schrijven);
      expect(await status(c.DeleteObject(user, 'guid'))).toBe(verwijderen);
      expect(await status(c.RemoveObject(user, 'guid'))).toBe(verwijderen);
      expect(await status(c.RestoreObject(user, 'guid'))).toBe(verwijderen);
   });

   it('definitief verwijderen mag een lid niet, ook niet met een regel in ref_permissie', async () =>
   {
      const c = await maakController([{ROL_ID: Rol.Iedereen, ENDPOINT: 'VliegtuigBerichten.*'}]);
      expect(await status(c.DeleteObject(lid, 'guid'))).toBe(200);
      expect(await status(c.RemoveObject(lid, 'guid'))).toBe(HttpStatus.UNAUTHORIZED);
   });
});
