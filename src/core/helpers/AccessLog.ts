import * as fs from 'fs';
import * as morgan from 'morgan';
import {createStream, GeneratorArguments} from 'rotating-file-stream';
import {RequestHandler} from 'express';

const DAGEN_BEWAREN = 31;     // standaard bewaartermijn van de access log: een maand

// Access log van alle HTTP requests in het standaard "combined" formaat (gelijk aan Apache en nginx), zodat standaard
// tools (GoAccess, AWStats, ...) het gebruik kunnen analyseren. Gaat niet naar Seq of de console.
// Iedere dag een nieuw bestand: het actieve bestand heet access.log, om middernacht wordt het hernoemd naar
// access-JJJJ-MM-DD.log (de datum van de requests erin). Er blijven maximaal ACCESS_LOG_DAGEN_BEWAREN oude bestanden staan.
//
// Environment variabelen:
//   ACCESS_LOG_DIR             directory voor de access log; zonder waarde geen access log
//   ACCESS_LOG_DAGEN_BEWAREN   aantal dagen dat oude bestanden bewaard blijven (default 31)
//
// Geeft undefined terug als er geen access log is (ACCESS_LOG_DIR niet gezet of de directory is niet te gebruiken).
// Het adres van de client komt uit req.ip: achter een reverse proxy moet 'trust proxy' gezet zijn.
export function maakAccessLog(): RequestHandler | undefined
{
   const dir = process.env.ACCESS_LOG_DIR;
   if (!dir)
      return undefined;

   const dagenBewaren = Number(process.env.ACCESS_LOG_DAGEN_BEWAREN) || DAGEN_BEWAREN;
   try
   {
      fs.mkdirSync(dir, {recursive: true});
      const stream = createStream(bestandsnaam, {
         path: dir,
         interval: '1d',             // iedere dag om middernacht (lokale tijd) een nieuw bestand
         intervalBoundary: true,     // de datum in de naam is die van de dag waarvan de requests zijn
         maxFiles: dagenBewaren,
      });
      // een schrijffout mag de applicatie niet stoppen ('error' staat niet in de event types van rotating-file-stream)
      (stream as NodeJS.WritableStream).on('error', (e: Error) => console.error(`Access log ${dir}: ${e.message}`));
      stream.on('warning', (e: Error) => console.error(`Access log ${dir}: ${e.message}`));
      return morgan('combined', {stream});
   }
   catch (e)
   {
      console.error(`Kon access log directory ${dir} niet gebruiken, er wordt geen access log geschreven: ${(e as Error).message}`);
      return undefined;
   }
}

// access.log voor het actieve bestand, access-JJJJ-MM-DD.log na het roteren (met volgnummer als het op een dag vaker gebeurt)
export function bestandsnaam(args: GeneratorArguments | null): string
{
   if (!args)
      return 'access.log';

   const pad = (n: number) => String(n).padStart(2, '0');
   const datum = `${args.time.getFullYear()}-${pad(args.time.getMonth() + 1)}-${pad(args.time.getDate())}`;
   // de eerste rotatie van een dag heeft index 1 (rotating-file-stream eist ook bij index 0 een andere naam)
   return args.index === 1 ? `access-${datum}.log` : `access-${datum}-${args.index}.log`;
}
