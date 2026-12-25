import {ForbiddenException, HttpStatus, UnauthorizedException} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {JwtService} from '@nestjs/jwt';
import {RefLid} from '@prisma/client';
import {hash} from 'bcryptjs';
import {createHash} from 'crypto';
import {LoginService, MAX_MISLUKT, MELDING_GEBRUIK_GOOGLE, MELDING_GEBRUIK_SLEUTEL} from './login.service';
import {LedenService} from '../leden/leden.service';
import {DbService} from '../../database/db-service/db.service';
import {PermissieService} from '../authorisatie/permissie.service';
import {AanwezigLedenService} from '../aanwezig-leden/aanwezig-leden.service';
import {LidType} from '../../core/enums/LidType';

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

const sha1 = (s: string) => createHash('sha1').update(s).digest('hex');

describe('LoginService', () =>
{
   const leden: RefLid[] = [];
   const ledenService = {
      GetObjectByInlognaam: jest.fn(async (naam: string) => leden.find(l => l.INLOGNAAM === naam)),
      GetObjectByGmail: jest.fn(async (naam: string) => leden.find(l => l.GMAIL === naam) ?? null),
      GetObject: jest.fn(async (id: number) => leden.find(l => l.ID === id)),
      VervangWachtwoordHash: jest.fn(async () => undefined),
   };
   // lid 2 (DDWVer) heeft in deze tests een beheerrol
   const permissieService = {
      heeftBeheerRol: jest.fn((lid: RefLid) => lid.ID === 2),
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

   beforeAll(async () =>
   {
      leden.push(
         {ID: 1, INLOGNAAM: 'piet', GMAIL: 'piet.puk', LIDTYPE_ID: LidType.Lid, WACHTWOORD: await hash('geheim', 4), VERWIJDERD: false} as RefLid,
         {ID: 2, INLOGNAAM: 'DDWVer', GMAIL: null, LIDTYPE_ID: LidType.DDWV, WACHTWOORD: sha1('ddwver' + 'welkom'), VERWIJDERD: false} as RefLid,
         {ID: 3, INLOGNAAM: 'sync', GMAIL: null, LIDTYPE_ID: LidType.SysteemAccount, WACHTWOORD: await hash('robot', 4), VERWIJDERD: false} as RefLid,
         {ID: 4, INLOGNAAM: 'nieuw', GMAIL: null, LIDTYPE_ID: LidType.Lid, WACHTWOORD: await hash('x', 4), VERWIJDERD: false} as RefLid,
         {ID: 5, INLOGNAAM: 'ddwv2', GMAIL: 'ddwv.met.gmail', LIDTYPE_ID: LidType.DDWV, WACHTWOORD: await hash('x', 4), VERWIJDERD: false} as RefLid,
         {ID: 6, INLOGNAAM: 'donateur', GMAIL: 'oud.donateur', LIDTYPE_ID: LidType.Donateur, WACHTWOORD: await hash('gift', 4), VERWIJDERD: false} as RefLid,
      );
   });
   beforeEach(() => { tokens = []; jest.clearAllMocks(); });

   describe('lokaal inloggen', () =>
   {
      it('DDWV met oud (sha1) wachtwoord mag lokaal inloggen', async () =>
      {
         expect((await maakService().verifyUser('DDWVer', 'welkom')).ID).toBe(2);
      });

      it('systeem account mag niet met een wachtwoord inloggen, ook niet als Google uitgeschakeld is', async () =>
      {
         await expect(maakService().verifyUser('sync', 'robot')).rejects.toThrow(new ForbiddenException(MELDING_GEBRUIK_SLEUTEL));
         await expect(maakService(false).verifyUser('sync', 'robot')).rejects.toThrow(new ForbiddenException(MELDING_GEBRUIK_SLEUTEL));
      });

      it('verkeerd wachtwoord of onbekende inlognaam geeft 401', async () =>
      {
         await expect(maakService().verifyUser('sync', 'fout')).rejects.toBeInstanceOf(UnauthorizedException);
         await expect(maakService().verifyUser('DDWVer', 'fout')).rejects.toBeInstanceOf(UnauthorizedException);
         await expect(maakService().verifyUser('onbekend', 'robot')).rejects.toBeInstanceOf(UnauthorizedException);
         await expect(maakService().verifyUser('sync', '')).rejects.toBeInstanceOf(UnauthorizedException);
      });

      it('clublid met Google account krijgt 403, maar pas na een geldig wachtwoord', async () =>
      {
         await expect(maakService().verifyUser('piet', 'geheim')).rejects.toThrow(new ForbiddenException(MELDING_GEBRUIK_GOOGLE));
         await expect(maakService().verifyUser('piet', 'fout')).rejects.toBeInstanceOf(UnauthorizedException);
      });

      it('donateur krijgt geen Google account en logt lokaal in, ook met een (oude) GMAIL', async () =>
      {
         expect((await maakService().verifyUser('donateur', 'gift')).ID).toBe(6);
         await expect(maakService().verifyGoogleUser({email: 'oud.donateur@club.nl', hd: DOMEIN, emailVerified: true}))
            .rejects.toBeInstanceOf(UnauthorizedException);
      });

      it('oude sha1 hash wordt na een geslaagde login vervangen door bcrypt, een bcrypt hash niet', async () =>
      {
         await maakService().verifyUser('DDWVer', 'welkom');
         expect(ledenService.VervangWachtwoordHash).toHaveBeenCalledWith(2, expect.stringMatching(/^\$2/));

         ledenService.VervangWachtwoordHash.mockClear();
         await maakService().verifyUser('donateur', 'gift');
         expect(ledenService.VervangWachtwoordHash).not.toHaveBeenCalled();
      });

      it('na te veel foute wachtwoorden wordt IP + inlognaam geblokkeerd, ook voor het goede wachtwoord', async () =>
      {
         const service = maakService();
         for (let i = 0; i < MAX_MISLUKT; i++)
            await expect(service.verifyUser('donateur', 'fout', '1.2.3.4')).rejects.toBeInstanceOf(UnauthorizedException);

         const status = await service.verifyUser('donateur', 'gift', '1.2.3.4').then(() => 200, e => e.getStatus());
         expect(status).toBe(HttpStatus.TOO_MANY_REQUESTS);
         // vanaf een ander IP adres, of voor een andere inlognaam, gewoon inloggen
         expect((await service.verifyUser('donateur', 'gift', '5.6.7.8')).ID).toBe(6);
         expect((await service.verifyUser('DDWVer', 'welkom', '1.2.3.4')).ID).toBe(2);
      });

      it('een geslaagde login zet de teller van mislukte pogingen terug', async () =>
      {
         const service = maakService();
         for (let i = 0; i < MAX_MISLUKT - 1; i++)
            await expect(service.verifyUser('donateur', 'fout', '1.2.3.4')).rejects.toBeInstanceOf(UnauthorizedException);
         await service.verifyUser('donateur', 'gift', '1.2.3.4');
         await expect(service.verifyUser('donateur', 'fout', '1.2.3.4')).rejects.toBeInstanceOf(UnauthorizedException);
         expect((await service.verifyUser('donateur', 'gift', '1.2.3.4')).ID).toBe(6);
      });

      it('lokaal account met beheerrol krijgt een kortere sessie, via Google niet', async () =>
      {
         const service = maakService();
         expect((await service.login(leden[1], 'lokaal')).Refresh.ExpiresInMs).toBe(86400000);     // beheerrol
         expect((await service.login(leden[2], 'lokaal')).Refresh.ExpiresInMs).toBe(2592000000);   // geen beheerrol
         expect((await service.login(leden[1], 'google')).Refresh.ExpiresInMs).toBe(2592000000);
      });

      it('clublid zonder GMAIL, of Google uitgeschakeld, mag lokaal inloggen', async () =>
      {
         expect((await maakService().verifyUser('nieuw', 'x')).ID).toBe(4);
         expect((await maakService(false).verifyUser('piet', 'geheim')).ID).toBe(1);
      });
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

      it('onbekend account of geen clublid (DDWV) wordt geweigerd', async () =>
      {
         await expect(maakService().verifyGoogleUser(google('onbekend@club.nl'))).rejects.toBeInstanceOf(UnauthorizedException);
         await expect(maakService().verifyGoogleUser(google('ddwv.met.gmail@club.nl'))).rejects.toBeInstanceOf(UnauthorizedException);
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
         const a = (await service.login(leden[1], 'lokaal')).Refresh.AccessToken;
         const b = (await service.login(leden[1], 'lokaal')).Refresh.AccessToken;
         expect(tokens).toHaveLength(2);
         expect((await service.veryifyUserRefreshToken(a, payloadVan(a))).ID).toBe(2);
         expect((await service.veryifyUserRefreshToken(b, payloadVan(b))).ID).toBe(2);
      });

      it('na refresh verloopt het oude token na de grace periode', async () =>
      {
         const service = maakService();
         const a = (await service.login(leden[1], 'lokaal')).Refresh.AccessToken;
         await service.veryifyUserRefreshToken(a, payloadVan(a));
         expect(tokens[0].VERLOOPT.getTime()).toBeLessThanOrEqual(Date.now() + 30_000);

         tokens[0].VERLOOPT = new Date(Date.now() - 1);
         await expect(service.veryifyUserRefreshToken(a, payloadVan(a))).rejects.toBeInstanceOf(UnauthorizedException);
      });

      it('token van een ander lid of zonder record wordt geweigerd', async () =>
      {
         const service = maakService();
         const a = (await service.login(leden[1], 'lokaal')).Refresh.AccessToken;
         await expect(service.veryifyUserRefreshToken(a, {...payloadVan(a), LidID: '3'})).rejects.toBeInstanceOf(UnauthorizedException);
         await expect(service.veryifyUserRefreshToken(a, {LidID: '2'})).rejects.toBeInstanceOf(UnauthorizedException);
      });

      it('clublid met een refresh token van een lokale login wordt geweigerd', async () =>
      {
         const service = maakService();
         const lokaal = (await service.login(leden[0], 'lokaal')).Refresh.AccessToken;
         await expect(service.veryifyUserRefreshToken(lokaal, payloadVan(lokaal))).rejects.toThrow(MELDING_GEBRUIK_GOOGLE);

         const google = (await service.login(leden[0], 'google')).Refresh.AccessToken;
         expect((await service.veryifyUserRefreshToken(google, payloadVan(google))).ID).toBe(1);
      });

      it('token van voor de wijziging (zonder methode) geldt als lokaal', async () =>
      {
         const service = maakService();
         const a = (await service.login(leden[0], 'google')).Refresh.AccessToken;
         const {methode: _, ...zonderMethode} = payloadVan(a);
         await expect(service.veryifyUserRefreshToken(a, zonderMethode)).rejects.toBeInstanceOf(UnauthorizedException);
         // DDWV'er heeft geen Google account, die mag met een lokaal token verder
         const b = (await service.login(leden[1], 'lokaal')).Refresh.AccessToken;
         const {methode: __, ...ddwvZonderMethode} = payloadVan(b);
         expect((await service.veryifyUserRefreshToken(b, ddwvZonderMethode)).ID).toBe(2);
      });

      it('controleerLoginMethode: alleen clubleden met Google account, en alleen als Google aan staat', () =>
      {
         const service = maakService();
         expect(() => service.controleerLoginMethode(leden[0], 'lokaal')).toThrow(UnauthorizedException);
         expect(() => service.controleerLoginMethode(leden[0], 'google')).not.toThrow();
         expect(() => service.controleerLoginMethode(leden[3], 'lokaal')).not.toThrow();   // lid zonder GMAIL
         expect(() => service.controleerLoginMethode(leden[5], 'lokaal')).not.toThrow();   // donateur
         expect(() => maakService(false).controleerLoginMethode(leden[0], 'lokaal')).not.toThrow();
      });

      it('uitloggen verwijdert alleen het token van dit apparaat', async () =>
      {
         const service = maakService();
         const a = (await service.login(leden[1], 'lokaal')).Refresh.AccessToken;
         const b = (await service.login(leden[1], 'lokaal')).Refresh.AccessToken;
         await service.logout(a);
         await expect(service.veryifyUserRefreshToken(a, payloadVan(a))).rejects.toBeInstanceOf(UnauthorizedException);
         expect((await service.veryifyUserRefreshToken(b, payloadVan(b))).ID).toBe(2);
         await expect(service.logout('geen-jwt')).resolves.toBeUndefined();
      });
   });
});
