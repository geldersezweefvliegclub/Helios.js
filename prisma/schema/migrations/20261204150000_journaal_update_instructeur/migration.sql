-- Journaal.UpdateObject (een melding aanpassen) mag ook de instructeur (2702), naast CIMT en technicus.
-- Verwijderen en herstellen blijven voor technicus en beheerder (DeleteObject) en de beheerder (RestoreObject).
INSERT IGNORE INTO `ref_permissie` (`ROL_ID`, `ENDPOINT`, `VERWIJDERD`, `LAATSTE_AANPASSING`)
VALUES (2702, 'Journaal.UpdateObject', 0, NOW(3));
