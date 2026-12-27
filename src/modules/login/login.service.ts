import {Injectable, Logger, UnauthorizedException} from '@nestjs/common';
import {LedenService} from "../leden/leden.service";
import {ConfigService} from "@nestjs/config";
import {JwtService} from '@nestjs/jwt';
import {RefLid} from "@prisma/client";
import {createHash, randomUUID, timingSafeEqual} from "crypto";
import {TokenPayload} from "./token-payload.interface";
import {DbService} from "../../database/db-service/db.service";
import {LoginResponse, LoginTokenResponse, UserInfo} from "./loginDTO";
import {PermissieService} from "../authorisatie/permissie.service";
import {AanwezigLedenService} from "../aanwezig-leden/aanwezig-leden.service";
import {safeStringify} from "../../core/helpers/LogHelper";
import {GOOGLE_LIDTYPES} from "../../core/enums/LidType";
import {controleerVerklaring, leesKid, leesPubliekeSleutel, VerklaringClaims} from "./systeem-sleutel";

// na een refresh blijft het oude refresh token nog even geldig, zodat gelijktijdige requests (meerdere tabbladen,
// of een retry na een 401) elkaar niet uitloggen
const REFRESH_GRACE_MS = 30 * 1000;

// geldigheid van het access token van een systeem account. Er is geen refresh token: de koppeling logt met zijn sleutel
// opnieuw in (iedere 10 minuten)
const ACCESS_SYSTEEM_MS = 15 * 60 * 1000;

export const MELDING_GEBRUIK_GOOGLE = 'Log in met Google';
export const MELDING_GEBRUIK_SLEUTEL = 'Systeem accounts loggen in met een sleutel (Login/Systeem)';
export const MELDING_GEEN_TOEGANG = 'Dit lidtype kan niet inloggen';
export const MELDING_VERKLARING_ONGELDIG = 'Verklaring ongeldig';

export interface GoogleGegevens {
   email?: string;
   hd?: string;
   emailVerified: boolean;
}

@Injectable()
export class LoginService
{
   private readonly logger = new Logger(LoginService.name);
   private readonly gebruikteVerklaringen = new Map<string, number>();  // <kid>|<jti> => tijdstip (ms) waarna hij toch verlopen is

   constructor(private readonly dbService: DbService,
               private readonly ledenService: LedenService,
               private readonly aanwezigLedenService: AanwezigLedenService,
               private readonly permissieService: PermissieService,
               private readonly configService: ConfigService,
               private readonly jwtService: JwtService) {

   }

   // Google Workspace domein, undefined als inloggen met Google niet geconfigureerd is
   googleDomein(): string | undefined {
      return this.configService.get<string>('GOOGLE.CLIENT_ID') ? this.configService.get<string>('GOOGLE.DOMAIN') : undefined;
   }

   isGoogleIngeschakeld(): boolean {
      return !!this.googleDomein();
   }

   // Er zijn twee manieren om in te loggen: een systeem account met een token van Login/Systeem, alle anderen met Google en
   // alleen met een lidtype dat mag inloggen. Geldt voor access en refresh tokens, dus een wijziging van het lidtype werkt
   // direct en een oude sessie van een wachtwoord login is niet meer geldig
   controleerLoginMethode(lid: RefLid, methode: string | undefined): void {
      const systeem = this.permissieService.isSysteemAccount(lid);
      if (methode !== (systeem ? 'sleutel' : 'google')) {
         this.logger.warn(`LoginService.controleerLoginMethode(${lid.ID}) => methode ${methode} past niet bij het lidtype`);
         throw new UnauthorizedException(systeem ? MELDING_GEBRUIK_SLEUTEL : MELDING_GEBRUIK_GOOGLE);
      }
      if (!systeem && !GOOGLE_LIDTYPES.has(lid.LIDTYPE_ID)) {
         this.logger.warn(`LoginService.controleerLoginMethode(${lid.ID}) => lidtype ${lid.LIDTYPE_ID} mag niet inloggen`);
         throw new UnauthorizedException(MELDING_GEEN_TOEGANG);
      }
   }

   // Is de sleutel waarmee dit access token verkregen is nog actief, en het account ook? Wordt bij ieder request van een
   // systeem account gecontroleerd, zodat intrekken direct werkt en niet pas als het access token verloopt
   async controleerSleutel(lid: RefLid, kid: string | undefined): Promise<void> {
      const sleutel = kid ? await this.dbService.authSleutel.findUnique({where: {KID: kid}}) : null;
      if (!sleutel || sleutel.VERWIJDERD || sleutel.LID_ID !== lid.ID || lid.VERWIJDERD) {
         this.logger.warn(`LoginService.controleerSleutel(${lid.ID}) => sleutel ingetrokken of account verwijderd`);
         throw new UnauthorizedException(MELDING_GEBRUIK_SLEUTEL);
      }
   }

   // Tokens uitgeven na inloggen met Google. Een systeem account krijgt zijn token van loginSysteem()
   async login(lid: RefLid): Promise<LoginResponse> {
      this.logger.verbose(`LoginService.login(${safeStringify({lid})})`);
      const expiresAccessTokenMs =  parseInt(this.configService.getOrThrow<string>('JWT.JWT_ACCESS_TOKEN_EXPIRATION_MS'));
      const expiresRefreshTokenMs = parseInt(this.configService.getOrThrow<string>('JWT.JWT_REFRESH_TOKEN_EXPIRATION_MS'));

      const tokenPayload: TokenPayload = {
         LidID: lid.ID.toString(),
         methode: 'google',
      };

      const accessToken = this.jwtService.sign(tokenPayload, {
         secret: this.configService.getOrThrow('JWT.JWT_ACCESS_TOKEN_SECRET'),
         expiresIn: `${expiresAccessTokenMs}ms`,
      });

      // iedere login (en iedere refresh) krijgt een eigen record, zo kan een lid op meerdere apparaten ingelogd zijn
      const tokenId = randomUUID();
      const refreshToken = this.jwtService.sign(tokenPayload, {
         secret: this.configService.getOrThrow('JWT.JWT_REFRESH_TOKEN_SECRET'),
         expiresIn: `${expiresRefreshTokenMs}ms`,
         jwtid: tokenId,
      });

      await this.storeRefreshToken(lid.ID, tokenId, refreshToken, new Date(Date.now() + expiresRefreshTokenMs));

      const result = {
         Refresh: {
            AccessToken: refreshToken,
            ExpiresInMs: expiresRefreshTokenMs,
         },
         Authentication: {
            AccessToken: accessToken,
            ExpiresInMs: expiresAccessTokenMs,
         }
      };
      this.logger.verbose(`LoginService.login() => ${safeStringify(result)}`);
      return result;
   }

   // Inloggen van een systeem account (koppeling) met een ondertekende verklaring, zie systeem-sleutel.ts. Geeft alleen
   // een access token: de koppeling logt gewoon opnieuw in. De reden van een weigering staat alleen in de log
   async loginSysteem(verklaring: string): Promise<LoginTokenResponse> {
      this.logger.verbose(`LoginService.loginSysteem()`);
      let kid: string;
      let claims: VerklaringClaims;
      let lid: RefLid;
      try {
         kid = leesKid(verklaring);
         const sleutel = await this.dbService.authSleutel.findUnique({where: {KID: kid}});
         if (!sleutel || sleutel.VERWIJDERD)
            throw new Error(`sleutel ${kid.slice(0, 12)} onbekend of ingetrokken`);

         claims = controleerVerklaring(verklaring, leesPubliekeSleutel(sleutel.PUBLIEKE_SLEUTEL));
         lid = await this.ledenService.GetObject(sleutel.LID_ID);
         if (lid.VERWIJDERD || !this.permissieService.isSysteemAccount(lid))
            throw new Error(`lid ${lid.ID} is geen actief systeem account`);
         if (lid.INLOGNAAM?.toLowerCase() !== claims.inlognaam.toLowerCase())
            throw new Error(`sleutel ${kid.slice(0, 12)} hoort niet bij inlognaam ${claims.inlognaam}`);
         this.registreerVerklaring(kid, claims);
      }
      catch (e) {
         this.logger.warn(`LoginService.loginSysteem() => geweigerd: ${(e as Error).message}`);
         throw new UnauthorizedException(MELDING_VERKLARING_ONGELDIG);
      }

      await this.dbService.authSleutel.update({where: {KID: kid}, data: {LAATST_GEBRUIKT: new Date()}});

      const tokenPayload: TokenPayload = {LidID: lid.ID.toString(), methode: 'sleutel', kid};
      return {
         Authentication: {
            AccessToken: this.jwtService.sign(tokenPayload, {
               secret: this.configService.getOrThrow('JWT.JWT_ACCESS_TOKEN_SECRET'),
               expiresIn: `${ACCESS_SYSTEEM_MS}ms`,
            }),
            ExpiresInMs: ACCESS_SYSTEEM_MS,
         }
      };
   }

   // Inloggen met Google: het account moet van het club domein zijn en bij een actief lid horen dat mag inloggen
   async verifyGoogleUser(google: GoogleGegevens): Promise<RefLid> {
      this.logger.verbose(`LoginService.verifyGoogleUser(${safeStringify(google)})`);
      const domein = this.googleDomein()?.toLowerCase();
      if (!domein)
         throw new UnauthorizedException('Inloggen met Google is niet ingeschakeld');

      const email = google.email?.trim().toLowerCase();
      const [gebruikersnaam, emailDomein] = email?.split('@') ?? [];
      if (!google.emailVerified || !gebruikersnaam || google.hd?.toLowerCase() !== domein || emailDomein !== domein) {
         this.logger.warn(`LoginService.verifyGoogleUser(${email}) => geen geverifieerd account van ${domein}`);
         throw new UnauthorizedException(`Gebruik een Google account van ${domein}`);
      }

      const lid = await this.ledenService.GetObjectByGmail(gebruikersnaam);
      if (!lid || !GOOGLE_LIDTYPES.has(lid.LIDTYPE_ID)) {
         this.logger.warn(`LoginService.verifyGoogleUser(${email}) => geen actief lid met dit Google account dat mag inloggen`);
         throw new UnauthorizedException('Dit Google account hoort niet bij een actief lid dat mag inloggen');
      }

      this.logger.verbose(`LoginService.verifyGoogleUser() => ${safeStringify(lid)}`);
      return lid;
   }

   // Controleer het refresh token uit de cookie. Het token wordt geroteerd: na de refresh is het nog
   // REFRESH_GRACE_MS geldig, daarna alleen het nieuwe token dat login() uitgeeft.
   async veryifyUserRefreshToken(refreshToken: string, payload: TokenPayload): Promise<RefLid> {
      this.logger.verbose(`LoginService.veryifyUserRefreshToken(${safeStringify({refreshToken, payload})})`);
      const lidId = parseInt(payload.LidID);
      const record = payload.jti ? await this.getRefreshToken(payload.jti) : null;

      if (!record || record.LID_ID !== lidId || record.VERLOOPT.getTime() < Date.now() ||
          !gelijk(record.REFRESH_TOKEN, hashToken(refreshToken))) {
         throw new UnauthorizedException('Refresh token is not valid.');
      }

      const graceTot = new Date(Date.now() + REFRESH_GRACE_MS);
      if (record.VERLOOPT > graceTot) {
         await this.dbService.authUser.update({
            where: {ID: record.ID},
            data: {VERLOOPT: graceTot}
         });
      }

      const result = await this.ledenService.GetObject(lidId);
      if (result.VERWIJDERD)
         throw new UnauthorizedException('Refresh token is not valid.');
      this.controleerLoginMethode(result, payload.methode);

      this.logger.verbose(`LoginService.veryifyUserRefreshToken() => ${safeStringify(result)}`);
      return result;
   }

   // Uitloggen op dit apparaat: verwijder het refresh token. Een ongeldig of verlopen token is geen fout.
   async logout(refreshToken?: string): Promise<void> {
      this.logger.verbose(`LoginService.logout()`);
      if (!refreshToken)
         return;

      try {
         const payload = this.jwtService.verify<TokenPayload>(refreshToken, {
            secret: this.configService.getOrThrow('JWT.JWT_REFRESH_TOKEN_SECRET'),
            ignoreExpiration: true,
         });
         if (payload.jti)
            await this.dbService.authUser.deleteMany({where: {TOKEN_ID: payload.jti}});
      }
      catch (e) {
         this.logger.warn(`LoginService.logout() => ${(e as Error).message}`);
      }
   }

   // Haal de refresh token op uit de database
   private async getRefreshToken(tokenId: string) {
      this.logger.verbose(`LoginService.getRefreshToken(${safeStringify({tokenId})})`);
      const result = await this.dbService.authUser.findUnique({
         where: {
            TOKEN_ID: tokenId
         }
      });
      this.logger.verbose(`LoginService.getRefreshToken() => ${safeStringify(result)}`);
      return result;
   }

   // Sla de hash van het refresh token op in de database, in een aparte tabel. Ruim meteen verlopen tokens van dit lid op.
   private async storeRefreshToken(lidID: number, tokenId: string, refreshToken: string, verloopt: Date) {
      this.logger.verbose(`LoginService.storeRefreshToken(${safeStringify({lidID, tokenId})})`);
      await this.dbService.authUser.deleteMany({
         where: {
            LID_ID: lidID,
            VERLOOPT: {lt: new Date()}
         }
      });
      await this.dbService.authUser.create({
         data: {
            LID_ID: lidID,
            TOKEN_ID: tokenId,
            REFRESH_TOKEN: hashToken(refreshToken),
            VERLOOPT: verloopt,
         }
      });
   }

    async GetUserInfo(currentUser: RefLid): Promise<UserInfo> {
        this.logger.verbose(`LoginService.GetUserInfo(${safeStringify({currentUser})})`);
        const result = {
            Userinfo: {
                isAangemeld: await this.aanwezigLedenService.IsAangemeld(currentUser),
                isBeheerder: this.permissieService.isBeheerder(currentUser),
                isBeheerderDDWV: this.permissieService.isBeheerderDDWV(currentUser),
                isCIMT: this.permissieService.isCIMT(currentUser),
                isClubVlieger: this.permissieService.isLid(currentUser),
                isDDWV: this.permissieService.isDDWVer(currentUser),
                isRooster: this.permissieService.isRooster(currentUser),
                isInstructeur: this.permissieService.isInstructeur(currentUser),
                isStarttoren: this.permissieService.isStarttoren(currentUser),
                isRapporteur: this.permissieService.isRapporteur(currentUser),
                isDDWVCrew: this.permissieService.isDDWVCrew(currentUser),
                isTechnicus: this.permissieService.isTechnicus(currentUser)
            },
            LidData: currentUser
        };
        this.logger.verbose(`LoginService.GetUserInfo() => ${safeStringify(result)}`);
        return result;
    }

   // Een verklaring is eenmalig: weiger hem als hij al gebruikt is. Pas aanroepen na de controle van de handtekening,
   // anders kan iedereen de Map vullen
   private registreerVerklaring(kid: string, claims: VerklaringClaims): void {
      const nu = Date.now();
      for (const [s, tot] of this.gebruikteVerklaringen) {
         if (tot <= nu)
            this.gebruikteVerklaringen.delete(s);
      }
      const sleutel = `${kid}|${claims.jti}`;
      if (this.gebruikteVerklaringen.has(sleutel))
         throw new Error(`verklaring van ${claims.inlognaam} is al gebruikt`);
      this.gebruikteVerklaringen.set(sleutel, claims.verlooptOp);
   }
}

// sha256 in plaats van bcrypt: bcrypt kijkt alleen naar de eerste 72 bytes, en die zijn voor alle JWT's van
// hetzelfde lid gelijk (header + LidID). Een refresh token is lang en willekeurig, een snelle hash volstaat.
function hashToken(token: string): string {
   return createHash('sha256').update(token).digest('hex');
}

function gelijk(a: string, b: string): boolean {
   const ba = Buffer.from(a);
   const bb = Buffer.from(b);
   return ba.length === bb.length && timingSafeEqual(ba, bb);
}
