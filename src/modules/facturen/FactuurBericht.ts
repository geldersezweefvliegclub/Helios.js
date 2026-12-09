export interface FactuurBericht
{
   FACTUUR_ID: number | null;
   // GUID van de factuur in oper_facturen, null bij een DDWV factuur. Daarmee slaat een koppeling het factuurnummer
   // van de boekhouding op in FACTUUR_NUMMER (Facturen/SaveObject)
   FACTUUR_GUID: string | null;
   LID_ID: number;
   LIDNR: string | null;
   NAAM: string | null;
   JAAR: number | null;
   DATUM: string;
   OMSCHRIJVING: string | null;
   REGELS: FactuurRegel[];
}

export interface FactuurRegel
{
   // ID van het oper_transacties record waar deze regel uit is opgebouwd - null bij een contributiefactuur
   // (die geen onderliggende transactie heeft)
   TRANSACTIE_ID: number | null;
   // GUID van het oper_transacties record, null bij een contributiefactuur. Daarmee slaat een koppeling het
   // factuurnummer van de boekhouding op in EXT_REF (Transacties/SaveObject)
   TRANSACTIE_GUID: string | null;
   CODE: string | null;
   OMSCHRIJVING: string | null;
   AANTAL: number;
   BEDRAG_PER_EENHEID: number;
}


