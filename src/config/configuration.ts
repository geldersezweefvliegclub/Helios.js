// Alle instellingen komen uit de omgeving (.env, zie .env-template). De vorm van het object is gelijk aan het
// vroegere helios-config.json, zodat configService.get('JWT.JWT_ACCESS_TOKEN_SECRET') e.d. ongewijzigd blijven werken.
// Geheimen (JWT) hebben bewust geen default in de code

interface HeliosConfig {
    LOGGING: {
        SQL: boolean,                  // SQL queries van Prisma loggen
        EXCLUDE_AUDIT: string[],       // service namen die niet in de audit trail komen
    },
    JWT: {
        JWT_ACCESS_TOKEN_SECRET: string,
        JWT_ACCESS_TOKEN_EXPIRATION_MS: string,
        JWT_REFRESH_TOKEN_SECRET: string,
        JWT_REFRESH_TOKEN_EXPIRATION_MS: string,
    },
    app_settings: {
        DocDir: string,
        AvatarDir: string,
    },
    ddwv: {
        START: string,                 // begin DDWV seizoen, "MM-DD"
        EIND: string,                  // einde DDWV seizoen, "MM-DD"
    },
    GOOGLE: {
        CLIENT_ID: string | undefined,     // OAuth client, leeg = inloggen met Google uitgeschakeld
        CLIENT_SECRET: string | undefined,
        CALLBACK_URL: string | undefined,  // https://<api>/Login/Google/callback
        DOMAIN: string | undefined,        // Google Workspace domein, gelijk aan GOOGLE_DOMAIN van helios-sync
    },
    PEGASUS_URL: string,               // url van Pegasus: CORS origin en redirect na inloggen met Google
    EXTRA_ORIGINS: string[],           // extra origins voor CORS en als terug-adres na inloggen met Google (bijv. GeZC Wrapped)
    COOKIE_SAMESITE: 'lax' | 'strict' | 'none',   // SameSite van de Refresh cookie, 'none' als Pegasus en api op een ander domein staan
    TRUST_PROXY: number | string | undefined,     // Express 'trust proxy': aantal proxies of hun adressen, leeg = geen proxy
}

export default (): HeliosConfig => {
    const env = process.env;

    const config: HeliosConfig = {
        LOGGING: {
            SQL: alsBoolean(env.LOGGING_SQL, false),
            EXCLUDE_AUDIT: alsLijst(env.LOGGING_EXCLUDE_AUDIT),
        },
        JWT: {
            JWT_ACCESS_TOKEN_SECRET: verplicht('JWT_ACCESS_TOKEN_SECRET'),
            JWT_ACCESS_TOKEN_EXPIRATION_MS: tekst(env.JWT_ACCESS_TOKEN_EXPIRATION_MS) ?? '3600000',          // 1 uur
            JWT_REFRESH_TOKEN_SECRET: verplicht('JWT_REFRESH_TOKEN_SECRET'),
            JWT_REFRESH_TOKEN_EXPIRATION_MS: tekst(env.JWT_REFRESH_TOKEN_EXPIRATION_MS) ?? '2592000000',     // 30 dagen, wordt bij iedere refresh verlengd
        },
        app_settings: {
            DocDir: tekst(env.DOC_DIR) ?? '/var/www/html/documenten',
            AvatarDir: tekst(env.AVATAR_DIR) ?? '/var/www/html/avatars',
        },
        ddwv: {
            START: tekst(env.DDWV_START) ?? '04-01',
            EIND: tekst(env.DDWV_EIND) ?? '10-31',
        },
        GOOGLE: {
            CLIENT_ID: tekst(env.GOOGLE_CLIENT_ID),
            CLIENT_SECRET: tekst(env.GOOGLE_CLIENT_SECRET),
            CALLBACK_URL: tekst(env.GOOGLE_CALLBACK_URL),
            DOMAIN: tekst(env.GOOGLE_DOMAIN),
        },
        PEGASUS_URL: tekst(env.PEGASUS_URL) ?? 'http://localhost:4200',
        EXTRA_ORIGINS: alsLijst(env.EXTRA_ORIGINS),
        COOKIE_SAMESITE: alsSameSite(env.COOKIE_SAMESITE),
        TRUST_PROXY: alsTrustProxy(env.TRUST_PROXY),
    };
    if (config.GOOGLE.CLIENT_ID && (!config.GOOGLE.CLIENT_SECRET || !config.GOOGLE.CALLBACK_URL || !config.GOOGLE.DOMAIN))
        throw new Error('GOOGLE_CLIENT_ID is gezet, dan zijn GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL en GOOGLE_DOMAIN ook verplicht, zie .env-template');
    return config;
};

// lege of alleen-spaties waarde telt als niet gezet
function tekst(waarde: string | undefined): string | undefined {
    const getrimd = waarde?.trim();
    return getrimd ? getrimd : undefined;
}

// zonder deze waarde kan Helios.js niet draaien: liever bij het opstarten stoppen dan pas bij het eerste inloggen
function verplicht(naam: string): string {
    const waarde = tekst(process.env[naam]);
    if (!waarde)
        throw new Error(`${naam} ontbreekt in de omgeving (.env), zie .env-template`);
    return waarde;
}

// Express 'trust proxy': een aantal (bijv 1 = alleen Nginx Proxy Manager), of een comma-separated lijst van adressen /
// netwerken van de proxies (bijv 172.18.0.0/16). 'true' (alles vertrouwen) mag niet: dan kan iedere client met een
// eigen X-Forwarded-For header zijn IP adres kiezen en werkt de blokkade na mislukte inlogpogingen niet meer
function alsTrustProxy(waarde: string | undefined): number | string | undefined {
    const w = tekst(waarde);
    if (w === undefined)
        return undefined;
    if (/^\d+$/.test(w))
        return Number(w);
    if (['true', 'false'].includes(w.toLowerCase()))
        throw new Error(`TRUST_PROXY=${w} is niet toegestaan, gebruik het aantal proxies (bijv 1) of hun adressen, zie .env-template`);
    return w;
}

function alsSameSite(waarde: string | undefined): 'lax' | 'strict' | 'none' {
    const w = tekst(waarde)?.toLowerCase();
    return (w === 'strict' || w === 'none') ? w : 'lax';
}

function alsBoolean(waarde: string | undefined, standaard: boolean): boolean {
    const w = tekst(waarde)?.toLowerCase();
    if (w === undefined)
        return standaard;
    return w === 'true' || w === '1' || w === 'ja';
}

// komma gescheiden lijst, bv. "AuditService, LoginService"
function alsLijst(waarde: string | undefined): string[] {
    return (tekst(waarde) ?? '').split(',').map((w) => w.trim()).filter((w) => w.length > 0);
}
