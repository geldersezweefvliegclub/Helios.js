-- Twee traps authenticatie (Google Authenticator / SMS) vervalt. Clubleden loggen in met Google,
-- DDWV en systeem accounts met inlognaam en wachtwoord.
ALTER TABLE `ref_leden`
    DROP COLUMN `SECRET`,
    DROP COLUMN `AUTH`;
