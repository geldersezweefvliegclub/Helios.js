-- Kolommen die wel in het Prisma schema staan, maar waar nooit een migratie voor is gemaakt. Bestaande databases
-- hebben ze al (via het migratie-script of een handmatige wijziging), een nieuwe database die alleen met de migraties
-- is opgebouwd niet: Helios.js geeft dan "The column `ref_leden.GMAIL` does not exist". IF NOT EXISTS en MODIFY
-- maken de migratie veilig voor beide.

-- ref_leden: Gmail adres (@gezc.org) en wensen/vrijstellingen voor de roostermaker
ALTER TABLE `ref_leden`
    ADD COLUMN IF NOT EXISTS `GMAIL` VARCHAR(150) NULL,
    ADD COLUMN IF NOT EXISTS `DIENSTEN` VARCHAR(250) NULL;

-- oper_transacties: URL naar de betaalpagina van een extern systeem (bijv. Mollie)
ALTER TABLE `oper_transacties`
    ADD COLUMN IF NOT EXISTS `BETAAL_URL` VARCHAR(250) NULL;

-- audit: tabelnamen passen niet altijd in 25 tekens
ALTER TABLE `audit`
    MODIFY `TABEL` VARCHAR(50) NULL,
    MODIFY `TABEL_NAAM` VARCHAR(50) NULL;
