-- Systeem account en systeem koppeling zijn hetzelfde: het account van een koppeling (helios-sync, helios2email,
-- helios2chat, Flarm.js, helios_ddwv, gsheet2helios) heeft het lidtype Systeem account (613). De rol Systeem koppeling
-- (2714) vervalt. Welke endpoints een systeem account mag aanroepen bepaalt ref_permissie (lidtype 613, heeftToegang
-- telt het lidtype mee als rol). Een systeem account krijgt de impliciete rol Iedereen (2750) niet: het heeft alleen
-- de regels voor lidtype 613, en die zijn precies de endpoints die de koppelingen aanroepen. De controles op de data
-- (heeftDataToegang) beperken een systeem account niet, net als de beheerder
-- (PermissieService.heeftOnbeperkteDataToegang). Een extra rol (DDWV Beheerder, Instructeur, ...) is dus niet nodig.
--
-- LET OP: een account met de rol 2714 maar een ander lidtype dan 613 verliest hierdoor zijn rechten. Zo'n account
-- wordt hier bewust niet omgezet; controleer vooraf met
--   SELECT ID, NAAM, INLOGNAAM, LIDTYPE_ID, ROLLEN_ID FROM ref_leden
--   WHERE FIND_IN_SET('2714', ROLLEN_ID) > 0 AND (LIDTYPE_ID IS NULL OR LIDTYPE_ID <> 613);

-- 1. bestaande regels voor rol 2714 overzetten naar lidtype 613. Een bestaande regel voor 613 blijft staan (geen
--    dubbelen), maar wordt weer actief als de regel voor 2714 actief was
UPDATE `ref_permissie` l
JOIN `ref_permissie` r ON r.`ENDPOINT` = l.`ENDPOINT` AND r.`ROL_ID` = 2714 AND r.`VERWIJDERD` = 0
SET l.`VERWIJDERD` = 0, l.`LAATSTE_AANPASSING` = NOW(3)
WHERE l.`ROL_ID` = 613 AND l.`VERWIJDERD` = 1;

INSERT IGNORE INTO `ref_permissie` (`ROL_ID`, `ENDPOINT`, `VERWIJDERD`, `LAATSTE_AANPASSING`)
SELECT 613, `ENDPOINT`, `VERWIJDERD`, NOW(3)
FROM `ref_permissie`
WHERE `ROL_ID` = 2714;

DELETE FROM `ref_permissie` WHERE `ROL_ID` = 2714;

-- 2. alle endpoints die de koppelingen aanroepen (Login endpoints doen geen heeftToegang en hebben geen regel nodig).
--    Een bestaande, verwijderde regel wordt weer actief. IGNORE: in een nieuwe, lege database bestaat lidtype 613
--    nog niet (die komt uit de testdata); de foreign key slaat de regels dan over, net als in 20261015140000
INSERT IGNORE INTO `ref_permissie` (`ROL_ID`, `ENDPOINT`, `VERWIJDERD`, `LAATSTE_AANPASSING`)
VALUES
    -- Flarm.js
    (613, 'AanwezigVliegtuigen.Aanmelden', 0, NOW(3)),
    (613, 'AanwezigVliegtuigen.GetObjects', 0, NOW(3)),
    (613, 'Startlijst.GetObject', 0, NOW(3)),
    (613, 'Startlijst.UpdateObject', 0, NOW(3)),
    (613, 'Types.GetObjects', 0, NOW(3)),
    -- Flarm.js, helios2email, helios_ddwv
    (613, 'Daginfo.GetObjects', 0, NOW(3)),
    -- Flarm.js, helios2email
    (613, 'Startlijst.GetObjects', 0, NOW(3)),
    -- Flarm.js, helios-sync, helios2email
    (613, 'Vliegtuigen.GetObjects', 0, NOW(3)),
    -- helios-sync: Flarm-code en factuurnummer terugzetten
    (613, 'Vliegtuigen.UpdateObject', 0, NOW(3)),
    (613, 'Facturen.UpdateObject', 0, NOW(3)),
    (613, 'Transacties.UpdateObject', 0, NOW(3)),
    -- helios-sync, helios2email, helios_ddwv, gsheet2helios
    (613, 'Leden.GetObjects', 0, NOW(3)),
    -- helios2email
    (613, 'Audit.GetObjects', 0, NOW(3)),
    (613, 'DagRapporten.GetObjects', 0, NOW(3)),
    (613, 'Rooster.GetObject', 0, NOW(3)),
    (613, 'Startlijst.GetLogboek', 0, NOW(3)),
    (613, 'Startlijst.GetLogboekTotalen', 0, NOW(3)),
    -- helios2email, helios_ddwv
    (613, 'AanwezigLeden.GetObjects', 0, NOW(3)),
    (613, 'Diensten.GetObjects', 0, NOW(3)),
    (613, 'Rooster.GetObjects', 0, NOW(3)),
    -- helios2email, gsheet2helios
    (613, 'Progressie.GetObjects', 0, NOW(3)),
    -- helios2chat
    (613, 'Journaal.GetObjects', 0, NOW(3)),
    -- helios_ddwv: bij annuleren DDWV uitzetten, daginfo van morgen vastleggen
    (613, 'Rooster.UpdateObject', 0, NOW(3)),
    (613, 'Daginfo.AddObject', 0, NOW(3)),
    (613, 'Daginfo.UpdateObject', 0, NOW(3)),
    -- gsheet2helios: competentie zetten
    (613, 'Progressie.AddObject', 0, NOW(3))
ON DUPLICATE KEY UPDATE `VERWIJDERD` = 0, `LAATSTE_AANPASSING` = NOW(3);

-- 3. andere regels voor lidtype 613 gebruikt geen koppeling (bijv. Diensten.AddObject, UpdateObject en DeleteObject,
--    over van "alle lidtypes behalve DDWV"): als verwijderd markeren
UPDATE `ref_permissie` SET `VERWIJDERD` = 1, `LAATSTE_AANPASSING` = NOW(3)
WHERE `ROL_ID` = 613 AND `VERWIJDERD` = 0 AND `ENDPOINT` NOT IN (
    'AanwezigVliegtuigen.Aanmelden', 'AanwezigVliegtuigen.GetObjects', 'Startlijst.GetObject', 'Startlijst.UpdateObject',
    'Types.GetObjects', 'Daginfo.GetObjects', 'Startlijst.GetObjects', 'Vliegtuigen.GetObjects', 'Vliegtuigen.UpdateObject',
    'Facturen.UpdateObject', 'Transacties.UpdateObject', 'Leden.GetObjects', 'Audit.GetObjects', 'DagRapporten.GetObjects',
    'Rooster.GetObject', 'Startlijst.GetLogboek', 'Startlijst.GetLogboekTotalen', 'AanwezigLeden.GetObjects',
    'Diensten.GetObjects', 'Rooster.GetObjects', 'Progressie.GetObjects', 'Journaal.GetObjects', 'Rooster.UpdateObject',
    'Daginfo.AddObject', 'Daginfo.UpdateObject', 'Progressie.AddObject');

-- 4. rol 2714 uit ROLLEN_ID van de leden halen, zonder LAATSTE_AANPASSING te wijzigen
UPDATE `ref_leden` SET `ROLLEN_ID` = NULLIF(TRIM(BOTH ',' FROM REPLACE(CONCAT(',', `ROLLEN_ID`, ','), ',2714,', ',')), ''),
    `LAATSTE_AANPASSING` = `LAATSTE_AANPASSING`
WHERE FIND_IN_SET('2714', `ROLLEN_ID`) > 0;

-- 5. het type 2714 als verwijderd markeren (niet fysiek verwijderen, zoals bij types gebruikelijk is). Een verwijderd
--    type kan niet meer als rol in ROLLEN_ID of ref_permissie gebruikt worden (LedenService, PermissieService.controleerRol)
UPDATE `ref_types` SET `VERWIJDERD` = 1, `LAATSTE_AANPASSING` = NOW(3) WHERE `ID` = 2714;
