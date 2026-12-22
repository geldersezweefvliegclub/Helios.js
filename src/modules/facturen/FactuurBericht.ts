// De factuurberichten die FacturenService op de MQTT bus zet (gezc/helios/factuur). Er zijn twee soorten, ieder met
// een eigen type in de envelope, zodat een koppeling ze los van elkaar verwerkt:
//   factuur_contributie (FACTUUR_CONTRIBUTIE) - een contributiefactuur uit oper_facturen
//   factuur_ddwv        (FACTUUR_DDWV)        - een DDWV factuur uit de transacties van een lid op een vliegdag

// contributiefactuur: één regel, het factuurnummer van de boekhouding komt terug in FACTUUR_NUMMER
export interface ContributieFactuurBericht
{
   FACTUUR_ID: number;
   // GUID van de factuur in oper_facturen. Daarmee slaat een koppeling het factuurnummer van de boekhouding op in
   // FACTUUR_NUMMER (Facturen/SaveObject)
   FACTUUR_GUID: string;
   LID_ID: number;
   LIDNR: string | null;
   NAAM: string | null;
   JAAR: number;
   DATUM: string;                      // YYYY-MM-DD, de dag van uploaden
   OMSCHRIJVING: string | null;
   REGELS: ContributieFactuurRegel[];
}

export interface ContributieFactuurRegel
{
   CODE: string | null;                // de lidmaatschapscode
   OMSCHRIJVING: string | null;
   AANTAL: number;
   BEDRAG_PER_EENHEID: number;
}

// DDWV factuur: een regel per transactie, het factuurnummer van de boekhouding komt terug in EXT_REF van iedere transactie
export interface DdwvFactuurBericht
{
   LID_ID: number;
   LIDNR: string | null;
   NAAM: string | null;
   DATUM: string;                      // YYYY-MM-DD, de vliegdag
   OMSCHRIJVING: string | null;
   REGELS: DdwvFactuurRegel[];
}

export interface DdwvFactuurRegel
{
   // ID van het oper_transacties record waar deze regel uit is opgebouwd
   TRANSACTIE_ID: number;
   // GUID van het oper_transacties record. Daarmee slaat een koppeling het factuurnummer van de boekhouding op in
   // EXT_REF (Transacties/SaveObject)
   TRANSACTIE_GUID: string;
   CODE: string | null;                // EXT_REF van het transactietype: de grootboekrekening
   OMSCHRIJVING: string | null;
   AANTAL: number;
   BEDRAG_PER_EENHEID: number;
}
