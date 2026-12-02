-- Voorkeur email adres van een lid: 1 = het GMail adres (@gezc.org), 0 = EMAIL. Standaard het GMail adres.
ALTER TABLE `ref_leden` ADD COLUMN `GMAIL_VOORKEUR` BOOLEAN NOT NULL DEFAULT true;
