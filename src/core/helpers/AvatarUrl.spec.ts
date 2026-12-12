import {Request} from 'express';
import {avatarBestandsnaam, avatarUrl, baseUrl} from './AvatarUrl';

// request zoals Express hem geeft; de proxy (10.0.0.2) is vertrouwd als TRUST_PROXY gezet is
function maakRequest(opties: {protocol?: string, host: string, van?: string, headers?: Record<string, string>, trustProxy?: boolean}): Request
{
   const headers: Record<string, string> = {host: opties.host, ...opties.headers};
   return {
      protocol: opties.protocol ?? 'http',
      socket: {remoteAddress: opties.van ?? '10.0.0.2'},
      get: (naam: string) => headers[naam.toLowerCase()] ?? headers[naam],
      app: {get: (instelling: string) => instelling === 'trust proxy fn'
            ? (adres: string) => opties.trustProxy === true && adres === '10.0.0.2'
            : undefined},
   } as unknown as Request;
}

describe('AvatarUrl', () =>
{
   it('baseUrl: rechtstreeks benaderd, protocol en host van het request', () =>
   {
      expect(baseUrl(maakRequest({host: 'localhost:3000'}))).toBe('http://localhost:3000');
   });

   it('baseUrl: achter een vertrouwde proxy in een submap, met X-Forwarded-Prefix', () =>
   {
      const request = maakRequest({protocol: 'https', host: 'mijn.gezc.org', trustProxy: true, headers: {'X-Forwarded-Prefix': '/helios/'}});
      expect(baseUrl(request)).toBe('https://mijn.gezc.org/helios');
   });

   it('baseUrl: een proxy die de Host header herschrijft geeft de host in X-Forwarded-Host', () =>
   {
      const request = maakRequest({host: 'helios:3000', trustProxy: true, headers: {'X-Forwarded-Host': 'mijn.gezc.org'}});
      expect(baseUrl(request)).toBe('http://mijn.gezc.org');
      expect(baseUrl(maakRequest({host: 'helios:3000', headers: {'X-Forwarded-Host': 'mijn.gezc.org'}}))).toBe('http://helios:3000');
      expect(baseUrl(maakRequest({host: 'helios:3000', trustProxy: true, headers: {'X-Forwarded-Host': 'evil.org/"><x'}}))).toBe('http://helios:3000');
   });

   it('baseUrl: X-Forwarded-Prefix van een niet vertrouwde client, of met vreemde tekens, telt niet mee', () =>
   {
      expect(baseUrl(maakRequest({host: 'mijn.gezc.org', headers: {'X-Forwarded-Prefix': '/helios'}}))).toBe('http://mijn.gezc.org');
      expect(baseUrl(maakRequest({host: 'mijn.gezc.org', trustProxy: true, van: '203.0.113.7', headers: {'X-Forwarded-Prefix': '/helios'}}))).toBe('http://mijn.gezc.org');
      expect(baseUrl(maakRequest({host: 'mijn.gezc.org', trustProxy: true, headers: {'X-Forwarded-Prefix': '/"><script>'}}))).toBe('http://mijn.gezc.org');
   });

   it('avatarUrl: bestandsnaam wordt een URL, een volledige URL en leeg blijven ongewijzigd', () =>
   {
      expect(avatarUrl('abc-20261212151230.png', 'https://mijn.gezc.org/helios')).toBe('https://mijn.gezc.org/helios/avatars/abc-20261212151230.png');
      expect(avatarUrl('https://oud.gezc.org/avatars/piet-2020.jpg', 'https://mijn.gezc.org/helios')).toBe('https://oud.gezc.org/avatars/piet-2020.jpg');
      expect(avatarUrl(null, 'https://mijn.gezc.org')).toBeNull();
      expect(avatarUrl('', 'https://mijn.gezc.org')).toBe('');
   });

   it('avatarBestandsnaam: de eigen URL wordt weer de bestandsnaam, een andere URL niet', () =>
   {
      const basis = 'https://mijn.gezc.org/helios';
      expect(avatarBestandsnaam(avatarUrl('abc-1.png', basis), basis)).toBe('abc-1.png');
      expect(avatarBestandsnaam('https://oud.gezc.org/avatars/piet-2020.jpg', basis)).toBe('https://oud.gezc.org/avatars/piet-2020.jpg');
      expect(avatarBestandsnaam(`${basis}/avatars/sub/map.png`, basis)).toBe(`${basis}/avatars/sub/map.png`);
      expect(avatarBestandsnaam(null, basis)).toBeNull();
      expect(avatarBestandsnaam(`${basis}/avatars/%E0%A4%A.png`, basis)).toBe(`${basis}/avatars/%E0%A4%A.png`);
   });
});
