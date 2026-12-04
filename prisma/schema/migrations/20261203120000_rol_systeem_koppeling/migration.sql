welke -- Rol voor accounts van koppelingen met andere systemen (helios-sync, Flarm.js e.d.) die Helios.js rechtstreeks
-- gebruiken. Zie Rol.SysteemKoppeling: via ref_permissie krijgt de rol alleen de endpoints die de koppeling nodig
-- heeft, en het wachtwoord moet extra sterk zijn. READ_ONLY omdat de source code naar deze rol verwijst.
INSERT IGNORE INTO `ref_types` (`ID`, `GROEP`, `CODE`, `EXT_REF`, `OMSCHRIJVING`, `SORTEER_VOLGORDE`, `READ_ONLY`, `BEDRAG`, `EENHEDEN`, `VERWIJDERD`, `LAATSTE_AANPASSING`)
VALUES (2714, 27, NULL, NULL, 'Systeem koppeling', 14, 1, NULL, NULL, 0, NOW(3));
