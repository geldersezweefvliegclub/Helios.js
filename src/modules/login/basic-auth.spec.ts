import {readdirSync, readFileSync} from 'fs';
import {join, relative} from 'path';

// Basic authentication stuurt bij ieder verzoek het wachtwoord mee en slaat het access token over. Daarom mag alleen
// GET Login/Login het gebruiken; ieder ander endpoint vraagt een access token (AuthGuard('jwt'))
const SRC = join(__dirname, '..', '..');

const bestanden = readdirSync(SRC, {recursive: true, encoding: 'utf8'})
   .filter(f => f.endsWith('.ts') && !f.endsWith('.spec.ts'))
   .map(f => ({naam: relative(SRC, join(SRC, f)), inhoud: readFileSync(join(SRC, f), 'utf8')}));

const metTekst = (patroon: RegExp) => bestanden.filter(b => patroon.test(b.inhoud)).map(b => b.naam).sort();

describe('Basic authentication', () => {
   it('wordt alleen door de login module gebruikt', () => {
      expect(metTekst(/['"`]basic-auth['"`]/)).toEqual([
         'modules/login/login.controller.ts',
         'modules/login/strategies/auth-basic.strategy.ts',
      ]);
      expect(metTekst(/ApiBasicAuth\b/)).toEqual(['modules/login/login.controller.ts']);
   });

   it('staat in de login controller alleen op GET Login/Login', () => {
      const controller = bestanden.find(b => b.naam === 'modules/login/login.controller.ts')!.inhoud;
      expect(controller.match(/AuthGuard\('basic-auth'\)/g)).toHaveLength(1);
      expect(controller).toMatch(/@Get\('Login'\)(?:\n\s*@.*)*\n\s*@UseGuards\(AuthGuard\('basic-auth'\)\)\n\s*async loginGet\(/);
   });
});
