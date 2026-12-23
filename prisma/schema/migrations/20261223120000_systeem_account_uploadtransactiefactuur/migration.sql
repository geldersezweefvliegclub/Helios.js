-- helios_ddwv factureert iedere dag om 17:00 de DDWV transacties, vanaf 3 dagen na de transactie mail: per lid en
-- vliegdag POST Facturen/UploadTransactieFactuur, hetzelfde als de knop Uploaden in Pegasus. Het account van
-- helios_ddwv heeft het lidtype Systeem account (613), zie 20261210120000_systeem_account.
--
-- Een bestaande, verwijderde regel wordt weer actief. IGNORE: in een nieuwe, lege database bestaat lidtype 613 nog
-- niet (die komt uit de testdata); de foreign key slaat de regel dan over, net als in 20261210120000
INSERT IGNORE INTO `ref_permissie` (`ROL_ID`, `ENDPOINT`, `VERWIJDERD`, `LAATSTE_AANPASSING`)
VALUES
    (613, 'Facturen.UploadTransactieFactuur', 0, NOW(3))
ON DUPLICATE KEY UPDATE `VERWIJDERD` = 0, `LAATSTE_AANPASSING` = NOW(3);
