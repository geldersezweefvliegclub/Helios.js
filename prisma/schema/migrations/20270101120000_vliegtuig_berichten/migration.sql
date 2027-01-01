-- Google Chat berichten over een vliegtuig, zodat ze later terug te vinden zijn (module VliegtuigBerichten).
-- EXT_REF en THREAD vergelijken hoofdlettergevoelig (utf8mb4_bin): de ID's van Google verschillen soms alleen daarin.
CREATE TABLE `oper_vliegtuig_berichten` (
    `ID` MEDIUMINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()),
    `VLIEGTUIG_ID` MEDIUMINT UNSIGNED NOT NULL,
    `DATUM` DATETIME(3) NOT NULL,
    `BERICHT` TEXT NULL,
    `GEPLAATST_DOOR_ID` MEDIUMINT UNSIGNED NULL,
    `JOURNAAL_ID` MEDIUMINT UNSIGNED NULL,
    `EXT_REF` VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    `THREAD` VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
    `CHAT_BERICHT_JSON` LONGTEXT NULL CHECK (JSON_VALID(`CHAT_BERICHT_JSON`)),
    `VERWIJDERD` BOOLEAN NOT NULL DEFAULT false,
    `LAATSTE_AANPASSING` DATETIME(3) NOT NULL,

    UNIQUE INDEX `GUID`(`GUID`),
    UNIQUE INDEX `EXT_REF`(`EXT_REF`),
    INDEX `DATUM`(`DATUM`),
    INDEX `GEPLAATST_DOOR_ID`(`GEPLAATST_DOOR_ID`),
    INDEX `JOURNAAL_ID`(`JOURNAAL_ID`),
    INDEX `THREAD`(`THREAD`),
    INDEX `VERWIJDERD`(`VERWIJDERD`),
    INDEX `VLIEGTUIG_ID`(`VLIEGTUIG_ID`),
    PRIMARY KEY (`ID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `oper_vliegtuig_berichten` ADD CONSTRAINT `oper_vliegtuig_berichten_VLIEGTUIG_ID_fkey` FOREIGN KEY (`VLIEGTUIG_ID`) REFERENCES `ref_vliegtuigen`(`ID`) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE `oper_vliegtuig_berichten` ADD CONSTRAINT `oper_vliegtuig_berichten_GEPLAATST_DOOR_ID_fkey` FOREIGN KEY (`GEPLAATST_DOOR_ID`) REFERENCES `ref_leden`(`ID`) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE `oper_vliegtuig_berichten` ADD CONSTRAINT `oper_vliegtuig_berichten_JOURNAAL_ID_fkey` FOREIGN KEY (`JOURNAAL_ID`) REFERENCES `oper_journaal`(`ID`) ON DELETE SET NULL ON UPDATE RESTRICT;

-- Lezen mag iedereen (2750), net als bij het journaal. Opslaan is voor helios2chat (lidtype 613); de beheerder mag alles.
INSERT IGNORE INTO `ref_permissie` (`ROL_ID`, `ENDPOINT`, `VERWIJDERD`, `LAATSTE_AANPASSING`)
VALUES
    (2750, 'VliegtuigBerichten.GetObject', 0, NOW(3)),
    (2750, 'VliegtuigBerichten.GetObjects', 0, NOW(3)),
    (613, 'VliegtuigBerichten.GetObjects', 0, NOW(3)),
    (613, 'VliegtuigBerichten.AddObject', 0, NOW(3)),
    (613, 'VliegtuigBerichten.UpdateObject', 0, NOW(3));
