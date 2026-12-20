-- oper_transacties: BETWIST geeft aan dat de gebruiker de transactie betwist. DDWV transacties worden automatisch
-- aangemaakt (helios_ddwv, zie 20261217120000_systeem_account_transacties), de gebruiker kan zo aangeven dat een
-- transactie niet klopt. Het veld staat voor BETAALD. IF NOT EXISTS maakt de migratie veilig voor een database die de
-- kolom al heeft.
ALTER TABLE `oper_transacties`
    ADD COLUMN IF NOT EXISTS `BETWIST` BOOLEAN NOT NULL DEFAULT false AFTER `OMSCHRIJVING`;
