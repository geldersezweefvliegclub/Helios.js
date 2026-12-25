-- Lidtype Starttoren (614): het account waarmee de pc in de starttoren in Pegasus inlogt. Dat had het lidtype Systeem
-- account (613), maar een systeem account kan niet meer met een wachtwoord inloggen (20261225120000_systeem_sleutels).
-- Het lidtype geeft vanzelf de rechten van de rol Starttoren (2711) en die van Iedereen, zie PermissieService. Er zijn
-- dus geen eigen regels voor 614 in ref_permissie. Anders dan een systeem account valt het onder de controles op de
-- gegevens: starts en aanmeldingen alleen van vandaag.
--
-- Deze migratie staat met opzet voor 20261225120000: die verwijdert de sessies van lidtype 613, zo blijft de
-- starttoren ingelogd.

-- IGNORE: in een nieuwe, lege database bestaat typegroep 6 nog niet (die komt uit de testdata, met dit type erin)
INSERT IGNORE INTO `ref_types` (`ID`, `GROEP`, `CODE`, `EXT_REF`, `OMSCHRIJVING`, `SORTEER_VOLGORDE`, `READ_ONLY`, `BEDRAG`, `EENHEDEN`, `VERWIJDERD`, `LAATSTE_AANPASSING`)
VALUES (614, 6, NULL, NULL, 'Starttoren', 18, 0, NULL, NULL, 0, NOW(3));

-- systeem accounts met de rol Starttoren omzetten; de JOIN voorkomt dat dat gebeurt als 614 al een ander type was
UPDATE `ref_leden` l
JOIN `ref_types` t ON t.`ID` = 614 AND t.`GROEP` = 6 AND t.`OMSCHRIJVING` = 'Starttoren'
SET l.`LIDTYPE_ID` = 614, l.`LAATSTE_AANPASSING` = NOW(3)
WHERE l.`LIDTYPE_ID` = 613 AND (l.`STARTTOREN` = 1 OR FIND_IN_SET('2711', l.`ROLLEN_ID`) > 0);
