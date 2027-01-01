import './config/timezone';                // moet als eerste, zet de tijdzone voor alle tijd functies
import {ConfigService} from '@nestjs/config';
import {NestFactory} from '@nestjs/core';
import {AppModule} from './app.module';
import {BadRequestException, INestApplication, ValidationPipe} from "@nestjs/common";
import {DocumentBuilder, SwaggerModule} from '@nestjs/swagger';
import {WinstonModule} from 'nest-winston';
import * as winston from 'winston';
import {HeartbeatTransport} from './mqtt/heartbeat.transport';
import {APPLICATIE} from './mqtt/heartbeat.bericht';
import * as fs from 'fs';
import * as cookieParser from 'cookie-parser';
import {toegestaneOrigins} from './modules/login/login-terug';
import {json, NextFunction, Request, Response, urlencoded} from 'express';
import {NestExpressApplication} from '@nestjs/platform-express';
import {BadRequestExceptionFilter, HeliosHttpExceptionFilter} from "./core/helpers/HeliosHttpExceptionFilter";
import { dump }             from 'js-yaml';
import {HeliosPrismaClientKnownRequestError} from "./core/helpers/HeliosPrismaClientKnownRequestError";
import {HeliosPrismaClientDefaultError} from "./core/helpers/HeliosPrismaClientDefaultError";
import {HeliosPrismaClientValidationError} from "./core/helpers/HeliosPrismaClientValidationError";
import {logbestandWaarschuwing, maakLogFilter, seqNiveau} from "./core/helpers/LogHelper";
import {maakAccessLog} from "./core/helpers/AccessLog";

// Lokale tijd van de dag met milliseconden, geen datum - bijv. "14:23:05.123".
const localTimeWithMs = (): string => {
   const now = new Date();
   const pad = (n: number, len = 2) => String(n).padStart(len, '0');
   return `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}.${pad(now.getMilliseconds(), 3)}`;
};

// IGNORE_LOGGING="Class.method, Class, *.GetObjects" - onderdrukt de entry/exit logregels voor deze entries,
// op elke transport. Zie maakLogFilter() in LogHelper voor de regels en de * wildcard.
// Dit filter is enkel van toepassing op debug/verbose entries - error/warn/info/silly worden altijd gelogd.
const isGenegeerd = maakLogFilter(process.env.IGNORE_LOGGING);

const ignoreExcludedFunctions = winston.format((info) => {
   const isFilterableLevel = info.level === 'debug' || info.level === 'verbose';
   if (!isFilterableLevel || typeof info.message !== 'string')
   {
      return info;
   }
   return isGenegeerd(info.message) ? false : info;
});

/**
 * Maakt een logger voor de applicatie met Winston in plaats van de ingebouwde nestjs logger.
 * Maakt het mogelijk om naar meerdere transports te loggen, zoals de console en Seq, of het logformaat aan te passen.
 */
const createLogger = async () => {
   const transports: winston.transport[] = [
      new HeartbeatTransport(),          // iedere ERROR geeft een heartbeat (zie HeartbeatService)
      new winston.transports.Console({
         level: 'info',
         format: winston.format.combine(
             ignoreExcludedFunctions(),
             winston.format.colorize({
                all: true,
             }),
             winston.format.simple(),
         ),
      }),
   ];

   // Loggen naar een bestand is opt-in: als LOGGER_FILE_DIR niet is ingesteld, wordt file logging volledig overgeslagen.
   // Als de directory nog niet bestaat, wordt deze aangemaakt.
   const logFileDir = process.env.LOGGER_FILE_DIR;
   const waarschuwing = logbestandWaarschuwing(logFileDir, process.env.LOGGER_FILE_LEVEL);
   if (waarschuwing)
   {
      console.warn(waarschuwing);
   }
   if (logFileDir)
   {
      try
      {
         fs.mkdirSync(logFileDir, {recursive: true});
         transports.push(new winston.transports.File({
            level: process.env.LOGGER_FILE_LEVEL || process.env.LOGGER_LEVEL || 'info',
            dirname: logFileDir,
            filename: 'helios-api.log',
            // Het bestand heeft enkel "<lokale tijd met ms>;<message>" nodig, niet de level/JSON metadata die elders gebruikt wordt.
            format: winston.format.combine(
               ignoreExcludedFunctions(),
               winston.format.printf(info => `${localTimeWithMs()};${info.message}`),
            ),
            maxsize: 10 * 1024 * 1024,   // 10 MB per bestand
            maxFiles: 2,                 // actief bestand + 1 gerotate backup - nooit meer dan 2 bestanden in de directory
            tailable: true,              // houdt het actieve bestand altijd helios-api.log genoemd; bij rotatie wordt het
                                          // helios-api1.log, waarbij een eventuele vorige backup wordt overschreven (niet aangevuld)
         }));
      }
      catch (e)
      {
         console.error(`Kon logdirectory ${logFileDir} niet gebruiken, file logging wordt overgeslagen: ${e.message}`);
      }
   }

   // @datalust/winston-seq is ESM-only (met top-level await) en kan dus niet ge-require()'d worden. Met "module": "commonjs"
   // maakt TypeScript van een gewone import() alsnog een require(), daarom via new Function: dat blijft een echte import()
   if (process.env.LOGGER_SERVER_URL)
   {
      const esmImport = new Function("specifier", "return import(specifier)") as (specifier: string) => Promise<typeof import("@datalust/winston-seq")>;
      const {SeqTransport} = await esmImport("@datalust/winston-seq");
      transports.push(new SeqTransport({
         level: seqNiveau(process.env.LOGGER_LEVEL),
         serverUrl: process.env.LOGGER_SERVER_URL,
         apiKey: process.env.LOGGER_API_KEY,
         format: winston.format.combine(
            ignoreExcludedFunctions(),
            winston.format.errors({stack: true}),
            winston.format.json(),
         ),
         onError: ((e: Error) => {
            console.error(e);
         }),
         handleExceptions: true,
         handleRejections: true,
      }));
   }

   return WinstonModule.createLogger({
      level: process.env.LOGGER_LEVEL || 'info',
      format: winston.format.combine(   /* Dit is nodig om errors met stack traces te loggen. Zie https://github.com/winstonjs/winston/issues/1498 */
         winston.format.errors({stack: true}),
         winston.format.json(),
      ),
      defaultMeta: {
         Application: APPLICATIE,
         Instance: process.env.INSTANCE || 'Local',
         Environment: process.env.NODE_ENV || 'Local',
      },
      transports,
   });
};

function setupSwagger(app: INestApplication, swaggerUrl: string)
{
   const swaggerConfig = new DocumentBuilder()
      .setTitle('Helios API')
      .setDescription('De Helios API')
      .setVersion('1.0')
      .addBearerAuth()     // access token, zie Login/Google en Login/Systeem
      .build();

   const document = SwaggerModule.createDocument(app, swaggerConfig);
   SwaggerModule.setup(swaggerUrl, app, document, {
      swaggerOptions: {
         deepLinking: true,       // /docs#/<Module> opent direct het deel van die module (links in de handleiding)
         tagsSorter: 'alpha',
         operationsSorter: 'alpha',
      },
   });

   // Zet JSON spec om naar YAML
   const yamlSpec = dump(document);

   // swagger bestand is downloadbaar via <<base_url>>/swagger.yaml
   app.getHttpAdapter().get('/swagger.yaml', (_req, res) => {
      res.type('application/x-yaml').send(yamlSpec);
   });
}

async function bootstrap()
{
   const logger = await createLogger();

   // Vangnet: zonder dit stopt Node.js het hele proces bij een onverwachte fout (bv. een aanroep
   // die faalt zonder dat er ergens een .catch op zit). Dit voorkomt dat de hele applicatie
   // onderuitgaat door één enkele, geïsoleerde fout.
   process.on('unhandledRejection', (reason) => {
      logger.error('Unhandled promise rejection', reason instanceof Error ? reason.stack : String(reason));
   });

   process.on('uncaughtException', (err) => {
      logger.error('Uncaught exception', err.stack);
   });

   const app = await NestFactory.create<NestExpressApplication>(AppModule, {
     logger,  // de logger om debug informatie vast te leggen
     bodyParser: false   // body parsers worden hieronder zelf geregistreerd, zie Documenten/SaveObject
   });

   // Documenten/SaveObject krijgt het bestand als base64 (BASE64_DOC) in de JSON body. De standaard limiet van
   // 100 KB is daarvoor te klein; 120 MB is ruim genoeg voor grote documenten. Alleen voor deze route,
   // de overige endpoints houden de standaard limiet. De route-specifieke parser moet vóór de algemene staan.
   // Achter een reverse proxy (Nginx Proxy Manager) is req.ip anders het adres van de proxy. Met trust proxy neemt
   // Express het echte adres van de client uit X-Forwarded-For, o.a. voor de access log
   const trustProxy = app.get(ConfigService).get<number | string>('TRUST_PROXY');
   if (trustProxy !== undefined) {
      app.set('trust proxy', trustProxy);
      logger.log(`trust proxy = ${trustProxy}`);
   }

   // Access log van alle HTTP requests in het combined formaat, als ACCESS_LOG_DIR gezet is (zie AccessLog.ts).
   // Als eerste middleware, zodat ieder request gelogd wordt, ook als het verderop wordt afgewezen
   const accessLog = maakAccessLog();
   if (accessLog) {
      app.use(accessLog);
      logger.log(`access log in ${process.env.ACCESS_LOG_DIR}`);
   }

   app.use('/Documenten/SaveObject', json({limit: '120mb'}));
   app.use('/VliegtuigBerichten/SaveObject', json({limit: '1mb'}));   // CHAT_BERICHT_JSON kan groter zijn dan de standaard 100kb
   app.use(json());
   app.use(urlencoded({extended: true}));
    app.enableCors({
        credentials: true,
        // Pegasus en de applicaties uit EXTRA_ORIGINS (bijv. GeZC Wrapped), zie login-terug.ts
        origin: toegestaneOrigins(
           app.get(ConfigService).getOrThrow<string>('PEGASUS_URL'),
           app.get(ConfigService).get<string[]>('EXTRA_ORIGINS') ?? []),
        // zonder deze regel kan de browser (Pegasus) de foutmelding in de X-Error-Message header niet lezen
        exposedHeaders: ['X-Error-Message']
    });

   const swaggerUrl = 'docs';
   setupSwagger(app, swaggerUrl);

   // Schakelt validatie en conversie van binnenkomende data in voordat deze de controller bereikt
   app.useGlobalPipes(new ValidationPipe(
      {
         transform: true,
         whitelist: true,
         forbidNonWhitelisted: true,

         exceptionFactory: (errors) => {
            const msg = errors[0].constraints[Object.keys(errors[0].constraints)[0]]
            return new BadRequestException(msg);
         },
      }));
   // HTTP Exception filters
   app.useGlobalFilters(new HeliosHttpExceptionFilter())
   app.useGlobalFilters(new BadRequestExceptionFilter());

   // Prisma client exception filters
   app.useGlobalFilters(new HeliosPrismaClientDefaultError());
   app.useGlobalFilters(new HeliosPrismaClientValidationError());
   app.useGlobalFilters(new HeliosPrismaClientKnownRequestError());

   app.use(cookieParser()); // Zorgt dat de applicatie cookies kan lezen en toevoegen aan het request object

   // API responses nooit door de browser laten cachen. GetObjects geeft zelf een 304 als de meegegeven HASH
   // overeenkomt; Pegasus gebruikt dan zijn eigen cache. Met een browsercache maakt de browser van die 304 stilletjes
   // de oude 200 response voor dezelfde URL, waardoor bv. verwijderde starts weer in de lijst verschijnen.
   // Statische bestanden (documenten, avatars) mogen wel gecached worden.
   app.use((req: Request, res: Response, next: NextFunction) => {
      if (!req.path.startsWith('/documenten/') && !req.path.startsWith('/avatars/'))
         res.setHeader('Cache-Control', 'no-store');
      next();
   });
   // bij SIGTERM/SIGINT netjes afsluiten: de HeartbeatService meldt dan nog "Applicatie gestopt"
   app.enableShutdownHooks();
   await app.listen(3000);

   // getUrl() geeft het IPv6/IPv4 loopback adres terug (bv. http://[::1]:3000), localhost leest prettiger
   const baseUrl = (await app.getUrl()).replace(/\/\/(\[::1?\]|127\.0\.0\.1|0\.0\.0\.0)/, '//localhost');
   logger.log(`Helios API draait op ${baseUrl}`, 'Bootstrap');
   logger.log(`Swagger (OpenAPI) pagina: ${baseUrl}/${swaggerUrl}`, 'Bootstrap');
   logger.log(`Swagger YAML: ${baseUrl}/swagger.yaml`, 'Bootstrap');
}

bootstrap();
