import { ExecutionContext, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { AuthGuard, AuthModuleOptions } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { controleerTerug, TERUG_COOKIE, TERUG_GELDIG_MS } from '../login-terug';

// Start (of rondt af) het inloggen met Google. Is Google niet geconfigureerd, dan bestaan deze endpoints niet.
@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  // NestJS v12: @Optional() op de parent-constructor wordt niet meer overgenomen door subclasses,
  // dus moet hier expliciet herhaald worden - anders faalt DI-resolutie op AuthModuleOptions
  constructor(private readonly configService: ConfigService, @Optional() options?: AuthModuleOptions) {
    super(options);
  }

  canActivate(context: ExecutionContext) {
    if (!this.configService.get<string>('GOOGLE.CLIENT_ID'))
      throw new NotFoundException('Inloggen met Google is niet ingeschakeld');

    // bij de start van het inloggen (niet bij de callback van Google): onthoud het terug-adres, zie login-terug.ts
    const req = context.switchToHttp().getRequest<Request>();
    if (!req.path.endsWith('/callback'))
      this.onthoudTerug(req, context.switchToHttp().getResponse<Response>());
    return super.canActivate(context);
  }

  private onthoudTerug(req: Request, res: Response): void {
    const terug = controleerTerug(req.query?.callback_url,
       this.configService.getOrThrow<string>('PEGASUS_URL'),
       this.configService.get<string[]>('EXTRA_ORIGINS') ?? []);

    const opties = {
      httpOnly: true,
      secure: !(this.configService.get<string>('GOOGLE.CALLBACK_URL') ?? '').startsWith('http://'),
      sameSite: 'lax' as const,       // lax: de cookie moet mee met de redirect terug van Google
      path: '/',
    };
    if (terug)
      res.cookie(TERUG_COOKIE, terug, {...opties, maxAge: TERUG_GELDIG_MS});
    else
      res.clearCookie(TERUG_COOKIE, opties);   // geen (geldig) terug-adres: naar Pegasus, ook als er nog een oude cookie stond
  }

  // een mislukte Google login geeft geen 401 maar gaat terug naar Pegasus (of het terug-adres), zie LoginController.googleCallback
  handleRequest<TUser>(err: unknown, user: TUser, info: unknown): TUser {
    if (err || !user) {
      const melding = (err as Error)?.message ?? (info as {message?: string})?.message ?? 'Inloggen met Google mislukt';
      return {googleFout: melding} as TUser;
    }
    return user;
  }
}
