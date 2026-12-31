-- Zonder GMAIL is er geen Google account, en dus ook geen licentie of mailbox. Leden.AddObject en Leden.UpdateObject zetten
-- GOOGLE_LICENTIE dan voortaan uit, dit corrigeert de bestaande leden.
UPDATE `ref_leden` SET `GOOGLE_LICENTIE` = false, `GMAIL_VOORKEUR` = false, `LAATSTE_AANPASSING` = NOW(3)
WHERE TRIM(COALESCE(`GMAIL`, '')) = '' AND (`GOOGLE_LICENTIE` = true OR `GMAIL_VOORKEUR` = true);
