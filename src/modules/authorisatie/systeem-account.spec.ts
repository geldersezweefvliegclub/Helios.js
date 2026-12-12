import {HttpException, HttpStatus} from '@nestjs/common';
import {RefLid} from '@prisma/client';
import {maakPermissieService} from './permissie.service.testhelper';
import {Rol} from '../../core/enums/Rol';
import {LidType} from '../../core/enums/LidType';
import {RoosterController} from '../rooster/rooster.controller';
import {RoosterService} from '../rooster/rooster.service';
import {DagInfoController} from '../dag-info/dag-info.controller';
import {DagInfoService} from '../dag-info/dag-info.service';
import {DienstenService} from '../diensten/diensten.service';
import {ProgressieController} from '../progressie/progressie.controller';
import {ProgressieService} from '../progressie/progressie.service';
import {CompetentiesService} from '../competenties/competenties.service';
import {TypesService} from '../types/types.service';
import {LedenService} from '../leden/leden.service';
import {LedenController} from '../leden/leden.controller';
import {UpdateOperRoosterDto} from '../../generated/nestjs-dto/update-operRooster.dto';
import {CreateOperDagInfoDto} from '../../generated/nestjs-dto/create-operDagInfo.dto';
import {CreateOperProgressieDto} from '../../generated/nestjs-dto/create-operProgressie.dto';
import {GetObjectsOperProgressieRequest} from '../progressie/GetObjectsOperProgressieRequest';
import {GetObjectsRefLedenRequest} from '../leden/GetObjectsRefLedenRequest';

// Een systeem account (lidtype Systeem account, het account van een koppeling) heeft geen extra rol nodig: welke
// endpoints het mag aanroepen bepaalt ref_permissie (heeftToegang), de data-controles beperken het niet
// (PermissieService.heeftOnbeperkteDataToegang)

const maakLid = (velden: Partial<RefLid> = {}): RefLid => ({
   ID: 50, NAAM: 'Lid', LIDTYPE_ID: LidType.Lid,
   BEHEERDER: false, CIMT: false, INSTRUCTEUR: false, RAPPORTEUR: false, LIERIST: false, LIERIST_IO: false,
   DDWV_CREW: false, DDWV_BEHEERDER: false, STARTLEIDER: false, TECHNICUS: false, ROOSTER: false,
   STARTTOREN: false, SLEEPVLIEGER: false, GASTENVLIEGER: false, ROLLEN_ID: null, PRIVACY: false,
   ...velden,
} as RefLid);

// account van een koppeling: lidtype Systeem account, geen rollen
const koppeling = maakLid({ID: 90, NAAM: 'koppeling', LIDTYPE_ID: LidType.SysteemAccount});
const gewoonLid = maakLid({ID: 50});

const status = async (actie: Promise<unknown>) => actie.then(() => 200, (e: HttpException) => e.getStatus());

describe('PermissieService.heeftOnbeperkteDataToegang', () =>
{
   it('beheerder en systeem account (lidtype) wel, andere rollen en lidtypes niet', async () =>
   {
      const {service} = await maakPermissieService();
      expect(service.heeftOnbeperkteDataToegang(maakLid({BEHEERDER: true}))).toBe(true);
      expect(service.heeftOnbeperkteDataToegang(maakLid({ROLLEN_ID: `${Rol.Beheerder}`}))).toBe(true);
      expect(service.heeftOnbeperkteDataToegang(koppeling)).toBe(true);

      expect(service.heeftOnbeperkteDataToegang(gewoonLid)).toBe(false);
      expect(service.heeftOnbeperkteDataToegang(maakLid({ROLLEN_ID: `${Rol.Instructeur},${Rol.CIMT},${Rol.DDWVBeheerder}`}))).toBe(false);
      expect(service.heeftOnbeperkteDataToegang(maakLid({LIDTYPE_ID: LidType.DDWV}))).toBe(false);
      // de vervallen rol Systeem koppeling (2714) in ROLLEN_ID telt niet meer, alleen het lidtype
      expect(service.heeftOnbeperkteDataToegang(maakLid({ROLLEN_ID: '2714'}))).toBe(false);
      expect(service.minimaleWachtwoordLengte(maakLid({ROLLEN_ID: '2714'}))).toBe(5);
      expect(service.minimaleWachtwoordLengte(koppeling)).toBe(32);
   });

   it('heeftToegang blijft gelden: zonder ref_permissie krijgt een systeem account 401', async () =>
   {
      const {service} = await maakPermissieService([{ROL_ID: LidType.SysteemAccount, ENDPOINT: 'Rooster.UpdateObject'}]);
      expect(() => service.heeftToegang(koppeling, 'Rooster.UpdateObject')).not.toThrow();
      let fout: HttpException | undefined;
      try { service.heeftToegang(koppeling, 'Rooster.DeleteObject'); } catch (e) { fout = e as HttpException; }
      expect(fout?.getStatus()).toBe(HttpStatus.UNAUTHORIZED);
   });
});

describe('systeem account en de impliciete rol Iedereen', () =>
{
   it('systeem account krijgt Iedereen niet: zonder eigen regel 401, met een regel voor lidtype 613 toegang', async () =>
   {
      const {service} = await maakPermissieService([
         {ROL_ID: Rol.Iedereen, ENDPOINT: 'Leden.UpdateObject'},
         {ROL_ID: Rol.Iedereen, ENDPOINT: 'Startlijst.GetObjects'},
         {ROL_ID: Rol.Iedereen, ENDPOINT: 'Journaal.*'},
         {ROL_ID: LidType.SysteemAccount, ENDPOINT: 'Startlijst.GetObjects'}]);
      const fout = (user: RefLid, functie: string) =>
      {
         try { service.heeftToegang(user, functie); return 200; } catch (e) { return (e as HttpException).getStatus(); }
      };

      expect(fout(koppeling, 'Leden.UpdateObject')).toBe(HttpStatus.UNAUTHORIZED);
      expect(fout(koppeling, 'Journaal.GetObjects')).toBe(HttpStatus.UNAUTHORIZED);
      expect(fout(koppeling, 'Startlijst.GetObjects')).toBe(200);

      // een gewone gebruiker houdt Iedereen, de beheerder mag altijd
      expect(fout(gewoonLid, 'Leden.UpdateObject')).toBe(200);
      expect(fout(gewoonLid, 'Journaal.GetObjects')).toBe(200);
      expect(fout(maakLid({BEHEERDER: true, LIDTYPE_ID: LidType.SysteemAccount}), 'Permissie.AddObject')).toBe(200);
   });
});

describe('systeem account zonder extra rol: data-controles laten door', () =>
{
   it('Rooster.UpdateObject (helios_ddwv): systeem account wel, gewoon lid 401 op de data', async () =>
   {
      // ook Iedereen mag het endpoint, zodat het verschil in de data-controle zit
      const {service} = await maakPermissieService([
         {ROL_ID: LidType.SysteemAccount, ENDPOINT: 'Rooster.UpdateObject'},
         {ROL_ID: Rol.Iedereen, ENDPOINT: 'Rooster.UpdateObject'}]);
      const roosterService = {
         Guid2Id: jest.fn(async () => 7),
         UpdateObject: jest.fn(async (id: number, data: object) => ({ID: id, DATUM: new Date('2026-12-11'), ...data})),
      };
      const controller = new RoosterController(roosterService as unknown as RoosterService, service);
      const update = (user: RefLid) => controller.UpdateObject(user, 'guid', {DDWV: false} as UpdateOperRoosterDto);

      expect(await status(update(koppeling))).toBe(200);
      expect(await status(update(gewoonLid))).toBe(HttpStatus.UNAUTHORIZED);
   });

   it('Rooster.UpdateObject zonder ref_permissie voor het systeem account geeft 401', async () =>
   {
      const {service} = await maakPermissieService();
      const controller = new RoosterController({Guid2Id: jest.fn(async () => 7)} as unknown as RoosterService, service);
      expect(await status(controller.UpdateObject(koppeling, 'guid', {DDWV: false} as UpdateOperRoosterDto))).toBe(HttpStatus.UNAUTHORIZED);
   });

   it('Daginfo.AddObject (helios_ddwv) met alleen het lidtype Systeem account', async () =>
   {
      const {service} = await maakPermissieService([{ROL_ID: LidType.SysteemAccount, ENDPOINT: 'Daginfo.AddObject'}]);
      const dagInfoService = {AddObject: jest.fn(async (data: object) => ({ID: 1, ...data}))};
      const controller = new DagInfoController(dagInfoService as unknown as DagInfoService, service,
         {} as RoosterService, {} as DienstenService);

      expect(await status(controller.AddObject(koppeling, {DATUM: '2026-12-11'} as unknown as CreateOperDagInfoDto))).toBe(200);
      expect(dagInfoService.AddObject).toHaveBeenCalledWith(expect.anything(), koppeling.ID);
      // een gewoon lid heeft geen ref_permissie
      expect(await status(controller.AddObject(gewoonLid, {DATUM: '2026-12-11'} as unknown as CreateOperDagInfoDto))).toBe(HttpStatus.UNAUTHORIZED);
   });

   describe('Progressie (gsheet2helios)', () =>
   {
      const progressieService = {
         ParamsGuids2Ids: jest.fn(async (p: object) => p),
         GetObjects: jest.fn(async () => ({totaal: 0, dataset: []})),
         AddObject: jest.fn(async (data: object) => ({ID: 1, GELDIG_TOT: null, ...data})),
      };
      const ledenService = {OptioneelGuid2Id: jest.fn(async (guid?: string) => guid ? 60 : undefined)};
      const maakController = async () =>
      {
         const {service} = await maakPermissieService([
            {ROL_ID: Rol.Iedereen, ENDPOINT: 'Progressie.GetObjects'},
            {ROL_ID: LidType.SysteemAccount, ENDPOINT: 'Progressie.GetObjects'},
            {ROL_ID: LidType.SysteemAccount, ENDPOINT: 'Progressie.AddObject'}]);
         return new ProgressieController(progressieService as unknown as ProgressieService, {} as CompetentiesService,
            {} as TypesService, ledenService as unknown as LedenService, service);
      };

      it('GetObjects van een ander lid: systeem account wel, gewoon lid 401', async () =>
      {
         const controller = await maakController();
         const vraag = () => Object.assign(new GetObjectsOperProgressieRequest(), {LID_GUID: 'ander-lid'});
         expect(await status(controller.GetObjects(koppeling, vraag()))).toBe(200);
         expect(await status(controller.GetObjects(gewoonLid, vraag()))).toBe(HttpStatus.UNAUTHORIZED);
      });

      it('AddObject voor een ander lid zonder rol Instructeur; INSTRUCTEUR_ID wordt het koppeling-account', async () =>
      {
         const controller = await maakController();
         const obj = await controller.AddObject(koppeling, {LID_ID: 60, COMPETENTIE_ID: 5} as CreateOperProgressieDto);
         expect(obj).toMatchObject({LID_ID: 60, COMPETENTIE_ID: 5, INSTRUCTEUR_ID: koppeling.ID});
      });
   });

   it('Leden.GetObjects: systeem account krijgt alle lidtypes, gewoon lid alleen de clubleden', async () =>
   {
      const {service} = await maakPermissieService([
         {ROL_ID: Rol.Iedereen, ENDPOINT: 'Leden.GetObjects'},
         {ROL_ID: LidType.SysteemAccount, ENDPOINT: 'Leden.GetObjects'}]);
      let params: GetObjectsRefLedenRequest | undefined;
      const ledenService = {
         ParamsGuids2Ids: jest.fn(async (p: object) => p),
         GetObjects: jest.fn(async (p: GetObjectsRefLedenRequest) => { params = p; return {totaal: 0, dataset: []}; }),
      };
      const controller = new LedenController(ledenService as unknown as LedenService, service);

      await controller.GetObjects(koppeling, 'https://api.example', new GetObjectsRefLedenRequest());
      expect(params?.TYPES).toBeUndefined();

      await controller.GetObjects(gewoonLid, 'https://api.example', new GetObjectsRefLedenRequest());
      expect(params?.TYPES).not.toContain(LidType.SysteemAccount);
      expect(params?.TYPES).toContain(LidType.Lid);
   });
});
