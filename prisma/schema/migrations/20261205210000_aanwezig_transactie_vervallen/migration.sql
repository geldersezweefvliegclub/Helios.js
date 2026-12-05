-- De koppeling van een aanmelding aan een transactie wordt niet meer gebruikt: geen aanmelding heeft een
-- TRANSACTIE_ID, betalingen hangen aan het lid en de vliegdag (oper_transacties.VLIEGDAG)
ALTER TABLE `oper_aanwezig_leden` DROP FOREIGN KEY `oper_aanwezig_leden_ibfk_3`;
ALTER TABLE `oper_aanwezig_leden` DROP INDEX `TRANSACTIE_ID`;
ALTER TABLE `oper_aanwezig_leden` DROP COLUMN `TRANSACTIE_ID`;
