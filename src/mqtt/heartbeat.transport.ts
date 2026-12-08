import * as winston from 'winston';

// de Transport class van winston (winston-transport). In de typings heet hij 'transport', in runtime 'Transport'
const Transport = (winston as unknown as {Transport: typeof import('winston-transport')}).Transport;

export type FoutOntvanger = (melding: string, tijd: Date) => void;

// maximale lengte van een foutmelding in de heartbeat
const MAX_LENGTE = 500;

// Winston transport dat iedere ERROR uit de log doorgeeft aan de HeartbeatService: zo genereert iedere module een
// heartbeat event door een fout te loggen. Het transport wordt in main.ts gemaakt, voordat Nest de services maakt.
// Daarom een statische ontvanger; fouten van voor die tijd (opstarten) worden bewaard en daarna doorgegeven
export class HeartbeatTransport extends Transport
{
   private static ontvanger: FoutOntvanger | undefined;
   private static wachtrij: {melding: string, tijd: Date}[] = [];

   constructor()
   {
      super({level: 'error'});
   }

   // de HeartbeatService meldt zich aan (en bij het afsluiten weer af)
   static zetOntvanger(ontvanger: FoutOntvanger | undefined): void
   {
      HeartbeatTransport.ontvanger = ontvanger;
      if (ontvanger)
      {
         for (const fout of HeartbeatTransport.wachtrij.splice(0))
            ontvanger(fout.melding, fout.tijd);
      }
   }

   log(info: Record<string, unknown>, next: () => void): void
   {
      const context = typeof info.context === 'string' ? `[${info.context}] ` : '';
      const melding = `${context}${String(info.message ?? '')}`.slice(0, MAX_LENGTE);
      const tijd = new Date();

      if (HeartbeatTransport.ontvanger)
         HeartbeatTransport.ontvanger(melding, tijd);
      else
      {
         HeartbeatTransport.wachtrij.push({melding, tijd});
         if (HeartbeatTransport.wachtrij.length > 100)
            HeartbeatTransport.wachtrij.shift();
      }
      next();
   }
}
