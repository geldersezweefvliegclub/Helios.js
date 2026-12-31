import {createHash, createPublicKey, generateKeyPairSync, KeyObject, verify} from 'crypto';

// Inloggen van een systeem account (koppeling) zonder wachtwoord: de koppeling ondertekent met zijn privésleutel een
// kortlevende verklaring (JWT, RFC 7523) en ruilt die bij Login/Systeem in voor een access token. Helios.js kent alleen
// de publieke sleutel. Het algoritme ligt vast (Ed25519), de "alg" uit de verklaring bepaalt dus nooit de controle.
//
//    header  {"alg": "EdDSA", "typ": "JWT", "kid": <sleutelId van de publieke sleutel>}
//    claims  {"iss": <inlognaam>, "sub": <inlognaam>, "aud": "helios", "iat": <nu>, "exp": <nu + 60>, "jti": <uuid>}

export const VERKLARING_AUDIENCE = 'helios';
export const VERKLARING_MAX_SEC = 60;        // een verklaring mag hooguit zo lang geldig zijn
export const KLOK_MARGE_SEC = 30;            // toegestaan verschil tussen de klok van de koppeling en die van Helios.js

const MAX_JTI_LENGTE = 100;

export interface VerklaringClaims {
   inlognaam: string;
   jti: string;
   verlooptOp: number;        // tijdstip (ms) waarna de verklaring in ieder geval geweigerd wordt
}

// kenmerk (kid) van een publieke sleutel: sha256 van de SPKI DER. De koppeling berekent hetzelfde uit zijn privésleutel
export function sleutelId(publiekeSleutel: KeyObject): string {
   return createHash('sha256').update(publiekeSleutel.export({type: 'spki', format: 'der'})).digest('hex');
}

export function maakSleutelpaar(): {prive: string, publiek: string} {
   const {privateKey, publicKey} = generateKeyPairSync('ed25519');
   return {
      prive: privateKey.export({type: 'pkcs8', format: 'pem'}).toString(),
      publiek: publicKey.export({type: 'spki', format: 'pem'}).toString(),
   };
}

// Publieke sleutel uit PEM. createPublicKey accepteert ook een privésleutel; die hoort hier niet en wordt geweigerd
export function leesPubliekeSleutel(pem: string): KeyObject {
   if (pem.includes('PRIVATE KEY'))
      throw new Error('Dit is een privésleutel, geef de publieke sleutel op');
   if (!pem.trim())
      throw new Error('Geen publieke sleutel ontvangen: de invoer is leeg. Gebruik docker exec -i en controleer of het bestand niet leeg is');
   let sleutel: KeyObject;
   try
   {
      sleutel = createPublicKey(pem);
   }
   catch     // de melding van OpenSSL (DECODER routines::unsupported) zegt de gebruiker niets
   {
      throw new Error('Dit is geen geldige publieke sleutel in PEM formaat (-----BEGIN PUBLIC KEY-----, met de regeleinden)');
   }
   if (sleutel.asymmetricKeyType !== 'ed25519')
      throw new Error(`Alleen Ed25519 sleutels worden ondersteund, niet ${sleutel.asymmetricKeyType}`);
   return sleutel;
}

// Het kenmerk van de sleutel uit de (nog niet gecontroleerde) header, om de publieke sleutel op te zoeken
export function leesKid(verklaring: string): string {
   const kop = leesDeel(verklaring.split('.')[0]);
   if (kop.alg !== 'EdDSA' || typeof kop.kid !== 'string')
      throw new Error('header zonder EdDSA of kid');
   return kop.kid;
}

// Controleer de handtekening en daarna de claims. Gooit een Error met de reden, die is alleen voor de log
export function controleerVerklaring(verklaring: string, publiekeSleutel: KeyObject, nuMs = Date.now()): VerklaringClaims {
   const delen = verklaring.split('.');
   if (delen.length !== 3)
      throw new Error('geen JWT');

   const [kop, inhoud, handtekening] = delen;
   if (!verify(null, Buffer.from(`${kop}.${inhoud}`), publiekeSleutel, Buffer.from(handtekening, 'base64url')))
      throw new Error('handtekening klopt niet');

   const {iss, sub, aud, iat, exp, jti} = leesDeel(inhoud);
   if (typeof sub !== 'string' || !sub || iss !== sub)
      throw new Error('iss of sub klopt niet');
   if (aud !== VERKLARING_AUDIENCE)
      throw new Error('aud klopt niet');
   if (typeof jti !== 'string' || !jti || jti.length > MAX_JTI_LENGTE)
      throw new Error('jti ontbreekt');
   if (!Number.isFinite(iat) || !Number.isFinite(exp))
      throw new Error('iat of exp ontbreekt');

   const uitgegeven = iat as number;
   const verloopt = exp as number;
   const nu = nuMs / 1000;
   if (verloopt <= uitgegeven || verloopt - uitgegeven > VERKLARING_MAX_SEC)
      throw new Error(`mag hooguit ${VERKLARING_MAX_SEC} seconden geldig zijn`);
   if (uitgegeven > nu + KLOK_MARGE_SEC)
      throw new Error('uitgegeven in de toekomst, controleer de klok van de koppeling');
   if (verloopt <= nu - KLOK_MARGE_SEC)
      throw new Error('verlopen, controleer de klok van de koppeling');

   return {inlognaam: sub, jti, verlooptOp: (verloopt + KLOK_MARGE_SEC) * 1000};
}

function leesDeel(deel: string): Record<string, unknown> {
   const waarde: unknown = JSON.parse(Buffer.from(deel ?? '', 'base64url').toString());
   if (typeof waarde !== 'object' || waarde === null)
      throw new Error('geen JSON object');
   return waarde as Record<string, unknown>;
}
