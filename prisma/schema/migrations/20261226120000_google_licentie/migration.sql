-- GOOGLE_LICENTIE: krijgt het Google account van dit lid een Google Workspace licentie? Voor leden (600 - 605) altijd aan,
-- voor DDWV vliegers (625) altijd uit, voor de andere lidtypes zet de beheerder het zelf aan (Leden.UpdateObject).
ALTER TABLE `ref_leden` ADD COLUMN `GOOGLE_LICENTIE` BOOLEAN NOT NULL DEFAULT false;
UPDATE `ref_leden` SET `GOOGLE_LICENTIE` = 1 WHERE `LIDTYPE_ID` BETWEEN 600 AND 605;

-- Inloggen kan alleen nog met Google, of met een sleutel (systeem account). De wachtwoorden zijn niet meer nodig.
--
-- LET OP: dit is niet terug te draaien, en wie geen Google account heeft kan vanaf deze versie niet meer inloggen. Vul
-- daarom vooraf het GMail veld van donateurs (606), de starttoren (614) en DDWV vliegers (625) en laat helios-sync de
-- accounts maken. Wie mist er nog een GMail:
--   SELECT ID, NAAM, INLOGNAAM, LIDTYPE_ID FROM ref_leden
--   WHERE VERWIJDERD = 0 AND LIDTYPE_ID IN (600, 601, 602, 603, 604, 605, 606, 614, 625) AND COALESCE(GMAIL, '') = '';
ALTER TABLE `ref_leden` DROP COLUMN `WACHTWOORD`;

-- Sessies van lidtypes die niet (meer) met Google mogen inloggen
DELETE FROM `oper_login` WHERE `LID_ID` IN (
    SELECT `ID` FROM `ref_leden` WHERE `LIDTYPE_ID` NOT IN (600, 601, 602, 603, 604, 605, 606, 614, 625));
