-- AVATAR bevat voortaan alleen de bestandsnaam van een geuploade avatar; Helios.js maakt de URL per request uit het
-- adres waarop het aangeroepen wordt (src/core/helpers/AvatarUrl.ts). Eerdere uploads hebben een vaste URL, met de
-- host en submap van dat moment (bijv. https://helios.gezc.org/avatars//piet-20230101120000.jpg of
-- http://mijn.gezc.org/helios//avatars/piet-20240101120000.jpg). Die URL's werken niet meer zodra de host of de
-- submap verandert. Hier worden ze omgezet naar alleen de bestandsnaam.
--
-- Alleen URL's met het pad /avatars/<bestand> (de map die Helios.js serveert, ook met dubbele slashes) en een
-- bestandsnaam met gewone tekens. Externe foto's, zoals https://forum.gezc.org/avatars_gezc/..., blijven ongewijzigd.
--
-- LET OP: de bestanden moeten in AVATAR_DIR van Helios.js staan, anders laadt de foto niet meer. Controleer vooraf
-- welke bestanden ontbreken, bijv. in de container van Helios.js:
--   SELECT DISTINCT SUBSTRING_INDEX(AVATAR, '/', -1) FROM ref_leden
--   WHERE AVATAR REGEXP '^https?://[^/?#]+(/[^/?#]*)*/avatars/+[A-Za-z0-9._@-]+$';
-- en vergelijk die lijst met ls $AVATAR_DIR.
--
-- LAATSTE_AANPASSING wordt bijgewerkt, zodat de koppelingen (helios-sync) de nieuwe waarde oppikken.
UPDATE `ref_leden`
SET `AVATAR` = SUBSTRING_INDEX(`AVATAR`, '/', -1),
    `LAATSTE_AANPASSING` = NOW(3)
WHERE `AVATAR` REGEXP '^https?://[^/?#]+(/[^/?#]*)*/avatars/+[A-Za-z0-9._@-]+$';
