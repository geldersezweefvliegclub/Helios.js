import {readFileSync} from 'fs';
import {join} from 'path';
import {IClientOptions} from 'mqtt';
import {HEARTBEAT_TOPIC, HeartbeatBericht} from './mqtt.types';

// naam van de applicatie, ook gebruikt in de log (main.ts). In de heartbeat: <applicatie>/<INSTANCE>
export const APPLICATIE = 'Helios API';

// de naam van deze instantie in de heartbeat, bijv. Helios API/Productie
export function heartbeatNaam(): string
{
   return `${APPLICATIE}/${process.env.INSTANCE || 'Local'}`;
}

// iedere instantie heeft een eigen topic, gezc/heartbeat/<applicatie>/<INSTANCE>. De broker bewaart (retained) per
// topic het laatste bericht, zo krijgt Helios.js na een herstart direct de laatste heartbeat van iedere applicatie
export function heartbeatTopic(): string
{
   return `${HEARTBEAT_TOPIC}/${heartbeatNaam()}`;
}

// het versienummer uit package.json (in de werkmap, ook in de Docker image)
export function leesVersie(): string
{
   try
   {
      return JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')).version ?? 'onbekend';
   }
   catch
   {
      return 'onbekend';
   }
}

// de heartbeat die de broker namens deze applicatie verstuurt als de verbinding onverwacht wegvalt (MQTT Last Will):
// crash, netwerkstoring of een gestopte container. Zonder TIJD: Helios.js neemt dan het moment van ontvangst
export function lastWill(): IClientOptions['will']
{
   const bericht: HeartbeatBericht = {
      NAAM: heartbeatNaam(),
      STATUS_GOED: false,
      DETAILS: {
         UPTIME: null,
         VERSIE: leesVersie(),
         LAATSTE_FOUT_TIJD: null,
         LAATSTE_FOUT: 'Verbinding met de MQTT broker onverwacht verbroken (applicatie gestopt of onbereikbaar)',
      },
   };
   return {topic: heartbeatTopic(), payload: Buffer.from(JSON.stringify(bericht)), qos: 0, retain: true};
}
