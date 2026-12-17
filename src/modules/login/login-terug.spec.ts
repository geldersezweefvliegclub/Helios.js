import {controleerTerug, terugMetFout, toegestaneOrigins} from './login-terug';

describe('Login terug-adres na inloggen met Google', () =>
{
   const pegasus = 'https://mijn.gezc.org';

   it('een pad is relatief aan PEGASUS_URL', () =>
   {
      expect(controleerTerug('/wrapped/index.html?login=callback', pegasus))
         .toBe('https://mijn.gezc.org/wrapped/index.html?login=callback');
   });

   it('een volledig adres op de origin van PEGASUS_URL is toegestaan', () =>
   {
      expect(controleerTerug('https://mijn.gezc.org/wrapped/', pegasus)).toBe('https://mijn.gezc.org/wrapped/');
   });

   it('een adres uit EXTRA_ORIGINS is toegestaan, ook met een poort', () =>
   {
      expect(controleerTerug('http://localhost:8126/?login=callback', 'http://localhost:4200', ['http://localhost:8126']))
         .toBe('http://localhost:8126/?login=callback');
   });

   it('een ander domein, ander protocol of andere poort wordt geweigerd (geen open redirect)', () =>
   {
      expect(controleerTerug('https://evil.example/', pegasus)).toBeNull();
      expect(controleerTerug('//evil.example/pad', pegasus)).toBeNull();
      expect(controleerTerug('https://mijn.gezc.org.evil.example/', pegasus)).toBeNull();
      expect(controleerTerug('http://mijn.gezc.org/', pegasus)).toBeNull();
      expect(controleerTerug('https://mijn.gezc.org:8443/', pegasus)).toBeNull();
      expect(controleerTerug('http://localhost:9999/', 'http://localhost:4200', ['http://localhost:8126'])).toBeNull();
   });

   it('javascript:, data: en adressen met inloggegevens worden geweigerd', () =>
   {
      expect(controleerTerug('javascript:alert(1)', pegasus)).toBeNull();
      expect(controleerTerug('data:text/html,hoi', pegasus)).toBeNull();
      expect(controleerTerug('https://iemand:geheim@mijn.gezc.org/', pegasus)).toBeNull();
   });

   it('leeg, geen tekst of veel te lang geeft null', () =>
   {
      expect(controleerTerug(undefined, pegasus)).toBeNull();
      expect(controleerTerug('', pegasus)).toBeNull();
      expect(controleerTerug(['/a', '/b'], pegasus)).toBeNull();
      expect(controleerTerug('/' + 'a'.repeat(2001), pegasus)).toBeNull();
   });

   it('toegestane origins: PEGASUS_URL plus EXTRA_ORIGINS, zonder pad, dubbelen of ongeldige waarden', () =>
   {
      expect(toegestaneOrigins('http://localhost:4200/', ['http://localhost:8126/', 'http://localhost:4200', 'geen url']))
         .toEqual(['http://localhost:4200', 'http://localhost:8126']);
   });

   it('een foutmelding gaat als ?fout= mee naar het terug-adres', () =>
   {
      expect(terugMetFout('https://mijn.gezc.org/wrapped/?login=callback', 'Geen clublid'))
         .toBe('https://mijn.gezc.org/wrapped/?login=callback&fout=Geen+clublid');
   });
});
