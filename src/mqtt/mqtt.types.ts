// topics op de MQTT broker
export const HELIOS_EVENTS_TOPIC = 'gezc/helios';         // Helios.js publiceert hier alle database wijzigingen
export const FACTUUR_QUEUE = 'helios/factuur';            // factuurberichten van FacturenService op gezc/helios/factuur, zodat
                                                          // een koppeling met gezc/helios/# beide ontvangt
export const HEARTBEAT_TOPIC = 'gezc/heartbeat';          // iedere applicatie verstuurt zijn heartbeat op
                                                          // gezc/heartbeat/<applicatie>/<INSTANCE>, retained
export const HEARTBEAT_ABONNEMENT = `${HEARTBEAT_TOPIC}/#`;  // Helios.js luistert naar alle heartbeats (ook gezc/heartbeat zelf)

// types zoals Helios.js ze op gezc/helios publiceert (zie MqttEventsListener):
//   toevoegen  - AddObject
//   aanpassen  - UpdateObject
//   verwijderd - DeleteObject (soft delete, VERWIJDERD van false naar true)
//   herstel    - RestoreObject (VERWIJDERD van true naar false)
//   elimineer  - RemoveObject (permanent verwijderd)
// de factuurberichten van FacturenService komen op gezc/helios/factuur (FACTUUR_QUEUE), ieder met een eigen type:
//   factuur_contributie - een contributiefactuur (ContributieFactuurBericht)
//   factuur_ddwv        - een DDWV factuur uit transacties (DdwvFactuurBericht)
export const FACTUUR_CONTRIBUTIE = 'factuur_contributie';
export const FACTUUR_DDWV = 'factuur_ddwv';
export type HeliosMqttType = 'toevoegen' | 'aanpassen' | 'verwijderd' | 'herstel' | 'elimineer' |
   typeof FACTUUR_CONTRIBUTIE | typeof FACTUUR_DDWV;

// de envelope van ieder bericht dat Helios.js publiceert
export interface RawMqttMessage<T = unknown>
{
   type: string;
   table: string;
   data: T;
   timestamp: string;
}

// het bericht in data bij een database wijziging
export interface MqttEventData
{
   voor: unknown[] | null;
   data: unknown;
   resultaat: unknown[] | null;
   record_id: number;
   record_guid: string | null;    // de GUID van het record: daarmee vraagt een koppeling het record op (GetObject?GUID=)
}

// de heartbeat die Helios.js en de koppelingen versturen (zie HeartbeatService)
export interface HeartbeatBericht
{
   NAAM: string;                       // <applicatie>/<INSTANCE>
   STATUS_GOED: boolean;               // onwaar als er sinds de vorige heartbeat een fout gelogd is
   TIJD?: string;                      // ISO tijd van versturen; ontbreekt in de Last Will
   DETAILS: {
      UPTIME: number | null;           // uren, 1 decimaal; null in de Last Will
      VERSIE: string;                  // versie uit package.json
      LAATSTE_FOUT_TIJD: string | null;// ISO tijd van de laatste fout
      LAATSTE_FOUT: string | null;     // de laatste fout uit de log, "Heel veel fouten" of de reden van stoppen
   };
}

// een heartbeat zoals een applicatie die op gezc/heartbeat verstuurt. Mag ook als data in de envelope (RawMqttMessage)
export interface RawHeartbeatMessage
{
   NAAM: string;
   STATUS_GOED?: boolean;         // zonder is de status goed
   TIJD?: string;                 // ISO tijd van versturen; zonder (of ongeldig) telt het moment van ontvangst
   DETAILS?: unknown;
}
