// Waar de browser na inloggen met Google naartoe gaat. Standaard is dat Pegasus (PEGASUS_URL/login/callback), maar een
// andere applicatie (bijv. GeZC Wrapped) kan via Login/Google?callback_url=<url> aangeven waar het lid terug moet komen.
// Alleen adressen op de origin van PEGASUS_URL of in EXTRA_ORIGINS zijn toegestaan, anders zou Helios.js een
// open redirect zijn waarmee een aanvaller een lid na het inloggen naar een eigen site kan sturen.
// Dezelfde lijst bepaalt welke origins Helios.js via CORS (met cookies) mogen aanroepen, zie main.ts.

// kortlevende httpOnly cookie met het terug-adres, net als GoogleState (Helios.js heeft geen sessies)
export const TERUG_COOKIE = 'GoogleTerug';
export const TERUG_GELDIG_MS = 10 * 60 * 1000;      // gelijk aan de geldigheid van GoogleState

// de origins waar de browser naar terug mag na inloggen, en die via CORS bij de api mogen
export function toegestaneOrigins(pegasusUrl: string, extraOrigins: string[] = []): string[]
{
   const origins = [pegasusUrl, ...extraOrigins]
      .map(o => {
         try { return new URL(o).origin; } catch { return null; }
      })
      .filter((o): o is string => !!o && o !== 'null');
   return [...new Set(origins)];
}

// Controleer een terug-adres. Een pad ("/wrapped/") is relatief aan PEGASUS_URL. Geeft het volledige adres terug,
// of null als het niet is toegestaan.
export function controleerTerug(terug: unknown, pegasusUrl: string, extraOrigins: string[] = []): string | null
{
   if (typeof terug !== 'string' || !terug.trim() || terug.length > 2000)
      return null;

   let url: URL;
   try {
      url = new URL(terug.trim(), pegasusUrl);
   } catch {
      return null;
   }

   if (url.protocol !== 'https:' && url.protocol !== 'http:')
      return null;
   if (url.username || url.password)
      return null;
   if (!toegestaneOrigins(pegasusUrl, extraOrigins).includes(url.origin))
      return null;
   return url.toString();
}

// een foutmelding van Google meegeven aan het terug-adres, zoals Pegasus die krijgt als /login?fout=...
export function terugMetFout(terug: string, fout: string): string
{
   const url = new URL(terug);
   url.searchParams.set('fout', fout);
   return url.toString();
}
