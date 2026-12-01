-- Eén refresh token per ingelogd apparaat in plaats van één per lid. Met één record per lid logde inloggen op een
-- tweede apparaat het eerste apparaat uit, terwijl Pegasus nu de sessie onthoudt (Refresh cookie).
-- Bestaande tokens zijn niet om te zetten (geen jti), die worden verwijderd: iedereen logt één keer opnieuw in.
DELETE FROM `oper_login`;

-- De foreign key gebruikt de unieke index, dus eerst de foreign key weg en daarna weer terug
ALTER TABLE `oper_login` DROP FOREIGN KEY `oper_login_LID_ID_fkey`;
DROP INDEX `oper_login_LID_ID_key` ON `oper_login`;

ALTER TABLE `oper_login`
    ADD COLUMN `TOKEN_ID` VARCHAR(36) NOT NULL,
    ADD COLUMN `VERLOOPT` DATETIME(3) NOT NULL;

CREATE UNIQUE INDEX `oper_login_TOKEN_ID_key` ON `oper_login`(`TOKEN_ID`);

ALTER TABLE `oper_login` ADD CONSTRAINT `oper_login_LID_ID_fkey` FOREIGN KEY (`LID_ID`) REFERENCES `ref_leden`(`ID`) ON DELETE NO ACTION ON UPDATE CASCADE;
