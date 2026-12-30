import {ArgumentsHost, HttpStatus, Logger} from "@nestjs/common";
import {Request} from "express";

// Keys die nooit naar de logs geschreven mogen worden (plaintext/gehashte wachtwoorden, tokens).
const SENSITIVE_KEYS = ['WACHTWOORD', 'Wachtwoord', 'wachtwoord', 'AccessToken', 'REFRESH_TOKEN', 'RefreshToken', 'refreshToken', 'Verklaring'];

// JSON.stringify wrapper voor debug logging die gevoelige velden (wachtwoorden, tokens) maskeert.
export function safeStringify(value: unknown): string {
    return JSON.stringify(value, (key, val) => SENSITIVE_KEYS.includes(key) ? '***' : val);
}

// Gedeeld door elke exception filter: logt een warning wanneer een API request niet succesvol afgehandeld kon worden.
// Een status onder de 400 is geen fout (bijv. 304 als de data ongewijzigd is), die wordt alleen als verbose gelogd.
// Bij 429 (te veel mislukte inlogpogingen) komt ook het IP adres in de log, om te zien waar de pogingen vandaan komen.
// Achter een reverse proxy is dat alleen het echte adres van de client als TRUST_PROXY gezet is.
export function logFailedRequest(logger: Logger, host: ArgumentsHost, status: number, message: string): void {
    const request = host.switchToHttp().getRequest<Request>();
    const ip = status === HttpStatus.TOO_MANY_REQUESTS ? ` (IP ${request.ip})` : '';
    const bericht = `${request.method} ${request.originalUrl} => ${status} ${message}${ip}`;

    if (status < 400)
        logger.verbose(bericht);
    else
        logger.warn(bericht);
}

// Niveau voor Seq: LOGGER_LEVEL, maar nooit meer dan info. Verbose en debug gaan alleen naar het logbestand
export function seqNiveau(loggerLevel: string | undefined): string {
    return ['error', 'warn'].includes(loggerLevel ?? '') ? loggerLevel! : 'info';
}

// Waarschuwing als het logbestand op verbose of debug staat, maar er geen directory voor is; anders null
export function logbestandWaarschuwing(fileDir: string | undefined, fileLevel: string | undefined): string | null {
    if (fileDir || !['verbose', 'debug'].includes(fileLevel ?? ''))
        return null;
    return `LOGGER_FILE_LEVEL is ${fileLevel}, maar LOGGER_FILE_DIR is niet gezet: er is geen logbestand en ${fileLevel} meldingen gaan verloren`;
}

// Maakt een filter voor IGNORE_LOGGING: een komma gescheiden lijst van "Class.method" of "Class" entries.
// Onze logging conventie logt altijd "Class.method(args)" bij binnenkomst en "Class.method() => result" bij het
// verlaten. Een entry met punt matcht een functie ("Class.method("), zonder punt elke functie van de class ("Class.").
// Een * staat voor een willekeurig stuk van de class- of functienaam:
//   *.GetObjects       - GetObjects van elke class
//   Leden*             - elke functie van LedenService, LedenController, ...
//   *Service.Get*      - elke Get... functie van elke service
// Geeft true terug als de logregel weggelaten moet worden
export function maakLogFilter(ignoreLogging: string | undefined): (bericht: string) => boolean {
    const patronen = (ignoreLogging ?? '')
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean)
        .map((entry) => new RegExp(`^${wildcardNaarRegex(entry)}${entry.includes('.') ? '\\(' : '\\.'}`));

    return (bericht: string) => patronen.some((patroon) => patroon.test(bericht));
}

// Maakt een filter voor een lijst namen waarin een * voor een willekeurig stuk van de naam staat, bijv. voor
// LOGGING_EXCLUDE_AUDIT: "Aanwezig*" matcht AanwezigLedenService en AanwezigVliegtuigenService, "*Service" elke service.
// De hele naam moet matchen (hoofdlettergevoelig). Geeft true terug als de naam in de lijst voorkomt
export function maakNaamFilter(namen: string[]): (naam: string) => boolean {
    const patronen = namen
        .map((naam) => naam.trim())
        .filter(Boolean)
        .map((naam) => new RegExp(`^${wildcardNaarRegex(naam)}$`));

    return (naam: string) => patronen.some((patroon) => patroon.test(naam));
}

// zet een naam met * om naar een regex: speciale tekens letterlijk, * wordt een willekeurig stuk naam (letters, cijfers, _)
function wildcardNaarRegex(patroon: string): string {
    return patroon.split('*').map((deel) => deel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\w*');
}
