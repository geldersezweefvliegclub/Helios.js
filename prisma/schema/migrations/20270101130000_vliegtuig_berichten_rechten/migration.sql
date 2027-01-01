-- Rechten op VliegtuigBerichten: iedereen mag lezen, toevoegen en wijzigen mogen alleen een systeem account (613) en de
-- beheerder, verwijderen en herstellen alleen de beheerder (die mag altijd alles en heeft geen regel nodig).
-- Een systeem account heeft de rol Iedereen (2750) niet en heeft dus ook voor het lezen een eigen regel nodig.
INSERT INTO `ref_permissie` (`ROL_ID`, `ENDPOINT`, `VERWIJDERD`, `LAATSTE_AANPASSING`)
SELECT `ID`, 'VliegtuigBerichten.GetObject', 0, NOW(3) FROM `ref_types` WHERE `ID` = 613
ON DUPLICATE KEY UPDATE `VERWIJDERD` = 0, `LAATSTE_AANPASSING` = NOW(3);
