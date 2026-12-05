-- Iedere tabel krijgt een unieke GUID (v7). De API vraagt records op en wijzigt ze met de GUID in plaats van met het
-- oplopende ID, dat makkelijk te raden is. Het ID blijft de primary key en de foreign keys.
-- UUID_v7() (vanaf MariaDB 11.7): de eerste 48 bits zijn een tijdstempel (ms), de rest is willekeurig. Daardoor zijn
-- nieuwe GUIDs oplopend en komen ze achteraan de index (goed voor een index en later als foreign key), maar zijn ze
-- niet te raden. Niet UUID(): dat is versie 1, deels voorspelbaar.
-- CHARACTER SET ascii: 36 bytes per sleutel in plaats van 144 (utf8mb4); ascii_general_ci zodat een GUID in
-- hoofdletters ook gevonden wordt. Het UUID datatype van MariaDB (16 bytes) kan Prisma niet lezen (Unsupported).
-- Bestaande rijen krijgen hun GUID op volgorde van het ID.
-- De standaardwaarde staat in de database, zodat iedere nieuwe rij een GUID krijgt, ook via een migratie of losse SQL.

-- audit
ALTER TABLE `audit` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `audit` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `audit` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- documenten
ALTER TABLE `documenten` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `documenten` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `documenten` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_login
ALTER TABLE `oper_login` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_login` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_login` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_aanwezig_leden
ALTER TABLE `oper_aanwezig_leden` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_aanwezig_leden` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_aanwezig_leden` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_aanwezig_vliegtuigen
ALTER TABLE `oper_aanwezig_vliegtuigen` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_aanwezig_vliegtuigen` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_aanwezig_vliegtuigen` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_agenda
ALTER TABLE `oper_agenda` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_agenda` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_agenda` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_brandstof
ALTER TABLE `oper_brandstof` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_brandstof` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_brandstof` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_daginfo
ALTER TABLE `oper_daginfo` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_daginfo` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_daginfo` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_dagrapporten
ALTER TABLE `oper_dagrapporten` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_dagrapporten` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_dagrapporten` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_diensten
ALTER TABLE `oper_diensten` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_diensten` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_diensten` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_facturen
ALTER TABLE `oper_facturen` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_facturen` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_facturen` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_journaal
ALTER TABLE `oper_journaal` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_journaal` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_journaal` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_progressie
ALTER TABLE `oper_progressie` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_progressie` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_progressie` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_reservering
ALTER TABLE `oper_reservering` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_reservering` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_reservering` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_rooster
ALTER TABLE `oper_rooster` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_rooster` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_rooster` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_startlijst
ALTER TABLE `oper_startlijst` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_startlijst` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_startlijst` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_tracks
ALTER TABLE `oper_tracks` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_tracks` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_tracks` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_transacties
ALTER TABLE `oper_transacties` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_transacties` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_transacties` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- oper_winterwerk
ALTER TABLE `oper_winterwerk` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `oper_winterwerk` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `oper_winterwerk` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- ref_competenties
ALTER TABLE `ref_competenties` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `ref_competenties` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `ref_competenties` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- ref_leden
ALTER TABLE `ref_leden` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `ref_leden` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `ref_leden` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- ref_permissie
ALTER TABLE `ref_permissie` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `ref_permissie` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `ref_permissie` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- ref_types
ALTER TABLE `ref_types` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `ref_types` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `ref_types` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- ref_types_groepen
ALTER TABLE `ref_types_groepen` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `ref_types_groepen` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `ref_types_groepen` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- ref_vliegtuigen
ALTER TABLE `ref_vliegtuigen` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `ref_vliegtuigen` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `ref_vliegtuigen` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);

-- sys_sync
ALTER TABLE `sys_sync` ADD COLUMN `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NULL AFTER `ID`;
UPDATE `sys_sync` SET `GUID` = UUID_v7() ORDER BY `ID`;
ALTER TABLE `sys_sync` MODIFY `GUID` CHAR(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT (uuid_v7()), ADD UNIQUE INDEX `GUID`(`GUID`);
