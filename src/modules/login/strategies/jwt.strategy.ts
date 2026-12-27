import {ConfigService} from '@nestjs/config';
import {PassportStrategy} from '@nestjs/passport';
import {ExtractJwt, Strategy} from 'passport-jwt';
import {TokenPayload} from '../token-payload.interface';
import {Injectable} from '@nestjs/common';
import {LedenService} from "../../leden/leden.service";
import {LoginService} from "../login.service";


// De cookie naam is 'Authentication' en de token wordt hierin opgeslagen
// laad Lid en maak het beschikbaar voor alle http requests
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy)
{
  constructor(configService: ConfigService,
              private readonly ledenService: LedenService,
              private readonly loginService: LoginService)
  {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.getOrThrow('JWT.JWT_ACCESS_TOKEN_SECRET'),
    });

  }

  async validate(payload: TokenPayload) {
    const lid = await this.ledenService.GetObject(parseInt(payload.LidID));
    this.loginService.controleerLoginMethode(lid, payload.methode);   // oude wachtwoord login, lidtype mag niet inloggen, systeem account zonder sleutel
    if (payload.methode === 'sleutel')
      await this.loginService.controleerSleutel(lid, payload.kid);     // sleutel ingetrokken of account verwijderd
    return lid;
  }
}
