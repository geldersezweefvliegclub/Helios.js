import {HttpException, HttpStatus} from '@nestjs/common';
import {RefLid} from '@prisma/client';
import {LedenController} from './leden.controller';
import {LedenService} from './leden.service';
import {maakPermissieService} from '../authorisatie/permissie.service.testhelper';
import {Rol} from '../../core/enums/Rol';
import {LidType} from '../../core/enums/LidType';
import {UpdateRefLidDto} from '../../generated/nestjs-dto/update-refLid.dto';
import {plainToInstance} from 'class-transformer';
import {validate} from 'class-validator';

const maakLid = (velden: Partial<RefLid> = {}): RefLid => ({
   ID: 10, GUID: '6f1c2b3a-4d5e-4f60-8a7b-9c0d1e2f3a4b', NAAM: 'Lid', LIDTYPE_ID: 602,
   BEHEERDER: false, CIMT: false, INSTRUCTEUR: false, RAPPORTEUR: false, LIERIST: false, LIERIST_IO: false,
   DDWV_CREW: false, DDWV_BEHEERDER: false, STARTLEIDER: false, TECHNICUS: false, ROOSTER: false,
   STARTTOREN: false, SLEEPVLIEGER: false, GASTENVLIEGER: false, ROLLEN_ID: null, PRIVACY: false,
   ...velden,
} as RefLid);

describe('LedenController rollen (ROLLEN_ID)', () =>
{
   let dbLid: RefLid;
   let opgeslagen: Record<string, unknown>;
   let controller: LedenController;
   const ledenService = {
      GetObject: jest.fn(async () => dbLid),
      Guid2Id: jest.fn(async () => dbLid.ID),
      UpdateObject: jest.fn(async (_id: number, data: Record<string, unknown>) => { opgeslagen = data; return {...dbLid, ...data}; }),
   };

   const beheerder = maakLid({ID: 1, BEHEERDER: true, ROLLEN_ID: `${Rol.Beheerder}`});
   const rooster = maakLid({ID: 2, ROLLEN_ID: `${Rol.Rooster}`});
   const BASIS = 'https://api.example/helios';
   const update = (currentUser: RefLid, data: Partial<UpdateRefLidDto>) =>
      controller.UpdateObject(currentUser, BASIS, dbLid.GUID, {...data} as UpdateRefLidDto);
   const status = async (actie: Promise<unknown>) => actie.then(() => 200, (e: HttpException) => e.getStatus());

   beforeEach(async () =>
   {
      dbLid = maakLid();
      opgeslagen = {};
      // de roostermaker mag Leden endpoints gebruiken, de beheerder heeft altijd toegang
      const {service} = await maakPermissieService([{ROL_ID: Rol.Rooster, ENDPOINT: 'Leden.*'}]);
      controller = new LedenController(ledenService as unknown as LedenService, service);
   });

   it('beheerder slaat ROLLEN_ID op en de booleans volgen', async () =>
   {
      await update(beheerder, {ROLLEN_ID: `${Rol.Instructeur},${Rol.Startleider}`});
      expect(opgeslagen.ROLLEN_ID).toBe(`${Rol.Instructeur},${Rol.Startleider}`);
      expect(opgeslagen.INSTRUCTEUR).toBe(true);
      expect(opgeslagen.STARTLEIDER).toBe(true);
   });

   it('niet-beheerder met een onbekend rol-ID geeft 401 (alleen beheerder mag niet-vaste rollen wijzigen)', async () =>
   {
      expect(await status(update(rooster, {ROLLEN_ID: '999'}))).toBe(HttpStatus.UNAUTHORIZED);
   });

   it('DTO weigert ROLLEN_ID met andere tekens dan cijfers en komma\'s', async () =>
   {
      const fouten = (rollenId: string) => validate(plainToInstance(UpdateRefLidDto, {ROLLEN_ID: rollenId}));
      expect(await fouten('abc')).not.toHaveLength(0);
      expect(await fouten('2702; 2708')).not.toHaveLength(0);
      expect(await fouten('2702,2708')).toHaveLength(0);
      expect(await fouten('')).toHaveLength(0);
   });

   it('lid mag zelf GMAIL_VOORKEUR wijzigen, een ander lid niet', async () =>
   {
      // in productie mag Iedereen (2750) Leden.UpdateObject aanroepen, heeftDataToegang beperkt dat tot zichzelf
      const {service} = await maakPermissieService([{ROL_ID: Rol.Iedereen, ENDPOINT: 'Leden.*'}]);
      controller = new LedenController(ledenService as unknown as LedenService, service);

      const zelf = maakLid({ID: dbLid.ID});
      await update(zelf, {GMAIL_VOORKEUR: false});
      expect(opgeslagen.GMAIL_VOORKEUR).toBe(false);

      // roostermaker mag het lid wel bijwerken, maar niet de email voorkeur
      await update(rooster, {GMAIL_VOORKEUR: true});
      expect(opgeslagen).not.toHaveProperty('GMAIL_VOORKEUR');
   });

   it('minimale wachtwoordlengte: 5 standaard, 12 met beheerrol, 32 voor een systeem account (lidtype)', async () =>
   {
      const wachtwoord = (lengte: number) => 'x'.repeat(lengte);

      expect(await status(update(beheerder, {WACHTWOORD: wachtwoord(4)}))).toBe(HttpStatus.BAD_REQUEST);
      expect(await status(update(beheerder, {WACHTWOORD: wachtwoord(5)}))).toBe(200);

      dbLid = maakLid({INSTRUCTEUR: true, ROLLEN_ID: `${Rol.Instructeur}`});
      expect(await status(update(beheerder, {WACHTWOORD: wachtwoord(11)}))).toBe(HttpStatus.BAD_REQUEST);
      expect(await status(update(beheerder, {WACHTWOORD: wachtwoord(12)}))).toBe(200);

      dbLid = maakLid({LIDTYPE_ID: LidType.SysteemAccount});
      expect(await status(update(beheerder, {WACHTWOORD: wachtwoord(31)}))).toBe(HttpStatus.BAD_REQUEST);
      expect(await status(update(beheerder, {WACHTWOORD: wachtwoord(32)}))).toBe(200);

      // de rol die in dezelfde aanvraag wordt toegekend telt al mee
      dbLid = maakLid();
      expect(await status(update(beheerder, {ROLLEN_ID: `${Rol.CIMT}`, WACHTWOORD: wachtwoord(8)}))).toBe(HttpStatus.BAD_REQUEST);

      // net als het lidtype Systeem account dat in dezelfde aanvraag wordt gezet
      dbLid = maakLid();
      expect(await status(update(beheerder, {LIDTYPE_ID: LidType.SysteemAccount, WACHTWOORD: wachtwoord(12)}))).toBe(HttpStatus.BAD_REQUEST);
      expect(await status(update(beheerder, {LIDTYPE_ID: LidType.SysteemAccount, WACHTWOORD: wachtwoord(32)}))).toBe(200);
   });

   it('AVATAR: de URL uit GetObject wordt weer de bestandsnaam, het antwoord geeft de URL', async () =>
   {
      const obj = await update(beheerder, {AVATAR: `${BASIS}/avatars/abc-20261212151230.png`});
      expect(opgeslagen.AVATAR).toBe('abc-20261212151230.png');
      expect(obj.AVATAR).toBe(`${BASIS}/avatars/abc-20261212151230.png`);

      // een externe of oude URL blijft zoals hij is
      await update(beheerder, {AVATAR: 'https://oud.gezc.org/avatars/piet-2020.jpg'});
      expect(opgeslagen.AVATAR).toBe('https://oud.gezc.org/avatars/piet-2020.jpg');
   });

   it('beheerder DDWV mag LIDNR wijzigen, maar geen GMAIL', async () =>
   {
      const ddwvBeheerder = maakLid({ID: 3, DDWV_BEHEERDER: true, ROLLEN_ID: `${Rol.DDWVBeheerder}`});
      const {service} = await maakPermissieService([{ROL_ID: Rol.DDWVBeheerder, ENDPOINT: 'Leden.*'}]);
      controller = new LedenController(ledenService as unknown as LedenService, service);

      await update(ddwvBeheerder, {LIDNR: '201999', GMAIL: 'iemand'});
      expect(opgeslagen.LIDNR).toBe('201999');
      expect(opgeslagen).not.toHaveProperty('GMAIL');
   });

   it('rooster mag startleider toekennen, maar geen instructeur', async () =>
   {
      expect(await status(update(rooster, {ROLLEN_ID: `${Rol.Startleider}`}))).toBe(200);
      expect(await status(update(rooster, {ROLLEN_ID: `${Rol.Instructeur}`}))).toBe(HttpStatus.UNAUTHORIZED);
   });

   it('rol intrekken via ROLLEN_ID zet de boolean op false', async () =>
   {
      dbLid = maakLid({INSTRUCTEUR: true, STARTLEIDER: true, ROLLEN_ID: `${Rol.Instructeur},${Rol.Startleider}`});
      await update(beheerder, {ROLLEN_ID: `${Rol.Startleider}`});
      expect(opgeslagen.ROLLEN_ID).toBe(`${Rol.Startleider}`);
      expect(opgeslagen.INSTRUCTEUR).toBe(false);
   });

   it('oude client: boolean uitzetten haalt de rol uit ROLLEN_ID', async () =>
   {
      dbLid = maakLid({INSTRUCTEUR: true, ROLLEN_ID: `${Rol.Instructeur}`});
      await update(beheerder, {INSTRUCTEUR: false, ROLLEN_ID: `${Rol.Instructeur}`});
      expect(opgeslagen.ROLLEN_ID).toBeNull();
      expect(opgeslagen.INSTRUCTEUR).toBe(false);
   });

   it('beheerder kan de rol beheerder niet bij zichzelf intrekken', async () =>
   {
      dbLid = beheerder;
      expect(await status(update(beheerder, {ROLLEN_ID: ''}))).toBe(HttpStatus.UNAUTHORIZED);
   });
});

describe('LedenController privacyMask systeem account', () =>
{
   let controller: LedenController;
   const lid = () => maakLid({ID: 20, PRIVACY: true, INLOGNAAM: 'lid20', WACHTWOORD: 'hash',
      MEDICAL: new Date('2027-05-01'), NOODNUMMER: '0612345678', MOBIEL: '0611111111', TELEFOON: '0101234567',
      LIDNR: '20190012', ZUSTERCLUB_ID: 7, STATUSTYPE_ID: 1901, BREVET_NUMMER: 'B1', ADRES: 'Straat 1'} as Partial<RefLid>);

   beforeEach(async () =>
   {
      const {service} = await maakPermissieService([]);
      controller = new LedenController({} as unknown as LedenService, service);
   });

   it('systeem account krijgt alle gegevens, behalve wachtwoord en inlognaam', () =>
   {
      const koppeling = maakLid({ID: 3, LIDTYPE_ID: LidType.SysteemAccount});
      const obj = controller.privacyMask(lid(), koppeling);
      expect(obj).toMatchObject({MEDICAL: '2027-05-01', NOODNUMMER: '0612345678', MOBIEL: '0611111111',
         TELEFOON: '0101234567', LIDNR: '20190012', ZUSTERCLUB_ID: 7, STATUSTYPE_ID: 1901, BREVET_NUMMER: 'B1',
         ADRES: 'Straat 1'});
      expect(obj.WACHTWOORD).toBeNull();
      expect(obj.INLOGNAAM).toBeNull();
   });

   it('gewoon lid krijgt de afgeschermde gegevens van een ander lid niet', () =>
   {
      const obj = controller.privacyMask(lid(), maakLid({ID: 4}));
      expect(obj).toMatchObject({MEDICAL: null, NOODNUMMER: null, MOBIEL: null, LIDNR: null, ZUSTERCLUB_ID: null,
         STATUSTYPE_ID: null, ADRES: '****', WACHTWOORD: null, INLOGNAAM: null});
   });
});
