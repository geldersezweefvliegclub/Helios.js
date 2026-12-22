-- Transacties/BetwisteDagen geeft de vliegdagen in een jaar waarop betwiste transacties staan. Pegasus toont daarmee
-- een badge bij het menu Transacties. Dat menu zien de beheerder (heeft altijd toegang) en de DDWV beheerder (2707).
-- Een bestaande, verwijderde regel wordt weer actief
INSERT IGNORE INTO `ref_permissie` (`ROL_ID`, `ENDPOINT`, `VERWIJDERD`, `LAATSTE_AANPASSING`)
VALUES
    (2707, 'Transacties.BetwisteDagen', 0, NOW(3))
ON DUPLICATE KEY UPDATE `VERWIJDERD` = 0, `LAATSTE_AANPASSING` = NOW(3);
