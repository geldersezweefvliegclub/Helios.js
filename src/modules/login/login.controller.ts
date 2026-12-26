import {Body, Controller, Get, HttpCode, HttpStatus, Logger, Post, Req, Res, UseGuards} from '@nestjs/common';
import {LoginService} from "./login.service";
import {LocalAuthGuard} from "./guards/local-auth.guard";
import {CurrentUser} from "./current-user.decorator";
import {avatarUrl, BaseUrl} from "../../core/helpers/AvatarUrl";
import {RefLid} from "@prisma/client";
import {ApiBasicAuth, ApiBearerAuth, ApiBody, ApiExcludeEndpoint, ApiOkResponse, ApiProperty, ApiQuery, ApiResponse, ApiTags} from "@nestjs/swagger";
import {JwtRefreshAuthGuard} from "./guards/jwt-refresh-auth.guard";
import {LoginMethoden, LoginTokenResponse, SysteemLoginDTO, UserInfo} from "./loginDTO";
import {JwtAuthGuard} from "./guards/jwt-auth.guard";
import {AuthGuard} from "@nestjs/passport";
import {safeStringify} from "../../core/helpers/LogHelper";
import {GoogleAuthGuard} from "./guards/google-auth.guard";
import {REFRESH_COOKIE} from "./strategies/jwt-refresh.strategy";
import {ConfigService} from "@nestjs/config";
import {LoginMethode} from "./token-payload.interface";
import {CookieOptions, Request, Response} from "express";
import {controleerTerug, TERUG_COOKIE, terugMetFout} from "./login-terug";

export class LoginDTO {
   @ApiProperty({
      description: "De inlognaam om systeem te kunnen gebruiken",
      maxLength: 50,
      type: "string",
      nullable: false,
   })
   Inlognaam: string;

   @ApiProperty({
      description: "Het wachtwoord voor deze gebruiker",
      maxLength: 50,
      type: "string",
      nullable: false
   })
   Wachtwoord: string;
}

// Lokaal inloggen (DDWV, donateurs) gaat via Login/Login, clubleden loggen in via Login/Google.
// Beide zetten een httpOnly Refresh cookie, waarmee de browser via Login/refresh ingelogd blijft.
// Systeem accounts (koppelingen) loggen in via Login/Systeem en krijgen alleen een access token.
@Controller('Login')
@ApiTags('Login')
export class LoginController
{
   private readonly logger = new Logger(LoginController.name);

   constructor(private readonly loginService: LoginService,
               private readonly configService: ConfigService) {}

   @Post('Login')
   @ApiBody({type: LoginDTO})
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Inlognaam of wachtwoord onjuist.'})
   @ApiResponse({status: HttpStatus.FORBIDDEN, description: 'Clubleden loggen in met Google, systeem accounts met een sleutel (Login/Systeem).'})
   @ApiResponse({status: HttpStatus.TOO_MANY_REQUESTS, description: 'Te veel mislukte inlogpogingen vanaf dit IP adres voor deze inlognaam, tijdelijk geblokkeerd.'})
   @UseGuards(LocalAuthGuard)    // LocalAuthGuard is een guard die gebruikt wordt voor http requests om een gebruiker te authenticeren.
   async login(@CurrentUser() currentUser: RefLid, @Res({passthrough: true}) res: Response): Promise<LoginTokenResponse>
   {
      this.logger.verbose(`LoginController.login(${safeStringify({currentUser})})`);
      return this.loginEnZetCookie(currentUser, 'lokaal', res);
   }

   // Pegasus logt lokaal in met Basic authentication. Dit is het enige endpoint dat Basic accepteert, de rest vraagt
   // het access token (Bearer)
   @Get('Login')
   @ApiBasicAuth()
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Inlognaam of wachtwoord onjuist.'})
   @ApiResponse({status: HttpStatus.FORBIDDEN, description: 'Clubleden loggen in met Google, systeem accounts met een sleutel (Login/Systeem).'})
   @ApiResponse({status: HttpStatus.TOO_MANY_REQUESTS, description: 'Te veel mislukte inlogpogingen vanaf dit IP adres voor deze inlognaam, tijdelijk geblokkeerd.'})
   @UseGuards(AuthGuard('basic-auth'))
   async loginGet(@CurrentUser() currentUser: RefLid, @Res({passthrough: true}) res: Response): Promise<LoginTokenResponse>
   {
      this.logger.verbose(`LoginController.loginGet(${safeStringify({currentUser})})`);
      return this.loginEnZetCookie(currentUser, 'lokaal', res);
   }

   // Systeem account (koppeling): een met de privésleutel ondertekende verklaring inruilen voor een access token van 15
   // minuten. Geen Refresh cookie, de koppeling logt gewoon opnieuw in
   @Post('Systeem')
   @HttpCode(200)
   @ApiBody({type: SysteemLoginDTO})
   @ApiResponse({status: HttpStatus.BAD_REQUEST, description: 'Verklaring ontbreekt.'})
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Verklaring ongeldig, verlopen of al gebruikt, of de sleutel is onbekend of ingetrokken.'})
   async loginSysteem(@Body() data: SysteemLoginDTO): Promise<LoginTokenResponse>
   {
      this.logger.verbose(`LoginController.loginSysteem()`);
      return this.loginService.loginSysteem(data.Verklaring);
   }

   // Welke manieren van inloggen zijn er, zodat Pegasus de juiste knoppen toont
   @Get('Methoden')
   @ApiOkResponse({type: LoginMethoden})
   methoden(): LoginMethoden
   {
      return {Google: this.loginService.isGoogleIngeschakeld(), Lokaal: true};
   }

   // Start inloggen met Google: GoogleAuthGuard stuurt de browser door naar Google
   @Get('Google')
   @ApiQuery({name: 'callback_url', required: false, description: 'Waar de browser na het inloggen naartoe gaat (pad of url op PEGASUS_URL of EXTRA_ORIGINS). Standaard PEGASUS_URL/login/callback.'})
   @UseGuards(GoogleAuthGuard)
   google(): void
   {
      // wordt niet bereikt, de guard heeft al doorgestuurd
   }

   // Google stuurt de browser hier terug. Het token gaat in de Refresh cookie, nooit in de url.
   // Pegasus haalt op /login/callback met Login/refresh het access token op.
   @Get('Google/callback')
   @ApiExcludeEndpoint()
   @UseGuards(GoogleAuthGuard)
   async googleCallback(@CurrentUser() currentUser: RefLid | {googleFout: string}, @Req() req: Request, @Res() res: Response): Promise<void>
   {
      const pegasus = this.configService.getOrThrow<string>('PEGASUS_URL').replace(/\/+$/, '');

      // terug-adres van een andere applicatie (Login/Google?callback_url=...), opnieuw gecontroleerd, zie login-terug.ts
      const terug = controleerTerug(req.cookies?.[TERUG_COOKIE], pegasus, this.configService.get<string[]>('EXTRA_ORIGINS') ?? []);
      if (req.cookies?.[TERUG_COOKIE] !== undefined)
         res.clearCookie(TERUG_COOKIE, {path: '/'});

      if ('googleFout' in currentUser) {
         this.logger.warn(`LoginController.googleCallback() => ${currentUser.googleFout}`);
         res.redirect(terug
            ? terugMetFout(terug, currentUser.googleFout)
            : `${pegasus}/login?fout=${encodeURIComponent(currentUser.googleFout)}`);
         return;
      }

      this.logger.verbose(`LoginController.googleCallback(${safeStringify({currentUser, terug})})`);
      await this.loginEnZetCookie(currentUser, 'google', res);
      res.redirect(terug ?? `${pegasus}/login/callback`);
   }

   // Nieuw access token op basis van de Refresh cookie. Het refresh token wordt meteen vervangen (sliding expiry).
   @Post('refresh')
   @HttpCode(200)
   @ApiResponse({status: HttpStatus.UNAUTHORIZED, description: 'Refresh token ongeldig of verlopen, of clublid of systeem account met een token van een lokale login.'})
   @UseGuards(JwtRefreshAuthGuard)
   async refreshToken(@CurrentUser() currentUser: RefLid, @Res({passthrough: true}) res: Response): Promise<LoginTokenResponse>
   {
      this.logger.verbose(`LoginController.refreshToken(${safeStringify({currentUser})})`);
      // JwtRefreshStrategy heeft een clublid met een lokaal token al geweigerd, een clublid hier kwam dus via Google
      const methode: LoginMethode = this.loginService.moetGoogleGebruiken(currentUser) ? 'google' : 'lokaal';
      return this.loginEnZetCookie(currentUser, methode, res);
   }

   // Uitloggen op dit apparaat, werkt ook als het token al verlopen is
   @Post('Logout')
   @HttpCode(204)
   async logout(@Req() req: Request, @Res({passthrough: true}) res: Response): Promise<void>
   {
      this.logger.verbose(`LoginController.logout()`);
      await this.loginService.logout(req.cookies?.[REFRESH_COOKIE]);
      // clearCookie met dezelfde opties als bij het zetten, maar zonder maxAge (dat negeert express)
      const opties = this.cookieOpties(0);
      delete opties.maxAge;
      res.clearCookie(REFRESH_COOKIE, opties);
   }

   @Get("GetUserInfo")
   @ApiBearerAuth()
   @UseGuards(JwtAuthGuard)
   @ApiOkResponse({type: UserInfo, description: "Gegevens en rollen van het ingelogde lid"})
   async getUserInfo(@CurrentUser() currentUser: RefLid, @BaseUrl() basis: string): Promise<UserInfo>
   {
      this.logger.verbose(`LoginController.getUserInfo(${safeStringify({currentUser})})`);
      const result = await this.loginService.GetUserInfo(currentUser);
      // AVATAR als URL voor het adres van dit request, zie AvatarUrl.ts
      result.LidData = {...result.LidData, AVATAR: avatarUrl(result.LidData.AVATAR, basis) ?? null};
      return result;
   }

   // De response body blijft gelijk (Pegasus gebruikt het access token), de browser krijgt
   // daarnaast het refresh token als httpOnly cookie
   private async loginEnZetCookie(lid: RefLid, methode: LoginMethode, res: Response): Promise<LoginTokenResponse>
   {
      const result = await this.loginService.login(lid, methode);
      res.cookie(REFRESH_COOKIE, result.Refresh.AccessToken, this.cookieOpties(result.Refresh.ExpiresInMs));
      return {Authentication: result.Authentication};   // het refresh token alleen in de httpOnly cookie, niet in het antwoord
   }

   private cookieOpties(maxAge: number): CookieOptions
   {
      const sameSite = this.configService.get<'lax' | 'strict' | 'none'>('COOKIE_SAMESITE') ?? 'lax';
      const https = this.configService.getOrThrow<string>('PEGASUS_URL').startsWith('https://');
      return {
         httpOnly: true,                       // javascript kan niet bij het refresh token
         secure: https || sameSite === 'none', // SameSite=None mag alleen met Secure
         sameSite,
         path: '/',                            // niet /Login: de api kan achter een prefix (/api) staan
         maxAge,
      };
   }
}
