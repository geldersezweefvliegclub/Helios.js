-- oper_transacties: BEZWAAR is de toelichting waarom de transactie betwist wordt (zie BETWIST,
-- 20261220120000_transactie_betwist). Het veld staat na BETWIST. IF NOT EXISTS maakt de migratie veilig voor een
-- database die de kolom al heeft.
ALTER TABLE `oper_transacties`
    ADD COLUMN IF NOT EXISTS `BEZWAAR` VARCHAR(250) NULL AFTER `BETWIST`;
