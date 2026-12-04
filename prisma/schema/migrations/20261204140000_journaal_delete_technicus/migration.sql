-- Journaal.DeleteObject (een melding verwijderen) is voor de technicus (2709), niet voor de CIMT (2701).
-- De beheerder mag het altijd.
DELETE FROM `ref_permissie` WHERE `ROL_ID` = 2701 AND `ENDPOINT` = 'Journaal.DeleteObject';

INSERT IGNORE INTO `ref_permissie` (`ROL_ID`, `ENDPOINT`, `VERWIJDERD`, `LAATSTE_AANPASSING`)
VALUES (2709, 'Journaal.DeleteObject', 0, NOW(3));
