import {createParamDecorator, ExecutionContext} from '@nestjs/common';
import {Request} from 'express';

// De database bewaart van een geuploade avatar alleen de bestandsnaam (bijv. "<GUID>-20261212151230.png"). De URL
// wordt pas in het antwoord gemaakt, uit het adres waarop Helios.js aangeroepen is. Zo blijft de URL werken als
// Helios.js rechtstreeks, achter een proxy of in een submap bereikbaar is, en als dat later verandert.
// AVATAR waarden met een volledige URL (eerdere uploads, of een externe foto) worden ongewijzigd doorgegeven.

const AVATAR_PAD = '/avatars/';                  // waar de avatars geserveerd worden, zie ServeStaticModule in app.module.ts

// Het adres waarop Helios.js voor dit request bereikbaar is, zonder / aan het eind, bijv. https://mijn.gezc.org/helios.
// Protocol (X-Forwarded-Proto), host (X-Forwarded-Host) en submap (X-Forwarded-Prefix) van een proxy tellen alleen
// mee als de proxy vertrouwd wordt (TRUST_PROXY), anders kan een client ze vervalsen
export function baseUrl(request: Request): string
{
   const vertrouwd = request.app.get('trust proxy fn')?.(request.socket.remoteAddress, 0) === true;
   const doorgestuurd = vertrouwd ? eerste(request.get('X-Forwarded-Host')) : '';
   const host = /^[A-Za-z0-9.:[\]-]+$/.test(doorgestuurd) ? doorgestuurd : request.get('host');
   const prefix = vertrouwd ? submap(request.get('X-Forwarded-Prefix')) : '';
   return `${request.protocol}://${host}${prefix}`;
}

// @BaseUrl() in een controller methode: baseUrl() van het huidige request
export const BaseUrl = createParamDecorator(
   (_data: unknown, context: ExecutionContext): string => baseUrl(context.switchToHttp().getRequest<Request>()));

// AVATAR uit de database naar de URL voor de client: een bestandsnaam wordt <baseUrl>/avatars/<bestandsnaam>, een
// volledige URL en een lege waarde blijven ongewijzigd
export function avatarUrl(avatar: string | null | undefined, basis: string): string | null | undefined
{
   if (!avatar || avatar.includes('/'))
      return avatar;
   return `${basis}${AVATAR_PAD}${encodeURIComponent(avatar)}`;
}

// AVATAR van de client naar de database: de URL die avatarUrl() voor dit adres maakt wordt weer de bestandsnaam, zodat
// een lid dat ongewijzigd terug wordt gestuurd (bijv. door de editor van Pegasus) geen vaste URL in de database zet.
// Iedere andere waarde blijft ongewijzigd
export function avatarBestandsnaam(avatar: string | null | undefined, basis: string): string | null | undefined
{
   const begin = `${basis}${AVATAR_PAD}`;
   if (!avatar || !avatar.startsWith(begin))
      return avatar;
   let bestandsnaam: string;
   try {
      bestandsnaam = decodeURIComponent(avatar.slice(begin.length));
   }
   catch {
      return avatar;                               // ongeldige %-codering: niet onze URL
   }
   return bestandsnaam && !bestandsnaam.includes('/') ? bestandsnaam : avatar;
}

// X-Forwarded-Prefix naar een submap als "/helios": alleen gewone tekens, met / ervoor en niet erachter
function submap(header: string | undefined): string
{
   const waarde = eerste(header).replace(/\/+$/, '');
   if (!waarde || !/^[A-Za-z0-9/_.~-]+$/.test(waarde))
      return '';
   return waarde.startsWith('/') ? waarde : `/${waarde}`;
}

// de eerste waarde van een X-Forwarded-* header: na meerdere proxies staan er meer, gescheiden door komma's
function eerste(header: string | undefined): string
{
   return (header ?? '').split(',')[0].trim();
}
