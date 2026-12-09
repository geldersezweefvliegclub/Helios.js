import {readFileSync} from 'fs';
import {join} from 'path';

// de zoekindex van de handleiding (handleiding/zoekindex.js) wordt gemaakt door handleiding/maak-zoekindex.cjs. Na een
// wijziging van de handleiding moet hij opnieuw gemaakt worden, anders vindt het zoekveld de nieuwe tekst niet
describe('handleiding zoekindex', () =>
{
   it('is bij: draai npm run handleiding:zoekindex na een wijziging van de handleiding', () =>
   {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const {maakIndex, UITVOER} = require(join(__dirname, '..', '..', 'handleiding', 'maak-zoekindex.cjs'));
      expect(readFileSync(UITVOER, 'utf8') === maakIndex()).toBe(true);
   });
});
