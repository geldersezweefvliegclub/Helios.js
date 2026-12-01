import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import { TokenPayload } from '../token-payload.interface';
import {LoginService} from "../login.service";

export const REFRESH_COOKIE = 'Refresh';

// Het refresh token staat in een httpOnly cookie (zie LoginController.setRefreshCookie), zo blijft een
// browser ingelogd zonder dat javascript bij het token kan
@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh')
{
  constructor(configService : ConfigService,
              private readonly loginService: LoginService)
  {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => request.cookies?.[REFRESH_COOKIE],
      ]),
      secretOrKey: configService.getOrThrow('JWT.JWT_REFRESH_TOKEN_SECRET'),
      passReqToCallback: true,
    });
  }

  async validate(request: Request, payload: TokenPayload) {
    return this.loginService.veryifyUserRefreshToken(request.cookies?.[REFRESH_COOKIE], payload);
  }
}
