import { BasicStrategy as Strategy } from 'passport-http';
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import {LoginService} from "../login.service";
import {Request} from 'express';

// Inloggen via Basic authentication (GET Login/Login), zo logt Pegasus lokaal in
@Injectable()
export class BasicStrategy extends PassportStrategy(Strategy, 'basic-auth') {
   constructor(private readonly loginService: LoginService)
   {
      super({
         passReqToCallback: true
      });
   }

   public validate = async (req: Request, inlognaam: string, wachtwoord: string)=> {
      return this.loginService.verifyUser(inlognaam, wachtwoord, req.ip);  // IP adres voor de blokkade na mislukte pogingen
   }
}
