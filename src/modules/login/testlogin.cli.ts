import {Logger} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {JwtService} from '@nestjs/jwt';
import {PrismaClient, RefLid} from '@prisma/client';
import {existsSync} from 'fs';
import config from '../../config/configuration';
import {DbService} from '../../database/db-service/db.service';
import {GOOGLE_LIDTYPES} from '../../core/enums/LidType';
import {LoginService} from './login.service';
import {REFRESH_COOKIE} from './strategies/jwt-refresh.strategy';

// Een sessie maken voor een testaccount, alleen voor de ontwikkelomgeving. Inloggen kan alleen met Google of met een
// sleutel, en de testaccounts (prisma/testdata) hebben geen Google account. Bewust geen endpoint: dit script heeft de
// database en de JWT geheimen uit .env nodig en geeft dus niemand meer toegang dan hij al had.
//
//    npm run -s testlogin -- bart
//
// Het access token komt op stdout (Swagger, Postman, e2e tests), de regel voor de browser (Pegasus) op stderr.

export function controleerOmgeving(nodeEnv: string | undefined): void
{
   if (['production', 'productie'].includes((nodeEnv ?? '').trim().toLowerCase()))
      throw new Error('testlogin werkt niet op het operationele systeem (NODE_ENV)');
}

// het actieve account met deze inlognaam. Dezelfde lidtypes als bij inloggen met Google
export async function zoekTestlid(prisma: Pick<PrismaClient, 'refLid'>, inlognaam: string): Promise<RefLid>
{
   const leden = await prisma.refLid.findMany({where: {INLOGNAAM: inlognaam, VERWIJDERD: false}});
   if (leden.length !== 1)
      throw new Error(`Geen (uniek) account met inlognaam ${inlognaam}`);
   if (!GOOGLE_LIDTYPES.has(leden[0].LIDTYPE_ID))
      throw new Error(`${inlognaam} heeft een lidtype (${leden[0].LIDTYPE_ID}) dat niet met Google kan inloggen`);
   return leden[0];
}

async function start(): Promise<void>
{
   Logger.overrideLogger(false);        // geen logregels tussen het token op stdout
   if (existsSync('.env'))
      process.loadEnvFile('.env');      // overschrijft niets dat al in de omgeving staat

   const prisma = new PrismaClient();
   try
   {
      controleerOmgeving(process.env.NODE_ENV);
      const inlognaam = process.argv[2];
      if (!inlognaam)
         throw new Error('Gebruik: npm run -s testlogin -- <inlognaam>');

      const lid = await zoekTestlid(prisma, inlognaam);
      // login() gebruikt alleen de database, de instellingen en de JWT service
      const service = new LoginService(prisma as DbService, undefined!, undefined!, undefined!, new ConfigService(config()), new JwtService());
      const {Authentication, Refresh} = await service.login(lid);

      console.error(`Pegasus: log eerst uit, open de login pagina en plak dit in de console van de browser (F12):\n
document.cookie = '${REFRESH_COOKIE}=${Refresh.AccessToken}; path=/'; location.href = '/login/callback';\n
Swagger en Postman: gebruik dit access token (Bearer):\n`);
      process.stdout.write(Authentication.AccessToken + '\n');
   }
   catch (e)
   {
      console.error((e as Error).message);
      process.exitCode = 1;
   }
   finally
   {
      await prisma.$disconnect();
   }
}

if (require.main === module)
   void start();
