-- Leden.UploadAvatar riep geen heeftToegang aan. Nu wel, dus het endpoint moet in ref_permissie staan. Iedereen
-- (2750), net als Leden.UpdateObject: een lid mag zijn eigen avatar uploaden, heeftDataToegangUploadAvatar beperkt
-- een ander lid tot de beheerder en de beheerder DDWV.
INSERT IGNORE INTO `ref_permissie` (`ROL_ID`, `ENDPOINT`, `VERWIJDERD`, `LAATSTE_AANPASSING`)
VALUES (2750, 'Leden.UploadAvatar', 0, NOW(3));
