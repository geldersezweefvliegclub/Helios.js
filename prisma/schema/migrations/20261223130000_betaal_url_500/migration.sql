-- oper_transacties: BETAAL_URL van 250 naar 500 tekens. helios-sync slaat er de link naar de DDWV factuur in
-- e-Boekhouden in op, en die kan langer zijn dan 250 tekens. Bestaande waarden blijven staan.
ALTER TABLE `oper_transacties`
    MODIFY COLUMN `BETAAL_URL` VARCHAR(500) NULL;
