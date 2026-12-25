-- Een systeem account (lidtype 613, het account van een koppeling) logt niet meer in met een wachtwoord maar met een
-- verklaring die de koppeling met zijn privésleutel ondertekent (POST Login/Systeem). Helios.js bewaart alleen de
-- publieke sleutel. Sleutels beheren: docker exec <container> sleutel (src/modules/login/sleutel.cli.ts).
--
-- LET OP: Helios.js weigert vanaf deze versie ieder wachtwoord van een account met lidtype 613, ook als er een mens mee
-- inlogt (de starttoren krijgt in 20261225110000 een eigen lidtype). Controleer vooraf welke accounts dat zijn en geef die een ander lidtype:
--   SELECT ID, NAAM, INLOGNAAM, ROLLEN_ID FROM ref_leden WHERE LIDTYPE_ID = 613 AND VERWIJDERD = 0;
CREATE TABLE `oper_login_sleutels` (
    `ID` MEDIUMINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `GUID` CHAR(36) NOT NULL DEFAULT (uuid_v7()),
    `LID_ID` MEDIUMINT UNSIGNED NOT NULL,
    `KID` CHAR(64) NOT NULL,
    `PUBLIEKE_SLEUTEL` VARCHAR(255) NOT NULL,
    `OMSCHRIJVING` VARCHAR(100) NULL,
    `LAATST_GEBRUIKT` DATETIME(3) NULL,
    `VERWIJDERD` BOOLEAN NOT NULL DEFAULT false,
    `LAATSTE_AANPASSING` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `GUID`(`GUID`),
    UNIQUE INDEX `KID`(`KID`),
    INDEX `LID_ID`(`LID_ID`),
    PRIMARY KEY (`ID`)
) DEFAULT CHARACTER SET utf8mb4;

-- de sessies (refresh tokens) die systeem accounts met hun wachtwoord gemaakt hebben, zijn niet meer geldig
DELETE FROM `oper_login` WHERE `LID_ID` IN (SELECT `ID` FROM `ref_leden` WHERE `LIDTYPE_ID` = 613);

ALTER TABLE `oper_login_sleutels` ADD CONSTRAINT `oper_login_sleutels_LID_ID_fkey` FOREIGN KEY (`LID_ID`) REFERENCES `ref_leden`(`ID`) ON DELETE NO ACTION ON UPDATE CASCADE;
