// Genereert prisma/testdata/testdata.sql: testgegevens voor een lokale ontwikkelomgeving.
//
//   * de referentiegegevens (typegroepen, types, ref_permissie, competenties) worden overgenomen uit de database van
//     DATABASE_URL (in .env). Gebruik een database met de actuele gegevens van de club, bijv. een kopie van productie
//   * de vliegtuigen en leden zijn dummy gegevens, hieronder gedefinieerd. Er komen geen persoonsgegevens uit de
//     database in het script
//
// Gebruik (in de map Helios.js):   npm run testdata:maak
//                                  node prisma/testdata/maak-testdata.cjs [uitvoerbestand]
// Standaard wordt prisma/testdata/testdata.sql overschreven. Bekijk daarna de wijzigingen met git diff voor je ze vastlegt.
const fs = require('fs');
const path = require('path');

// DATABASE_URL uit .env, als die niet al in de omgeving staat
const envBestand = path.join(__dirname, '..', '..', '.env');
if (!process.env.DATABASE_URL && fs.existsSync(envBestand)) {
   process.loadEnvFile(envBestand);
}

const {PrismaClient} = require('@prisma/client');
const {hashSync, encodeBase64} = require('bcryptjs');
const crypto = require('crypto');

// bcrypt hash met een vaste salt per lid (afgeleid van de inlognaam), zodat het script bij opnieuw genereren alleen
// verandert als de gegevens veranderen. Alleen voor testgegevens: echte wachtwoorden krijgen een willekeurige salt
const testHash = (inlognaam, wachtwoord) =>
   hashSync(wachtwoord, '$2b$10$' + encodeBase64(crypto.createHash('sha256').update(inlognaam).digest().subarray(0, 16), 16));

const UIT = process.argv[2] ?? path.join(__dirname, 'testdata.sql');
const p = new PrismaClient();

const esc = v => {
   if (v === null || v === undefined) return 'NULL';
   if (typeof v === 'boolean') return v ? '1' : '0';
   if (typeof v === 'number' || typeof v === 'bigint') return String(v);
   if (typeof v === 'object' && v.constructor && v.constructor.name === 'Decimal') return v.toString();
   if (v instanceof Date) return `'${v.toISOString().slice(0, 23).replace('T', ' ')}'`;
   return `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n')}'`;
};

// INSERT IGNORE in blokken; LAATSTE_AANPASSING altijd NOW(3)
function inserts(tabel, kolommen, rijen, blok = 50) {
   const regels = [];
   for (let i = 0; i < rijen.length; i += blok) {
      const deel = rijen.slice(i, i + blok).map(r => `    (${kolommen.map(k => k === 'LAATSTE_AANPASSING' ? 'NOW(3)' : esc(r[k])).join(', ')})`);
      regels.push(`INSERT IGNORE INTO \`${tabel}\` (${kolommen.map(k => `\`${k}\``).join(', ')})\nVALUES\n${deel.join(',\n')};`);
   }
   return regels.join('\n\n');
}

(async () => {
   const q = s => p.$queryRawUnsafe(s);
   const groepen = await q('SELECT * FROM ref_types_groepen ORDER BY ID');
   const types = await q('SELECT * FROM ref_types ORDER BY GROEP, ID');
   const permissies = await q('SELECT * FROM ref_permissie ORDER BY ENDPOINT, ROL_ID');
   const competenties = await q('SELECT * FROM ref_competenties ORDER BY ID');
   await p.$disconnect();

   // ---------- dummy vliegtuigen ----------
   const vliegtuigen = [
      // clubvliegtuigen
      {ID: 9001, REGISTRATIE: 'PH-9001', CALLSIGN: 'T1', ZITPLAATSEN: 2, CLUBKIST: true, TYPE_ID: 4011, TRAINER: true, VOLGORDE: 1, OPMERKINGEN: 'Testvliegtuig: ASK 21, lesvliegtuig'},
      {ID: 9002, REGISTRATIE: 'PH-9002', CALLSIGN: 'T2', ZITPLAATSEN: 2, CLUBKIST: true, TYPE_ID: 4011, TRAINER: true, VOLGORDE: 2, OPMERKINGEN: 'Testvliegtuig: ASK 21, lesvliegtuig'},
      {ID: 9003, REGISTRATIE: 'PH-9003', CALLSIGN: 'T3', ZITPLAATSEN: 2, CLUBKIST: true, TYPE_ID: 4030, TRAINER: true, VOLGORDE: 3, OPMERKINGEN: 'Testvliegtuig: DG 1000'},
      {ID: 9004, REGISTRATIE: 'PH-9004', CALLSIGN: 'T4', ZITPLAATSEN: 1, CLUBKIST: true, TYPE_ID: 4039, TRAINER: false, VOLGORDE: 4, OPMERKINGEN: 'Testvliegtuig: Discus CS'},
      {ID: 9005, REGISTRATIE: 'PH-9005', CALLSIGN: 'T5', ZITPLAATSEN: 1, CLUBKIST: true, TYPE_ID: 4070, TRAINER: false, VOLGORDE: 5, OPMERKINGEN: 'Testvliegtuig: LS 4'},
      // sleepvliegtuig
      {ID: 9010, REGISTRATIE: 'PH-TST', CALLSIGN: 'SL', ZITPLAATSEN: 2, CLUBKIST: true, TYPE_ID: null, SLEEPKIST: true, VOLGORDE: 10, OPMERKINGEN: 'Testvliegtuig: sleepvliegtuig (motorvliegtuig, geen type in de lijst)'},
      // privé
      {ID: 9020, REGISTRATIE: 'PH-9020', CALLSIGN: 'P1', ZITPLAATSEN: 1, CLUBKIST: false, TYPE_ID: 4022, OPMERKINGEN: 'Testvliegtuig: privé ASW 28'},
      {ID: 9021, REGISTRATIE: 'D-KTST', CALLSIGN: 'P2', ZITPLAATSEN: 2, CLUBKIST: false, TYPE_ID: 4001, ZELFSTART: true, OPMERKINGEN: 'Testvliegtuig: privé Antares, zelfstarter'},
   ].map(v => ({SLEEPKIST: false, ZELFSTART: false, TRAINER: false, TMG: false, INZETBAAR: true, VOLGORDE: null, VERWIJDERD: false, ...v}));

   // ---------- dummy leden ----------
   // rollen: zowel ROLLEN_ID als de (oude) booleans, zie RolKolom in src/core/enums/Rol.ts
   const ROL = {BEHEERDER: 2700, CIMT: 2701, INSTRUCTEUR: 2702, LIERIST: 2704, LIERIST_IO: 2705, DDWV_BEHEERDER: 2707, STARTLEIDER: 2708, ROOSTER: 2710};
   const LID = 602, DONATEUR = 606, DDWV = 625;
   const DBO = 1901, SOLIST = 1902, BREVET = 1903;
   const personen = [
      ['Bart',     'Bakker',     LID,      ['BEHEERDER'],      BREVET, 'Beheerder'],
      ['Diana',    'Dekker',     LID,      ['DDWV_BEHEERDER'], BREVET, 'DDWV beheerder'],
      ['Carla',    'Claassen',   LID,      ['CIMT'],           BREVET, 'CIMT'],
      ['Ivo',      'Jansen',     LID,      ['INSTRUCTEUR'],    BREVET, 'Instructeur'],
      ['Inge',     'Kramer',     LID,      ['INSTRUCTEUR'],    BREVET, 'Instructeur'],
      ['Rob',      'Roosendaal', LID,      ['ROOSTER'],        BREVET, 'Roostermaker'],
      ['Lars',     'Lammers',    LID,      ['LIERIST'],        BREVET, 'Lierist'],
      ['Lotte',    'Linden',     LID,      ['LIERIST'],        SOLIST, 'Lierist'],
      ['Sander',   'Smit',       LID,      ['STARTLEIDER'],    BREVET, 'Startleider'],
      ['Sophie',   'Schouten',   LID,      ['STARTLEIDER'],    BREVET, 'Startleider'],
      ['Luuk',     'Mulder',     LID,      ['LIERIST_IO'],     SOLIST, 'Lierist in opleiding'],
      ['Anna',     'de Boer',    LID,      [],                 DBO,    'Lid'],
      ['Bram',     'Visser',     LID,      [],                 DBO,    'Lid'],
      ['Eva',      'Peters',     LID,      [],                 SOLIST, 'Lid'],
      ['Femke',    'Hendriks',   LID,      [],                 SOLIST, 'Lid'],
      ['Gijs',     'Bos',        LID,      [],                 BREVET, 'Lid'],
      ['Hanna',    'Vos',        LID,      [],                 BREVET, 'Lid'],
      ['Daan',     'Dijkstra',   DONATEUR, [],                 null,   'Donateur'],
      ['Mila',     'Meijer',     DONATEUR, [],                 null,   'Donateur'],
      ['Thijs',    'Willems',    DDWV,     [],                 BREVET, 'DDWV vlieger'],
      ['Noor',     'Koster',     DDWV,     [],                 BREVET, 'DDWV vlieger'],
      ['Jesse',    'Prins',      DDWV,     [],                 SOLIST, 'DDWV vlieger'],
   ];
   const leden = personen.map(([voornaam, achternaam, lidtype, rollen, status, omschrijving], i) => {
      const id = 9101 + i;
      const inlognaam = voornaam.toLowerCase();
      const wachtwoord = `Helios-${inlognaam}-2026`;        // minimaal 12 tekens, ook voor beheerrollen
      const [tussenvoegsel, achter] = achternaam.startsWith('de ') ? ['de', achternaam.slice(3)] : [null, achternaam];
      const lid = {
         ID: id,
         NAAM: [voornaam, tussenvoegsel, achter].filter(Boolean).join(' '),
         VOORNAAM: voornaam, TUSSENVOEGSEL: tussenvoegsel, ACHTERNAAM: achter,
         LIDTYPE_ID: lidtype,
         STATUSTYPE_ID: status,
         LIDNR: lidtype === DDWV ? `90${id}` : `${9000 + i + 1}`,
         EMAIL: `${inlognaam}@example.org`,
         MOBIEL: `06-0000${String(id).slice(-4)}`,
         INLOGNAAM: inlognaam,
         WACHTWOORD: testHash(inlognaam, wachtwoord),
         ROLLEN_ID: rollen.length ? rollen.map(r => ROL[r]).join(',') : null,
         OPMERKINGEN: `Testaccount (${omschrijving}). Inlognaam: ${inlognaam}, wachtwoord: ${wachtwoord}`,
      };
      for (const r of Object.keys(ROL)) lid[r] = rollen.includes(r);
      return lid;
   });

   const kol = rijen => Object.keys(rijen[0]).concat(Object.keys(rijen[0]).includes('LAATSTE_AANPASSING') ? [] : ['LAATSTE_AANPASSING']);

   const sql = `-- =====================================================================================================================
-- Testgegevens voor een lokale ontwikkelomgeving van Helios.js
--
-- Bevat:
--   * de referentiegegevens: typegroepen (${groepen.length}), types (${types.length}), toegangsrechten / ref_permissie (${permissies.length}) en
--     competenties (${competenties.length}), overgenomen uit de database van de club (stand ${new Date().toISOString().slice(0, 10)})
--     Gemaakt met prisma/testdata/maak-testdata.cjs (npm run testdata:maak)
--   * dummy vliegtuigen: 5 clubvliegtuigen, 1 sleepvliegtuig en 2 privévliegtuigen (fictieve registraties)
--   * ${leden.length} dummy leden (fictieve namen, e-mail @example.org). Inlognaam = voornaam in kleine letters,
--     wachtwoord = Helios-<inlognaam>-2026. Beide staan ook in het veld OPMERKINGEN van het lid.
--
-- NIET gebruiken op een productie database.
--
-- Gebruik, op een lege database waarop de migraties al zijn uitgevoerd (npx prisma migrate deploy):
--   macOS / Linux:  docker exec -i helios-database mariadb -uroot -prootroot helios < prisma/testdata/testdata.sql
--   Windows:        Get-Content prisma/testdata/testdata.sql | docker exec -i helios-database mariadb -uroot -prootroot helios
--
-- Het script kan vaker uitgevoerd worden: bestaande records worden overgeslagen (INSERT IGNORE).
-- =====================================================================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;        -- competenties verwijzen naar elkaar, leden en vliegtuigen naar types

-- ---------- typegroepen ----------
${inserts('ref_types_groepen', kol(groepen), groepen)}

-- ---------- types (o.a. lidtypes, rollen, vliegtuigtypes, startmethodes, vliegvelden) ----------
${inserts('ref_types', kol(types), types)}

-- ---------- competenties ----------
${inserts('ref_competenties', kol(competenties), competenties)}

-- ---------- toegangsrechten ----------
-- zonder ID: een deel bestaat al door de migraties, de combinatie ROL_ID + ENDPOINT is uniek
${inserts('ref_permissie', ['ROL_ID', 'ENDPOINT', 'VERWIJDERD', 'LAATSTE_AANPASSING'], permissies)}

-- ---------- vliegtuigen ----------
${inserts('ref_vliegtuigen', kol(vliegtuigen), vliegtuigen)}

-- ---------- leden ----------
-- wachtwoorden als bcrypt hash; inlognaam en wachtwoord staan in OPMERKINGEN
${inserts('ref_leden', kol(leden), leden)}

SET FOREIGN_KEY_CHECKS = 1;
`;
   fs.writeFileSync(UIT, sql);
   console.log('geschreven:', UIT, `(${groepen.length} groepen, ${types.length} types, ${permissies.length} permissies, ${competenties.length} competenties, ${vliegtuigen.length} vliegtuigen, ${leden.length} leden)`);
})();
