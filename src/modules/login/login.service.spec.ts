import {UnauthorizedException} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {JwtService} from '@nestjs/jwt';
import {RefLid} from '@prisma/client';
import {LoginService, MELDING_GEBRUIK_GOOGLE, MELDING_GEBRUIK_SLEUTEL, MELDING_GEEN_TOEGANG} from './login.service';
import {LedenService} from '../leden/leden.service';
import {DbService} from '../../database/db-service/db.service';
import {PermissieService} from '../authorisatie/permissie.service';
import {AanwezigLedenService} from '../aanwezig-leden/aanwezig-leden.service';
import {GOOGLE_LIDTYPES, LidType} from '../../core/enums/LidType';
import {controleerOmgeving, zoekTestlid} from './testlogin.cli';

const DOMEIN = 'club.nl';

const maakConfig = (googleAan = true) => new ConfigService({
   JWT: {
      JWT_ACCESS_TOKEN_SECRET: 'access-geheim',
      JWT_ACCESS_TOKEN_EXPIRATION_MS: '3600000',
      JWT_REFRESH_TOKEN_SECRET: 'refresh-geheim',
      JWT_REFRESH_TOKEN_EXPIRATION_MS: '2592000000',
   },
   GOOGLE: googleAan ? {CLIENT_ID: 'id', CLIENT_SECRET: 'geheim', CALLBACK_URL: 'https://api/Login/Google/callback', DOMAIN: DOMEIN} : {},
});

describe('LoginService', () =>
{
   const leden: RefLid[] = [];
   const ledenService = {
      GetObjectByGmail: jest.fn(async (naam: string) => leden.find(l => l.GMAIL === naam) ?? null),
      GetObject: jest.fn(async (id: number) => leden.find(l => l.ID === id)),
   };
   const permissieService = {
      isSysteemAccount: jest.fn((lid: RefLid) => lid.LIDTYPE_ID === LidType.SysteemAccount),
   };

   let tokens: {ID: number, LID_ID: number, TOKEN_ID: string, REFRESH_TOKEN: string, VERLOOPT: Date}[] = [];
   const dbService = {
      authUser: {
         create: jest.fn(async ({data}) => { tokens.push({ID: tokens.length + 1, ...data}); }),
         findUnique: jest.fn(async ({where}) => tokens.find(t => t.TOKEN_ID === where.TOKEN_ID) ?? null),
         update: jest.fn(async ({where, data}) => Object.assign(tokens.find(t => t.ID === where.ID)!, data)),
         deleteMany: jest.fn(async ({where}) =>
         {
            tokens = tokens.filter(t => !(
               (where.TOKEN_ID === undefined || t.TOKEN_ID === where.TOKEN_ID) &&
               (where.LID_ID === undefined || t.LID_ID === where.LID_ID) &&
               (where.VERLOOPT === undefined || t.VERLOOPT < where.VERLOOPT.lt)));
         }),
      },
   };

   const maakService = (googleAan = true) => new LoginService(
      dbService as unknown as DbService,
      ledenService as unknown as LedenService,
      {} as AanwezigLedenService,
      permissieService as unknown as PermissieService,
      maakConfig(googleAan),
      new JwtService());

   beforeAll(() =>
   {
      leden.push(
         {ID: 1, INLOGNAAM: 'piet', GMAIL: 'piet.puk', LIDTYPE_ID: LidType.Lid, VERWIJDERD: false} as RefLid,
         {ID: 2, INLOGNAAM: 'DDWVer', GMAIL: 'ddwv.vlieger', LIDTYPE_ID: LidType.DDWV, VERWIJDERD: false} as RefLid,
         {ID: 3, INLOGNAAM: 'sync', GMAIL: 'sync', LIDTYPE_ID: LidType.SysteemAccount, VERWIJDERD: false} as RefLid,
         {ID: 4, INLOGNAAM: 'cursist', GMAIL: 'cursist', LIDTYPE_ID: LidType.Cursist, VERWIJDERD: false} as RefLid,
      );
   });
   beforeEach(() => { tokens = []; jest.clearAllMocks(); });

   it('alleen leden, donateurs, de starttoren en DDWV vliegers mogen met Google inloggen', () =>
   {
      expect([...GOOGLE_LIDTYPES].sort()).toEqual([600, 601, 602, 603, 604, 605, 606, 614, 625]);
   });

   describe('inloggen met Google', () =>
   {
      const google = (email: string, hd = DOMEIN, emailVerified = true) => ({email, hd, emailVerified});

      it('clublid met account van het club domein wordt gevonden op GMAIL', async () =>
      {
         expect((await maakService().verifyGoogleUser(google('Piet.Puk@club.nl'))).ID).toBe(1);
      });

      it('ander domein, ontbrekende hd of niet geverifieerd e-mailadres wordt geweigerd', async () =>
      {
         await expect(maakService().verifyGoogleUser(google('piet.puk@gmail.com', undefined))).rejects.toBeInstanceOf(UnauthorizedException);
         await expect(maakService().verifyGoogleUser(google('piet.puk@club.nl', 'ander.nl'))).rejects.toBeInstanceOf(UnauthorizedException);
         await expect(maakService().verifyGoogleUser(google('piet.puk@club.nl', DOMEIN, false))).rejects.toBeInstanceOf(UnauthorizedException);
      });

      it('ieder lidtype dat mag inloggen wordt geaccepteerd, alle andere niet', async () =>
      {
         const service = maakService();
         for (const type of Object.values(LidType).filter(t => typeof t === 'number'))
         {
            ledenService.GetObjectByGmail.mockResolvedValueOnce({ID: 9, GMAIL: 'test', LIDTYPE_ID: type} as RefLid);
            const ok = await service.verifyGoogleUser(google('test@club.nl')).then(() => true, () => false);
            expect([type, ok]).toEqual([type, GOOGLE_LIDTYPES.has(type)]);
         }
         await expect(service.verifyGoogleUser(google('onbekend@club.nl'))).rejects.toBeInstanceOf(UnauthorizedException);
      });

      it('Google uitgeschakeld weigert altijd', async () =>
      {
         await expect(maakService(false).verifyGoogleUser(google('piet.puk@club.nl'))).rejects.toBeInstanceOf(UnauthorizedException);
      });
   });

   describe('refresh token', () =>
   {
      const payloadVan = (token: string) => new JwtService().decode(token);

      it('iedere login krijgt een eigen record, meerdere apparaten blijven geldig', async () =>
      {
         const service = maakService();
         const a = (await service.login(leden[1])).Refresh.AccessToken;
         const b = (await service.login(leden[1])).Refresh.AccessToken;
         expect(tokens).toHaveLength(2);
         expect((await service.veryifyUserRefreshToken(a, payloadVan(a))).ID).toBe(2);
         expect((await service.veryifyUserRefreshToken(b, payloadVan(b))).ID).toBe(2);
      });

      it('na refresh verloopt het oude token na de grace periode', async () =>
      {
         const service = maakService();
         const a = (await service.login(leden[1])).Refresh.AccessToken;
         await service.veryifyUserRefreshToken(a, payloadVan(a));
         expect(tokens[0].VERLOOPT.getTime()).toBeLessThanOrEqual(Date.now() + 30_000);

         tokens[0].VERLOOPT = new Date(Date.now() - 1);
         await expect(service.veryifyUserRefreshToken(a, payloadVan(a))).rejects.toBeInstanceOf(UnauthorizedException);
      });

      it('token van een ander lid of zonder record wordt geweigerd', async () =>
      {
         const service = maakService();
         const a = (await service.login(leden[1])).Refresh.AccessToken;
         await expect(service.veryifyUserRefreshToken(a, {...payloadVan(a), LidID: '3'})).rejects.toBeInstanceOf(UnauthorizedException);
         await expect(service.veryifyUserRefreshToken(a, {LidID: '2'})).rejects.toBeInstanceOf(UnauthorizedException);
      });

      it('token van een oude wachtwoord login wordt geweigerd', async () =>
      {
         const service = maakService();
         const a = (await service.login(leden[1])).Refresh.AccessToken;
         const zonderMethode = {...payloadVan(a), methode: undefined};
         await expect(service.veryifyUserRefreshToken(a, zonderMethode)).rejects.toThrow(MELDING_GEBRUIK_GOOGLE);
         await expect(service.veryifyUserRefreshToken(a, {...zonderMethode, methode: 'lokaal'} as never)).rejects.toThrow(MELDING_GEBRUIK_GOOGLE);
      });

      it('controleerLoginMethode: Google voor mensen, sleutel voor een systeem account, en alleen een lidtype dat mag inloggen', () =>
      {
         const service = maakService();
         expect(() => service.controleerLoginMethode(leden[0], 'google')).not.toThrow();
         expect(() => service.controleerLoginMethode(leden[1], 'google')).not.toThrow();
         expect(() => service.controleerLoginMethode(leden[0], 'sleutel')).toThrow(MELDING_GEBRUIK_GOOGLE);
         expect(() => service.controleerLoginMethode(leden[2], 'sleutel')).not.toThrow();
         expect(() => service.controleerLoginMethode(leden[2], 'google')).toThrow(MELDING_GEBRUIK_SLEUTEL);
         expect(() => service.controleerLoginMethode(leden[3], 'google')).toThrow(MELDING_GEEN_TOEGANG);
      });

      it('uitloggen verwijdert alleen het token van dit apparaat', async () =>
      {
         const service = maakService();
         const a = (await service.login(leden[1])).Refresh.AccessToken;
         const b = (await service.login(leden[1])).Refresh.AccessToken;
         await service.logout(a);
         await expect(service.veryifyUserRefreshToken(a, payloadVan(a))).rejects.toBeInstanceOf(UnauthorizedException);
         expect((await service.veryifyUserRefreshToken(b, payloadVan(b))).ID).toBe(2);
         await expect(service.logout('geen-jwt')).resolves.toBeUndefined();
      });
   });

   describe('testlogin.cli', () =>
   {
      const prisma = {refLid: {findMany: async ({where}: {where: {INLOGNAAM: string}}) => leden.filter(l => l.INLOGNAAM === where.INLOGNAAM)}} as never;

      it('niet op het operationele systeem', () =>
      {
         expect(() => controleerOmgeving('production')).toThrow();
         expect(() => controleerOmgeving('Productie')).toThrow();
         expect(() => controleerOmgeving('development')).not.toThrow();
         expect(() => controleerOmgeving(undefined)).not.toThrow();
      });

      it('alleen een bestaand account met een lidtype dat mag inloggen', async () =>
      {
         expect((await zoekTestlid(prisma, 'piet')).ID).toBe(1);
         await expect(zoekTestlid(prisma, 'onbekend')).rejects.toThrow('Geen (uniek) account');
         await expect(zoekTestlid(prisma, 'cursist')).rejects.toThrow('lidtype');
         await expect(zoekTestlid(prisma, 'sync')).rejects.toThrow('lidtype');
      });
   });
});
