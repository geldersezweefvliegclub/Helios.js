import {ArgumentsHost, Logger} from '@nestjs/common';
import {logbestandWaarschuwing, logFailedRequest, maakLogFilter, maakNaamFilter, seqNiveau} from './LogHelper';

describe('logFailedRequest', () =>
{
   const host = {switchToHttp: () => ({getRequest: () => ({method: 'GET', originalUrl: '/Leden/GetObjects', ip: '203.0.113.7'})})} as unknown as ArgumentsHost;
   const maakLogger = () => ({warn: jest.fn(), verbose: jest.fn()}) as unknown as Logger & {warn: jest.Mock, verbose: jest.Mock};

   it('logt 304 (data ongewijzigd) niet als warning, maar als verbose', () =>
   {
      const logger = maakLogger();
      logFailedRequest(logger, host, 304, 'Data is ongewijzigd');
      expect(logger.warn).not.toHaveBeenCalled();
      expect(logger.verbose).toHaveBeenCalledWith('GET /Leden/GetObjects => 304 Data is ongewijzigd');
   });

   it('logt bij 429 ook het IP adres', () =>
   {
      const logger = maakLogger();
      logFailedRequest(logger, host, 429, 'Te veel mislukte inlogpogingen');
      expect(logger.warn).toHaveBeenCalledWith('GET /Leden/GetObjects => 429 Te veel mislukte inlogpogingen (IP 203.0.113.7)');
   });

   it('logt een fout (4xx/5xx) als warning', () =>
   {
      const logger = maakLogger();
      logFailedRequest(logger, host, 401, 'Geen toegang');
      expect(logger.warn).toHaveBeenCalledWith('GET /Leden/GetObjects => 401 Geen toegang');
      expect(logger.verbose).not.toHaveBeenCalled();
   });
});

describe('maakLogFilter (IGNORE_LOGGING)', () =>
{
   it('laat alles door als IGNORE_LOGGING leeg of niet gezet is', () =>
   {
      expect(maakLogFilter(undefined)('AgendaService.GetObjects({})')).toBe(false);
      expect(maakLogFilter('  ')('AgendaService.GetObjects({})')).toBe(false);
   });

   it('Class.method matcht precies die functie, bij binnenkomst en bij het verlaten', () =>
   {
      const genegeerd = maakLogFilter('CompetentiesService.GetObjects');
      expect(genegeerd('CompetentiesService.GetObjects({"MAX":10})')).toBe(true);
      expect(genegeerd('CompetentiesService.GetObjects() => [...]')).toBe(true);
      expect(genegeerd('CompetentiesService.GetObject({"ID":1})')).toBe(false);
      expect(genegeerd('CompetentiesService.GetObjectsBoom({})')).toBe(false);
      expect(genegeerd('LedenService.GetObjects({})')).toBe(false);
   });

   it('Class zonder punt matcht elke functie van die class', () =>
   {
      const genegeerd = maakLogFilter('LedenService');
      expect(genegeerd('LedenService.GetObjects({})')).toBe(true);
      expect(genegeerd('LedenService.UpdateObject({})')).toBe(true);
      expect(genegeerd('LedenServiceExtra.GetObjects({})')).toBe(false);
      expect(genegeerd('LedenController.GetObjects({})')).toBe(false);
   });

   it('*.GetObjects matcht GetObjects van elke class, maar niet GetObject', () =>
   {
      const genegeerd = maakLogFilter('*.GetObjects');
      expect(genegeerd('AgendaService.GetObjects({})')).toBe(true);
      expect(genegeerd('TypesController.GetObjects() => {...}')).toBe(true);
      expect(genegeerd('AgendaService.GetObject({"ID":1})')).toBe(false);
      expect(genegeerd('AgendaService.UpdateObject({})')).toBe(false);
   });

   it('* werkt ook in een class- of functienaam', () =>
   {
      expect(maakLogFilter('Leden*')('LedenController.UpdateObject({})')).toBe(true);
      expect(maakLogFilter('Leden*')('AgendaService.GetObjects({})')).toBe(false);
      expect(maakLogFilter('*Service.Get*')('TypesService.GetObject({})')).toBe(true);
      expect(maakLogFilter('*Service.Get*')('TypesController.GetObject({})')).toBe(false);
   });

   it('combineert meerdere entries en negeert spaties', () =>
   {
      const genegeerd = maakLogFilter(' *.GetObjects , ProgressieController.ProgressieBoom ');
      expect(genegeerd('StartlijstService.GetObjects({})')).toBe(true);
      expect(genegeerd('ProgressieController.ProgressieBoom({})')).toBe(true);
      expect(genegeerd('ProgressieController.GetObject({})')).toBe(false);
   });

   it('matcht alleen aan het begin van de logregel', () =>
   {
      expect(maakLogFilter('*.GetObjects')('Fout in AgendaService.GetObjects()')).toBe(false);
   });
});

describe('maakNaamFilter (LOGGING_EXCLUDE_AUDIT)', () =>
{
   it('sluit niets uit bij een lege lijst', () =>
   {
      expect(maakNaamFilter([])('AgendaService')).toBe(false);
      expect(maakNaamFilter(['', '  '])('AgendaService')).toBe(false);
   });

   it('matcht een exacte naam, hoofdlettergevoelig en volledig', () =>
   {
      const uitgesloten = maakNaamFilter(['TracksService']);
      expect(uitgesloten('TracksService')).toBe(true);
      expect(uitgesloten('tracksservice')).toBe(false);
      expect(uitgesloten('TracksServiceExtra')).toBe(false);
   });

   it('* staat voor een willekeurig stuk van de naam', () =>
   {
      const uitgesloten = maakNaamFilter(['Aanwezig*', ' *Groepen* ']);
      expect(uitgesloten('AanwezigLedenService')).toBe(true);
      expect(uitgesloten('AanwezigVliegtuigenService')).toBe(true);
      expect(uitgesloten('TypesGroepenService')).toBe(true);
      expect(uitgesloten('AgendaService')).toBe(false);
   });

   it('* alleen sluit alles uit', () =>
   {
      expect(maakNaamFilter(['*'])('LedenService')).toBe(true);
   });
});

describe('seqNiveau', () =>
{
   it.each([['error', 'error'], ['warn', 'warn'], ['info', 'info'], ['verbose', 'info'], ['debug', 'info'], ['silly', 'info'], [undefined, 'info']])(
      'LOGGER_LEVEL %s geeft %s', (niveau, verwacht) => expect(seqNiveau(niveau)).toBe(verwacht));
});

describe('logbestandWaarschuwing', () =>
{
   it.each([[undefined, 'verbose'], ['', 'verbose'], [undefined, 'debug'], ['', 'debug']])(
      'LOGGER_FILE_DIR %p met niveau %s geeft een waarschuwing', (dir, niveau) => expect(logbestandWaarschuwing(dir, niveau)).toContain(`LOGGER_FILE_LEVEL is ${niveau}`));

   it.each([['./log/', 'debug'], ['./log/', 'verbose'], ['', 'info'], ['', ''], [undefined, undefined]])(
      'LOGGER_FILE_DIR %p met niveau %s geeft geen waarschuwing', (dir, niveau) => expect(logbestandWaarschuwing(dir, niveau)).toBeNull());
});
