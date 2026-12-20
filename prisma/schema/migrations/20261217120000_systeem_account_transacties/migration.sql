-- helios_ddwv maakt iedere avond om 23:45 de DDWV transacties van die dag aan: eerst kijken of de vliegdag al geboekt
-- is (Transacties/GetObjects?VLIEGDAG=), daarna iedere transactie opslaan (POST Transacties/SaveObject). Het account
-- van helios_ddwv heeft het lidtype Systeem account (613); welke endpoints een systeem account mag aanroepen bepaalt
-- ref_permissie (zie 20261210120000_systeem_account). De controles op de data beperken een systeem account niet.
--
-- Een bestaande, verwijderde regel wordt weer actief. IGNORE: in een nieuwe, lege database bestaat lidtype 613 nog
-- niet (die komt uit de testdata); de foreign key slaat de regels dan over, net als in 20261210120000
INSERT IGNORE INTO `ref_permissie` (`ROL_ID`, `ENDPOINT`, `VERWIJDERD`, `LAATSTE_AANPASSING`)
VALUES
    -- helios_ddwv: DDWV transacties van de vliegdag
    (613, 'Transacties.GetObjects', 0, NOW(3)),
    (613, 'Transacties.AddObject', 0, NOW(3))
ON DUPLICATE KEY UPDATE `VERWIJDERD` = 0, `LAATSTE_AANPASSING` = NOW(3);
