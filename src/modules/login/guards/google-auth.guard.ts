import { ExecutionContext, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { AuthGuard, AuthModuleOptions } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';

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
    return super.canActivate(context);
  }

  // een mislukte Google login geeft geen 401 maar gaat terug naar Pegasus, zie LoginController.googleCallback
  handleRequest<TUser>(err: unknown, user: TUser, info: unknown): TUser {
    if (err || !user) {
      const melding = (err as Error)?.message ?? (info as {message?: string})?.message ?? 'Inloggen met Google mislukt';
      return {googleFout: melding} as TUser;
    }
    return user;
  }
}
