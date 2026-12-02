-- De standaard voorkeur is het gewone email adres (EMAIL), niet het GMail adres.
-- 20261202210000_gmail_voorkeur heeft alle bestaande leden op true (GMail) gezet. Niemand heeft toen al zelf een
-- keuze gemaakt (de kolom bestond nog niet), dus iedereen gaat naar de nieuwe standaard.
ALTER TABLE `ref_leden` ALTER COLUMN `GMAIL_VOORKEUR` SET DEFAULT false;
UPDATE `ref_leden` SET `GMAIL_VOORKEUR` = false, `LAATSTE_AANPASSING` = NOW(3);
