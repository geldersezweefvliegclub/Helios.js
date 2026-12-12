import {HttpException, HttpStatus} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {EventEmitter2} from '@nestjs/event-emitter';
import {RefLid} from '@prisma/client';
import {LedenService} from './leden.service';
import {DbService} from '../../database/db-service/db.service';
import {ProgressieService} from '../progressie/progressie.service';
import {maakPermissieService} from '../authorisatie/permissie.service.testhelper';
import {TypesService} from '../types/types.service';
import {Rol} from '../../core/enums/Rol';
import {TypesGroep} from '../../core/enums/TypesGroep';

describe('LedenService controle ROLLEN_ID', () =>
{
   const dbLid = {ID: 10, NAAM: 'Lid', LIDTYPE_ID: 602, LIDNR: '123'} as RefLid;
   const dbService = {
      refLid: {
         findUnique: jest.fn(async () => dbLid),
         findFirst: jest.fn(async () => null),
         create: jest.fn(async ({data}) => ({...dbLid, ...data})),
         update: jest.fn(async ({data}) => ({...dbLid, ...data})),
      },
   };
   // enkel de vaste rollen bestaan als type in de groep Rollen
   const typesService = {
      GetObjects: jest.fn(async (params: {IDs: number[], GROEP: number}) => ({
         dataset: params.IDs.filter(id => params.GROEP === TypesGroep.Rollen && id >= Rol.Beheerder && id <= Rol.Iedereen).map(ID => ({ID})),
      })),
   };
   let service: LedenService;
   beforeAll(async () => service = new LedenService(
      dbService as unknown as DbService,
      {emit: jest.fn()} as unknown as EventEmitter2,
      {} as ProgressieService,
      {} as ConfigService,
      (await maakPermissieService()).service,
      typesService as unknown as TypesService));
   const status = async (actie: Promise<unknown>) => actie.then(() => 200, (e: HttpException) => e.getStatus());

   beforeEach(() => jest.clearAllMocks());

   it('bestaande rollen worden opgeslagen', async () =>
   {
      expect(await status(service.UpdateObject(10, {ROLLEN_ID: `${Rol.Instructeur},${Rol.Startleider}`}, 1))).toBe(200);
      expect(dbService.refLid.update).toHaveBeenCalled();
   });

   it('onbekende rol geeft 400 bij UpdateObject en AddObject, er wordt niets opgeslagen', async () =>
   {
      expect(await status(service.UpdateObject(10, {ROLLEN_ID: `${Rol.Instructeur},999`}, 1))).toBe(HttpStatus.BAD_REQUEST);
      expect(await status(service.AddObject({NAAM: 'Nieuw', LIDTYPE_ID: 602, ROLLEN_ID: '999'}, 1))).toBe(HttpStatus.BAD_REQUEST);
      expect(dbService.refLid.update).not.toHaveBeenCalled();
      expect(dbService.refLid.create).not.toHaveBeenCalled();
   });

   it('de impliciete rol Iedereen kan niet worden toegekend', async () =>
   {
      expect(await status(service.UpdateObject(10, {ROLLEN_ID: `${Rol.Instructeur},${Rol.Iedereen}`}, 1))).toBe(HttpStatus.BAD_REQUEST);
      expect(dbService.refLid.update).not.toHaveBeenCalled();
   });

   it('geen of lege ROLLEN_ID vraagt geen types op', async () =>
   {
      await service.UpdateObject(10, {WOONPLAATS: 'Teststad'}, 1);
      await service.UpdateObject(10, {ROLLEN_ID: null}, 1);
      expect(typesService.GetObjects).not.toHaveBeenCalled();
   });

   it('een gegeven lidnummer mag niet gewijzigd of leeg gemaakt worden (debiteurnummer e-Boekhouden)', async () =>
   {
      expect(await status(service.UpdateObject(10, {LIDNR: '456'}, 1))).toBe(HttpStatus.BAD_REQUEST);
      expect(await status(service.UpdateObject(10, {LIDNR: null}, 1))).toBe(HttpStatus.BAD_REQUEST);
      expect(dbService.refLid.update).not.toHaveBeenCalled();

      // hetzelfde lidnummer meesturen (Pegasus stuurt het hele record) of weglaten mag wel
      expect(await status(service.UpdateObject(10, {LIDNR: '123', WOONPLAATS: 'Teststad'}, 1))).toBe(200);
      expect(await status(service.UpdateObject(10, {WOONPLAATS: 'Teststad'}, 1))).toBe(200);
   });

   it('een leeg lidnummer mag gevuld worden', async () =>
   {
      dbService.refLid.findUnique.mockResolvedValueOnce({...dbLid, LIDNR: null});
      expect(await status(service.UpdateObject(10, {LIDNR: '202601'}, 1))).toBe(200);
   });
});

describe('LedenService.UploadAvatar', () =>
{
   const GUID = '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';
   // lid zonder inlognaam: logt in met Google
   const dbLid = {ID: 10, GUID, NAAM: 'Lid', INLOGNAAM: null} as RefLid;
   let avatarDir: string;
   let service: LedenService;

   beforeAll(async () =>
   {
      const fs = await import('fs/promises');
      const os = await import('os');
      const path = await import('path');
      avatarDir = await fs.mkdtemp(path.join(os.tmpdir(), 'avatars-'));
      const dbService = {refLid: {findUnique: jest.fn(async () => dbLid)}};
      service = new LedenService(
         dbService as unknown as DbService,
         {emit: jest.fn()} as unknown as EventEmitter2,
         {} as ProgressieService,
         {get: () => avatarDir} as unknown as ConfigService,
         (await maakPermissieService()).service,
         {} as TypesService);
      jest.spyOn(service, 'UpdateObject').mockResolvedValue(dbLid);
   });

   afterAll(async () => (await import('fs/promises')).rm(avatarDir, {recursive: true, force: true}));

   it('slaat alleen de bestandsnaam op: GUID van het lid met tijdstempel, ook zonder inlognaam', async () =>
   {
      const bestandsnaam = await service.UploadAvatar(10, 'data:image/png;base64,iVBORw0KGgo=', 1);

      expect(bestandsnaam).toMatch(new RegExp(`^${GUID}-\\d{14}\\.png$`));
      const fs = await import('fs/promises');
      expect(await fs.readdir(avatarDir)).toEqual([bestandsnaam]);
      expect(service.UpdateObject).toHaveBeenCalledWith(10, {AVATAR: bestandsnaam}, 1);
   });
});
