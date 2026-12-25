import {RefLid} from '@prisma/client';
import {maakPermissieService} from './permissie.service.testhelper';
import {Rol} from '../../core/enums/Rol';
import {LidType} from '../../core/enums/LidType';

const maakLid = (velden: Partial<RefLid> = {}): RefLid => ({ID: 1, NAAM: 'Test', LIDTYPE_ID: LidType.Lid, ROLLEN_ID: null, ...velden} as RefLid);

describe('lidtype Starttoren', () =>
{
   const toren = maakLid({LIDTYPE_ID: LidType.Starttoren});
   const permissies = [
      {ROL_ID: Rol.Starttoren, ENDPOINT: 'Daginfo.UpdateObject'},
      {ROL_ID: Rol.Iedereen, ENDPOINT: 'Startlijst.AddObject'},
      {ROL_ID: LidType.SysteemAccount, ENDPOINT: 'Rooster.UpdateObject'},
   ];

   it('is starttoren, ook zonder de rol, maar geen clubvlieger, systeem account of beheerrol', async () =>
   {
      const {service} = await maakPermissieService();
      expect(service.isStarttoren(toren)).toBe(true);
      expect(service.isClubVlieger(toren)).toBe(false);
      expect(service.isSysteemAccount(toren)).toBe(false);
      expect(service.heeftBeheerRol(toren)).toBe(false);
   });

   it('heeft de rechten van de rol Starttoren en Iedereen, niet die van een systeem account', async () =>
   {
      const {service} = await maakPermissieService(permissies);
      expect(() => service.heeftToegang(toren, 'Daginfo.UpdateObject')).not.toThrow();
      expect(() => service.heeftToegang(toren, 'Startlijst.AddObject')).not.toThrow();
      expect(() => service.heeftToegang(toren, 'Rooster.UpdateObject')).toThrow();
      expect(() => service.heeftToegang(maakLid(), 'Daginfo.UpdateObject')).toThrow();
   });

   it('valt onder de controles op de gegevens', async () =>
   {
      const {service} = await maakPermissieService();
      expect(service.heeftOnbeperkteDataToegang(toren)).toBe(false);
   });

   it('een nieuw wachtwoord is minimaal 12 tekens', async () =>
   {
      const {service} = await maakPermissieService();
      expect(service.minimaleWachtwoordLengte(toren)).toBe(12);
   });
});
