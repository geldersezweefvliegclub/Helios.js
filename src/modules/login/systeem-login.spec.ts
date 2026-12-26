import {ForbiddenException, UnauthorizedException} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {JwtService} from '@nestjs/jwt';
import {RefLid} from '@prisma/client';
import {hash} from 'bcryptjs';
import {createPrivateKey, createPublicKey, generateKeyPairSync, randomUUID, sign} from 'crypto';
import {LoginService, MELDING_GEBRUIK_SLEUTEL, MELDING_VERKLARING_ONGELDIG} from './login.service';
import {maakSleutelpaar, sleutelId} from './systeem-sleutel';
import {Omgeving, voerUit} from './sleutel.cli';
import {JwtStrategy} from './strategies/jwt.strategy';
import {LedenService} from '../leden/leden.service';
import {DbService} from '../../database/db-service/db.service';
import {PermissieService} from '../authorisatie/permissie.service';
import {AanwezigLedenService} from '../aanwezig-leden/aanwezig-leden.service';
import {LidType} from '../../core/enums/LidType';

// Inloggen van een systeem account met een ondertekende verklaring (Login/Systeem), en het beheer van de sleutels

interface Sleutel {ID: number, LID_ID: number, KID: string, PUBLIEKE_SLEUTEL: string, VERWIJDERD: boolean, LAATST_GEBRUIKT: Date | null}

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');

// verklaring zoals een koppeling die maakt, met afwijkingen om te testen
function verklaring(prive: string, claims: object = {}, kop: object = {}): string
{
   const sleutel = createPrivateKey(prive);
   const nu = Math.floor(Date.now() / 1000);
   const data = `${b64({alg: 'EdDSA', typ: 'JWT', kid: sleutelId(createPublicKey(prive)), ...kop})}.` +
      b64({iss: 'sync', sub: 'sync', aud: 'helios', iat: nu, exp: nu + 60, jti: randomUUID(), ...claims});
   return `${data}.${sign(null, Buffer.from(data), sleutel).toString('base64url')}`;
}

describe('Login/Systeem', () =>
{
   const config = new ConfigService({JWT: {
      JWT_ACCESS_TOKEN_SECRET: 'access-geheim', JWT_ACCESS_TOKEN_EXPIRATION_MS: '3600000',
      JWT_REFRESH_TOKEN_SECRET: 'refresh-geheim', JWT_REFRESH_TOKEN_EXPIRATION_MS: '2592000000'}});
   const jwt = new JwtService();
   const paar = maakSleutelpaar();

   let leden: RefLid[];
   let sleutels: Sleutel[];
   let service: LoginService;
   let strategie: JwtStrategy;

   const authSleutel = {
      findUnique: async ({where}: {where: {KID: string}}) => sleutels.find(s => s.KID === where.KID) ?? null,
      findMany: async ({where}: {where?: {KID: {startsWith: string}, VERWIJDERD?: boolean}}) => sleutels
         .filter(s => !where || (s.KID.startsWith(where.KID.startsWith) && s.VERWIJDERD === (where.VERWIJDERD ?? s.VERWIJDERD)))
         .map(s => ({...s, RefLid: {INLOGNAAM: leden.find(l => l.ID === s.LID_ID)?.INLOGNAAM}})),
      count: async ({where}: {where: {LID_ID: number}}) => sleutels.filter(s => s.LID_ID === where.LID_ID && !s.VERWIJDERD).length,
      create: async ({data}: {data: Partial<Sleutel>}) =>
         sleutels.push({ID: sleutels.length + 1, VERWIJDERD: false, LAATST_GEBRUIKT: null, ...data} as Sleutel),
      update: async ({where, data}: {where: Partial<Sleutel>, data: Partial<Sleutel>}) =>
         Object.assign(sleutels.find(s => s.ID === where.ID || s.KID === where.KID)!, data),
      deleteMany: async ({where}: {where: {VERWIJDERD: boolean}}) => {
         const over = sleutels.filter(s => s.VERWIJDERD !== where.VERWIJDERD);
         return {count: sleutels.splice(0, sleutels.length, ...over).length - over.length};
      },
   };

   beforeEach(async () =>
   {
      leden = [
         {ID: 3, INLOGNAAM: 'sync', LIDTYPE_ID: LidType.SysteemAccount, WACHTWOORD: await hash('robot', 4), VERWIJDERD: false} as RefLid,
         {ID: 4, INLOGNAAM: 'chat', LIDTYPE_ID: LidType.SysteemAccount, WACHTWOORD: null, VERWIJDERD: false} as RefLid,
         {ID: 5, INLOGNAAM: 'ddwv', LIDTYPE_ID: LidType.DDWV, WACHTWOORD: await hash('x', 4), VERWIJDERD: false} as RefLid,
      ];
      sleutels = [{ID: 1, LID_ID: 3, KID: sleutelId(createPublicKey(paar.publiek)), PUBLIEKE_SLEUTEL: paar.publiek, VERWIJDERD: false, LAATST_GEBRUIKT: null}];
      const ledenService = {
         GetObject: async (id: number) => leden.find(l => l.ID === id),
         GetObjectByInlognaam: async (naam: string) => leden.find(l => l.INLOGNAAM === naam),
      } as unknown as LedenService;
      const permissieService = {
         heeftBeheerRol: () => false,
         isSysteemAccount: (lid: RefLid) => lid.LIDTYPE_ID === LidType.SysteemAccount,
      } as unknown as PermissieService;
      service = new LoginService({authSleutel} as unknown as DbService, ledenService, {} as AanwezigLedenService, permissieService, config, jwt);
      strategie = new JwtStrategy(config, ledenService, service);
   });

   const inloggen = async () =>
   {
      const {Authentication} = await service.loginSysteem(verklaring(paar.prive));
      return jwt.verify(Authentication.AccessToken, {secret: 'access-geheim'});
   };
   const geweigerd = (v: string) => expect(service.loginSysteem(v)).rejects.toThrow(new UnauthorizedException(MELDING_VERKLARING_ONGELDIG));

   it('geldige verklaring geeft een access token van 15 minuten, zonder refresh token', async () =>
   {
      const antwoord = await service.loginSysteem(verklaring(paar.prive));
      expect(Object.keys(antwoord)).toEqual(['Authentication']);
      const payload = jwt.verify(antwoord.Authentication.AccessToken, {secret: 'access-geheim'});
      expect(payload).toMatchObject({LidID: '3', methode: 'sleutel', kid: sleutels[0].KID});
      expect(payload.exp - payload.iat).toBe(900);
      expect(sleutels[0].LAATST_GEBRUIKT).toBeInstanceOf(Date);
      expect((await strategie.validate(payload)).ID).toBe(3);
   });

   it('een verklaring is eenmalig, ook bij gelijktijdige aanroepen', async () =>
   {
      const v = verklaring(paar.prive);
      const uitkomsten = await Promise.allSettled([service.loginSysteem(v), service.loginSysteem(v)]);
      expect(uitkomsten.map(u => u.status).sort()).toEqual(['fulfilled', 'rejected']);
      await geweigerd(v);
   });

   it('weigert een onjuiste handtekening, sleutel of algoritme', async () =>
   {
      const [kop, inhoud, handtekening] = verklaring(paar.prive).split('.');
      const nu = Math.floor(Date.now() / 1000);
      const anders = b64({iss: 'chat', sub: 'chat', aud: 'helios', iat: nu, exp: nu + 60, jti: 'x'});
      await geweigerd(`${kop}.${anders}.${handtekening}`);
      await geweigerd(`${kop}.${inhoud}.`);
      await geweigerd(`${kop}.${inhoud}`);
      await geweigerd('onzin');
      await geweigerd('');
      await geweigerd(verklaring(paar.prive, {}, {alg: 'none'}));
      await geweigerd(verklaring(paar.prive, {}, {alg: 'HS256'}));
      await geweigerd(verklaring(maakSleutelpaar().prive));                                       // onbekende sleutel
      await geweigerd(verklaring(maakSleutelpaar().prive, {}, {kid: sleutels[0].KID}));           // andermans kid
   });

   it('weigert onjuiste claims', async () =>
   {
      const nu = Math.floor(Date.now() / 1000);
      await geweigerd(verklaring(paar.prive, {aud: 'anders'}));
      await geweigerd(verklaring(paar.prive, {iss: 'chat'}));
      await geweigerd(verklaring(paar.prive, {iss: 'chat', sub: 'chat'}));      // sleutel van een ander account
      await geweigerd(verklaring(paar.prive, {jti: undefined}));
      await geweigerd(verklaring(paar.prive, {exp: undefined}));
      await geweigerd(verklaring(paar.prive, {exp: nu + 3600}));                // te lang geldig
      await geweigerd(verklaring(paar.prive, {iat: nu - 200, exp: nu - 140}));  // verlopen
      await geweigerd(verklaring(paar.prive, {iat: nu + 100, exp: nu + 160}));  // in de toekomst
      await expect(service.loginSysteem(verklaring(paar.prive, {iat: nu - 80, exp: nu - 20}))).resolves.toBeDefined();   // binnen de klokmarge
   });

   it('ingetrokken sleutel, verwijderd account of ander lidtype: geen login, en een bestaand token werkt direct niet meer', async () =>
   {
      const payload = await inloggen();
      const controle = async (wijzig: () => void, terug: () => void) =>
      {
         wijzig();
         await geweigerd(verklaring(paar.prive));
         await expect(strategie.validate(payload)).rejects.toBeInstanceOf(UnauthorizedException);
         terug();
         expect((await strategie.validate(payload)).ID).toBe(3);
      };
      await controle(() => { sleutels[0].VERWIJDERD = true; }, () => { sleutels[0].VERWIJDERD = false; });
      await controle(() => { leden[0].VERWIJDERD = true; }, () => { leden[0].VERWIJDERD = false; });
      await controle(() => { leden[0].LIDTYPE_ID = LidType.DDWV; }, () => { leden[0].LIDTYPE_ID = LidType.SysteemAccount; });
   });

   it('wachtwoord van een systeem account wordt geweigerd, maar pas na een geldig wachtwoord', async () =>
   {
      await expect(service.verifyUser('sync', 'robot')).rejects.toThrow(new ForbiddenException(MELDING_GEBRUIK_SLEUTEL));
      await expect(service.verifyUser('sync', 'fout')).rejects.toBeInstanceOf(UnauthorizedException);
      expect((await service.verifyUser('ddwv', 'x')).ID).toBe(5);
   });

   it('token van een wachtwoord login van een systeem account werkt niet meer', async () =>
   {
      await expect(strategie.validate({LidID: '3', methode: 'lokaal'})).rejects.toBeInstanceOf(UnauthorizedException);
      await expect(strategie.validate({LidID: '3'})).rejects.toBeInstanceOf(UnauthorizedException);
      expect((await strategie.validate({LidID: '5', methode: 'lokaal'})).ID).toBe(5);
   });

   describe('sleutel.cli', () =>
   {
      let uit: string, meldingen: string[];
      const cli = (args: string[], invoer = '') => voerUit(args, {
         prisma: {
            refLid: {findMany: async ({where}: {where: {INLOGNAAM: string}}) => leden.filter(l => l.INLOGNAAM === where.INLOGNAAM && !l.VERWIJDERD)},
            authSleutel,
         } as unknown as Omgeving['prisma'],
         leesInvoer: () => invoer,
         uitvoer: t => { uit += t; },
         melding: t => { meldingen.push(t); },
      });
      beforeEach(() => { uit = ''; meldingen = []; });

      it('maak: alleen de privésleutel op stdout, opgeslagen is de publieke, en inloggen werkt', async () =>
      {
         await cli(['maak', 'chat', 'server', 'club']);
         expect(uit).toMatch(/^-----BEGIN PRIVATE KEY-----/);
         expect(JSON.stringify(sleutels)).not.toContain('PRIVATE');
         expect(sleutels[1]).toMatchObject({LID_ID: 4, OMSCHRIJVING: 'server club'});
         await expect(service.loginSysteem(verklaring(uit, {iss: 'chat', sub: 'chat'}))).resolves.toBeDefined();
      });

      it('toevoegen: alleen een publieke Ed25519 sleutel van een systeem account', async () =>
      {
         await cli(['toevoegen', 'chat'], maakSleutelpaar().publiek);
         expect(sleutels).toHaveLength(2);
         await expect(cli(['toevoegen', 'chat'], maakSleutelpaar().prive)).rejects.toThrow('privésleutel');
         const ec = generateKeyPairSync('ec', {namedCurve: 'P-256'}).publicKey.export({type: 'spki', format: 'pem'}).toString();
         await expect(cli(['toevoegen', 'chat'], ec)).rejects.toThrow('Ed25519');
         await expect(cli(['maak', 'ddwv'])).rejects.toThrow('lidtype');
         await expect(cli(['maak', 'onbekend'])).rejects.toThrow('account');
         expect(sleutels).toHaveLength(2);
      });

      it('hooguit twee actieve sleutels; intrekken maakt plaats', async () =>
      {
         await cli(['maak', 'sync']);
         await expect(cli(['maak', 'sync'])).rejects.toThrow('al 2 sleutels');
         await expect(cli(['intrekken', 'abc'])).rejects.toThrow('minimaal 8');
         await cli(['intrekken', sleutels[0].KID.slice(0, 12)]);
         expect(sleutels[0].VERWIJDERD).toBe(true);
         await cli(['maak', 'sync']);
         uit = '';
         await cli(['lijst']);
         expect(uit.trim().split('\n').filter(r => r)).toHaveLength(3);
         await expect(cli([])).rejects.toThrow('Gebruik');
      });

      it('lijst: eerst de ingetrokken sleutels, dan een lege regel, dan de actieve', async () =>
      {
         const status = () => uit.split('\n').map(r => r.match(/ (actief|ingetrokken) /)?.[1] ?? r);
         await cli(['maak', 'chat']);
         uit = '';
         await cli(['lijst']);
         expect(status()).toEqual(['actief', 'actief', '']);            // niets ingetrokken: geen lege regel vooraf

         sleutels[1].VERWIJDERD = true;                                 // de laatste in de database, de eerste in de lijst
         uit = '';
         await cli(['lijst']);
         expect(status()).toEqual(['ingetrokken', '', 'actief', '']);

         sleutels[0].VERWIJDERD = true;
         uit = '';
         await cli(['lijst']);
         expect(status()).toEqual(['ingetrokken', 'ingetrokken', '']);

         sleutels.length = 0;
         uit = '';
         await cli(['lijst']);
         expect(uit).toBe('Geen sleutels\n');
      });

      it('opruimen: verwijdert alleen ingetrokken sleutels, en die blijven geweigerd', async () =>
      {
         await cli(['opruimen']);
         expect(meldingen).toEqual(['Geen ingetrokken sleutels']);
         expect(sleutels).toHaveLength(1);

         const payload = await inloggen();
         await cli(['maak', 'chat']);
         await cli(['intrekken', sleutels[0].KID.slice(0, 12)]);
         await expect(cli(['opruimen', 'chat'])).rejects.toThrow('Gebruik');
         meldingen = [];
         await cli(['opruimen']);
         expect(meldingen).toEqual(['1 ingetrokken sleutel verwijderd']);
         expect(sleutels.map(s => s.LID_ID)).toEqual([4]);              // de actieve sleutel van chat blijft

         await geweigerd(verklaring(paar.prive));
         await expect(strategie.validate(payload)).rejects.toBeInstanceOf(UnauthorizedException);
      });

      it('intrekken: duidelijke melding bij al ingetrokken, onbekend of niet uniek', async () =>
      {
         const kenmerk = sleutels[0].KID.slice(0, 12);
         await cli(['intrekken', kenmerk]);
         expect(meldingen).toEqual([`Sleutel ${kenmerk} ingetrokken`]);
         await expect(cli(['intrekken', kenmerk])).rejects.toThrow(`Sleutel ${kenmerk} is al ingetrokken`);

         const onbekend = (kenmerk[0] === '0' ? '1' : '0') + kenmerk.slice(1);
         await expect(cli(['intrekken', onbekend])).rejects.toThrow(`Sleutel ${onbekend} niet gevonden`);

         // twee actieve sleutels met hetzelfde begin: niets intrekken
         await cli(['maak', 'chat']);
         await cli(['maak', 'chat']);
         const [a, b] = sleutels.slice(-2);
         a.KID = 'abcdef12' + a.KID.slice(8);
         b.KID = 'abcdef12' + b.KID.slice(8);
         await expect(cli(['intrekken', 'abcdef12'])).rejects.toThrow('2 actieve sleutels');
         expect([a.VERWIJDERD, b.VERWIJDERD]).toEqual([false, false]);

         // is er nog maar een actief, dan is het kenmerk wel duidelijk genoeg
         a.VERWIJDERD = true;
         await cli(['intrekken', 'abcdef12']);
         expect(b.VERWIJDERD).toBe(true);
      });
   });
});
