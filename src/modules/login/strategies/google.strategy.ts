import {Injectable} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {PassportStrategy} from '@nestjs/passport';
import {Profile, Strategy} from 'passport-google-oauth20';
import {Request} from 'express';
import {randomBytes, timingSafeEqual} from 'crypto';
import {LoginService} from '../login.service';

export const GOOGLE_STATE_COOKIE = 'GoogleState';
const STATE_GELDIG_MS = 10 * 60 * 1000;     // 10 minuten om bij Google in te loggen

// OAuth state in een kortlevende httpOnly cookie in plaats van een server sessie (Helios.js heeft geen sessies).
// De state voorkomt dat een aanvaller een eigen Google login in de browser van iemand anders laat landen (CSRF).
export class CookieStateStore
{
   constructor(private readonly secure: boolean) {}

   store(req: Request, callback: (err: Error | null, state?: string) => void): void
   {
      const state = randomBytes(24).toString('hex');
      req.res!.cookie(GOOGLE_STATE_COOKIE, state, {
         httpOnly: true,
         secure: this.secure,
         sameSite: 'lax',            // lax: de cookie moet mee met de redirect terug van Google
         path: '/',                  // niet /Login/Google: de api kan achter een prefix (/api) staan
         maxAge: STATE_GELDIG_MS,
      });
      callback(null, state);
   }

   verify(req: Request, state: string, callback: (err: Error | null, ok: boolean, info?: unknown) => void): void
   {
      const verwacht: string | undefined = req.cookies?.[GOOGLE_STATE_COOKIE];
      req.res!.clearCookie(GOOGLE_STATE_COOKIE, {path: '/'});

      const ok = !!verwacht && !!state && verwacht.length === state.length &&
                 timingSafeEqual(Buffer.from(verwacht), Buffer.from(state));
      callback(null, ok, ok ? undefined : {message: 'Ongeldige OAuth state'});
   }
}

// Inloggen met het Google Workspace account dat helios-sync voor het lid aanmaakt (zie GOOGLE_LIDTYPES)
@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google')
{
   constructor(configService: ConfigService, private readonly loginService: LoginService)
   {
      const google = configService.get<{CLIENT_ID?: string, CLIENT_SECRET?: string, CALLBACK_URL?: string}>('GOOGLE');
      super({
         // passport eist een clientID; is Google uitgeschakeld dan weigert GoogleAuthGuard alle requests
         clientID: google?.CLIENT_ID ?? 'uitgeschakeld',
         clientSecret: google?.CLIENT_SECRET ?? 'uitgeschakeld',
         callbackURL: google?.CALLBACK_URL ?? 'http://localhost/Login/Google/callback',
         scope: ['openid', 'email', 'profile'],
         store: new CookieStateStore(!(google?.CALLBACK_URL ?? '').startsWith('http://')) as never,
      });
   }

   // extra parameters voor de redirect naar Google
   authorizationParams(): Record<string, string>
   {
      return {
         hd: this.loginService.googleDomein() ?? '',   // alleen accounts van het club domein tonen
         prompt: 'select_account',                     // altijd een account laten kiezen, ook na uitloggen
      };
   }

   async validate(_accessToken: string, _refreshToken: string, profile: Profile)
   {
      const json = profile._json as {hd?: string, email?: string, email_verified?: boolean | string};
      return this.loginService.verifyGoogleUser({
         email: json.email ?? profile.emails?.[0]?.value,
         hd: json.hd,
         emailVerified: json.email_verified === true || json.email_verified === 'true',
      });
   }
}
