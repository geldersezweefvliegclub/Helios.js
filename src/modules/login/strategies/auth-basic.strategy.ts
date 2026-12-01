import { BasicStrategy as Strategy } from 'passport-http';
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import {LoginService} from "../login.service";

// Inloggen via Basic authentication (GET Login/Login), zo logt Pegasus lokaal in
@Injectable()
export class BasicStrategy extends PassportStrategy(Strategy, 'basic-auth') {
   constructor(private readonly loginService: LoginService)
   {
      super({
         passReqToCallback: true
      });
   }

   public validate = async (_req, inlognaam, wachtwoord)=> {
      return this.loginService.verifyUser(inlognaam, wachtwoord);  // verify user credentials
   }
}
