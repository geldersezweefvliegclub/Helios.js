// Inhoudsopgave van de Helios handleiding, links op iedere pagina.
// De enige plek waar de hoofdstukken en paragrafen staan: iedere pagina is een regel, de koppen <h2 id="..."> op die
// pagina zijn de paragrafen. Hoofdstuk 1 tot en met 8 hebben ieder een eigen pagina. Hoofdstuk 9 (Modules) en
// hoofdstuk 10 (Koppelingen) hebben geen eigen pagina, maar staan in de zijbalk als in- en uitklapbaar kopje:
// - een pagina met een groep is een module (9.x), in het blok Modules onder het kopje van de groep;
// - een pagina met blok Koppelingen hoort bij een koppeling (koppeling: helios-sync, helios2chat, helios2email,
//   flarm.js, helios_ddwv, gsheet2helios). De algemene pagina van een koppeling is een paragraaf (10.x); de andere
//   pagina's tellen door na de paragrafen daarvan (10.1.7, 10.1.8, ...) en staan in de zijbalk ingesprongen.
// De nummers staan hier en in de <h1> en <h2> van de pagina's; een verschuiving moet op beide plekken. De
// bestandsnamen beginnen met een volgnummer in stappen van 10, zodat ze in de map in dezelfde volgorde staan.
const HOOFDSTUKKEN = [
    {
        nr: 1, titel: 'Functionele beschrijving', pagina: '010-functioneel.html',
        paragrafen: [
            {id: 'wat', titel: 'Wat is Helios'},
            {id: 'opbouw', titel: 'Opbouw'},
            {id: 'gebruikers', titel: 'Gebruikers en rollen'},
            {id: 'functies', titel: 'Functies'},
            {id: 'automatisch', titel: 'Automatische taken'},
            {id: 'begrippen', titel: 'Begrippen'},
        ],
    },
    {
        nr: 2, titel: 'Hoe te beginnen', pagina: '020-beginnen.html',
        paragrafen: [
            {id: 'opbouw', titel: 'Logische opbouw'},
            {id: 'onderdelen', titel: 'De onderdelen en hun functie'},
            {id: 'github', titel: 'Broncode en publicatie'},
            {id: 'installeren', titel: 'Installeren'},
            {id: 'compose', titel: 'Docker compose voorbeeld'},
            {id: 'extern', titel: 'Externe componenten'},
        ],
    },
    {
        nr: 3, titel: 'Opzetten ontwikkelomgeving', pagina: '030-ontwikkelen.html',
        paragrafen: [
            {id: 'nodig', titel: 'Wat heb je nodig'},
            {id: 'macos', titel: 'Tools installeren op macOS'},
            {id: 'windows', titel: 'Tools installeren op Windows'},
            {id: 'git', titel: 'Git en GitHub instellen'},
            {id: 'ophalen', titel: 'De code ophalen'},
            {id: 'docker', titel: 'Docker containers starten'},
            {id: 'werken', titel: 'Wijzigingen maken en delen'},
        ],
    },
    {
        nr: 4, titel: 'Configuratie', pagina: '040-configuratie.html',
        paragrafen: [
            {id: 'waar', titel: 'Waar staan de instellingen'},
            {id: 'helios', titel: 'Helios.js'},
            {id: 'pegasus', titel: 'Pegasus'},
            {id: 'voorbeelden', titel: 'Voorbeelden'},
            {id: 'logging', titel: 'Logging'},
            {id: 'accesslog', titel: 'Access log'},
            {id: 'cron', titel: 'Cron jobs met de hand starten'},
        ],
    },
    {
        nr: 5, titel: 'Starten', pagina: '050-starten.html',
        paragrafen: [
            {id: 'helios', titel: 'Helios.js lokaal starten'},
            {id: 'pegasus', titel: 'Pegasus lokaal starten'},
            {id: 'problemen', titel: 'Veelvoorkomende problemen'},
        ],
    },
    {
        nr: 6, titel: 'Autorisatie', pagina: '060-autorisatie.html',
        paragrafen: [
            {id: 'overzicht', titel: 'Overzicht'},
            {id: 'inloggen', titel: 'Inloggen: Google en lokaal'},
            {id: 'rollen', titel: 'Rollen'},
            {id: 'permissies', titel: 'De permissietabel'},
            {id: 'heefttoegang', titel: 'heeftToegang'},
            {id: 'heeftdatatoegang', titel: 'heeftDataToegang'},
            {id: 'velden', titel: 'Velden en privacy'},
            {id: 'pegasus', titel: 'Pegasus'},
            {id: 'sessie', titel: 'Ingelogd blijven'},
            {id: 'nieuw', titel: 'Een nieuw endpoint beveiligen'},
        ],
    },
    {
        nr: 7, titel: 'Audit en MQTT', pagina: '070-audit-mqtt.html',
        paragrafen: [
            {id: 'werking', titel: 'Hoe het werkt'},
            {id: 'audit', titel: 'Audit'},
            {id: 'mqtt', titel: 'MQTT berichten'},
            {id: 'abonneren', titel: 'Abonneren vanuit een andere applicatie'},
            {id: 'module', titel: 'De MqttModule'},
            {id: 'heartbeat', titel: 'Heartbeat'},
            {id: 'stortvloed', titel: 'Geen stortvloed aan heartbeats'},
            {id: 'health', titel: 'Health endpoint'},
        ],
    },
    {
        nr: 8, titel: 'Opbouw van de code', pagina: '080-opbouw.html',
        paragrafen: [
            {id: 'prisma', titel: "Prisma: datamodel, DTO's en migraties"},
            {id: 'mappen', titel: 'De mappen'},
            {id: 'modules', titel: 'Modules'},
            {id: 'controller', titel: 'De controller'},
            {id: 'service', titel: 'De service'},
            {id: 'verzoek', titel: 'Van verzoek tot database'},
            {id: 'rest', titel: 'REST API en Swagger'},
            {id: 'overerving', titel: 'Overerving: de gedeelde basis'},
            {id: 'getobjects', titel: 'GetObjects: de standaard parameters'},
        ],
    },
    // hoofdstuk 9: de modules (9.x), in de zijbalk onder het kopje Modules, per groep
    {
        nr: '9.1', titel: "Typegroepen", pagina: '090-module-types-groepen.html', groep: 'Referentietabellen',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.2', titel: "Types", pagina: '100-module-types.html', groep: 'Referentietabellen',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.3', titel: "Toegangsrechten (authorisatie)", pagina: '110-module-authorisatie.html', groep: 'Referentietabellen',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'testhulp', titel: "Testhulp"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.4', titel: "Leden", pagina: '120-module-leden.html', groep: 'Operationele referentietabellen',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.5', titel: "Vliegtuigen", pagina: '130-module-vliegtuigen.html', groep: 'Operationele referentietabellen',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.6', titel: "Competenties", pagina: '140-module-competenties.html', groep: 'Operationele referentietabellen',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.7', titel: "Startlijst", pagina: '150-module-startlijst.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.8', titel: "Aanwezig leden", pagina: '160-module-aanwezig-leden.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'scheduler', titel: "Scheduler"},
        ],
    },
    {
        nr: '9.9', titel: "Aanwezig vliegtuigen", pagina: '170-module-aanwezig-vliegtuigen.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'scheduler', titel: "Scheduler"},
        ],
    },
    {
        nr: '9.10', titel: "Rooster", pagina: '180-module-rooster.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'scheduler', titel: "Scheduler"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.11', titel: "Diensten", pagina: '190-module-diensten.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'scheduler', titel: "Scheduler"},
        ],
    },
    {
        nr: '9.12', titel: "Dag info", pagina: '200-module-dag-info.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.13', titel: "Dagrapporten", pagina: '210-module-dag-rapporten.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.14', titel: "Reservering", pagina: '220-module-reservering.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.15', titel: "Progressie", pagina: '230-module-progressie.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.16', titel: "Tracks", pagina: '240-module-tracks.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
        ],
    },
    {
        nr: '9.17', titel: "Journaal", pagina: '250-module-journaal.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.18', titel: "Transacties", pagina: '260-module-transacties.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.19', titel: "Facturen", pagina: '270-module-facturen.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'helios-sync', titel: "Synchronisatie met e-Boekhouden"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.20', titel: "Brandstof", pagina: '280-module-brandstof.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
        ],
    },
    {
        nr: '9.21', titel: "Winterwerk", pagina: '290-module-winterwerk.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.22', titel: "Agenda", pagina: '300-module-agenda.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
        ],
    },
    {
        nr: '9.23', titel: "Documenten", pagina: '310-module-documenten.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.24', titel: "Audit", pagina: '320-module-audit.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'scheduler', titel: "Scheduler"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.25', titel: "Login", pagina: '330-module-login.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'strategies', titel: "Strategies en guards"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '9.26', titel: "Systeemstatus", pagina: '340-module-systeem-status.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Gegevens en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
        ],
    },
    {
        nr: '9.27', titel: "Vliegtuigberichten", pagina: '342-module-vliegtuig-berichten.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    // hoofdstuk 10: de koppelingen (10.x), in de zijbalk onder het kopje Koppelingen. 10.0 geldt voor alle koppelingen
    {
        nr: '10.0', titel: "Inloggen met een sleutel", pagina: '345-koppelingen-sleutel.html', blok: 'Koppelingen',
        paragrafen: [
            {id: 'waarom', titel: "Waarom een sleutel"},
            {id: 'werking', titel: "Hoe het werkt"},
            {id: 'maken', titel: "Een sleutel maken"},
            {id: 'uitdelen', titel: "De sleutel bij de koppeling krijgen"},
            {id: 'inloggen', titel: "Hoe een koppeling inlogt"},
            {id: 'intrekken', titel: "Een sleutel intrekken of vervangen"},
            {id: 'problemen', titel: "Als inloggen niet lukt"},
            {id: 'overstappen', titel: "De sleutels uitrollen op de server"},
        ],
    },
    {
        nr: '10.1', titel: "helios-sync", pagina: '350-sync.html', blok: 'Koppelingen', koppeling: 'helios-sync',
        paragrafen: [
            {id: 'wat', titel: "Wat doet helios-sync"},
            {id: 'werking', titel: "Hoe het werkt"},
            {id: 'helios', titel: "Toegang tot Helios.js"},
            {id: 'configuratie', titel: "Configuratie"},
            {id: 'fouten', titel: "Fouten, log en heartbeat"},
            {id: 'code', titel: "Opbouw van de code"},
        ],
    },
    {
        nr: '10.1.7', titel: "Google Workspace", pagina: '360-sync-google.html', blok: 'Koppelingen', koppeling: 'helios-sync',
        paragrafen: [
            {id: 'wat', titel: "Wat wordt gesynchroniseerd"},
            {id: 'recht', titel: "Wie krijgt een account"},
            {id: 'event', titel: "Bij een wijziging van een lid"},
            {id: 'bulk', titel: "Nachtelijke controle en opruimen"},
            {id: 'configuratie', titel: "Configuratie"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '10.1.8', titel: "e-Boekhouden leden", pagina: '370-sync-eboekhouden-leden.html', blok: 'Koppelingen', koppeling: 'helios-sync',
        paragrafen: [
            {id: 'wat', titel: "Wat wordt gesynchroniseerd"},
            {id: 'event', titel: "Bij een wijziging van een lid"},
            {id: 'bulk', titel: "Nachtelijke controle"},
            {id: 'configuratie', titel: "Configuratie"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '10.1.9', titel: "e-Boekhouden facturen", pagina: '380-sync-eboekhouden-facturen.html', blok: 'Koppelingen', koppeling: 'helios-sync',
        paragrafen: [
            {id: 'wat', titel: "Van Helios naar e-Boekhouden"},
            {id: 'bericht', titel: "De factuurberichten"},
            {id: 'verwerking', titel: "Verwerking door helios-sync"},
            {id: 'terug', titel: "Factuurnummer terug naar Helios"},
            {id: 'configuratie', titel: "Configuratie en rechten"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '10.1.10', titel: "Flarm-code vliegtuigen", pagina: '390-sync-flarm.html', blok: 'Koppelingen', koppeling: 'helios-sync',
        paragrafen: [
            {id: 'wat', titel: "Wat wordt gesynchroniseerd"},
            {id: 'werking', titel: "Hoe het werkt"},
            {id: 'configuratie', titel: "Configuratie en rechten"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '10.2', titel: "helios2chat", pagina: '400-chat.html', blok: 'Koppelingen', koppeling: 'helios2chat',
        paragrafen: [
            {id: 'wat', titel: "Wat doet helios2chat"},
            {id: 'werking', titel: "Hoe het werkt"},
            {id: 'helios', titel: "Toegang tot Helios.js"},
            {id: 'configuratie', titel: "Configuratie"},
            {id: 'fouten', titel: "Fouten, log en heartbeat"},
            {id: 'code', titel: "Opbouw van de code"},
        ],
    },
    {
        nr: '10.2.7', titel: "Journaal naar Google Chat", pagina: '410-chat-journaal.html', blok: 'Koppelingen', koppeling: 'helios2chat',
        paragrafen: [
            {id: 'wat', titel: "Wanneer een bericht"},
            {id: 'bericht', titel: "Het bericht"},
            {id: 'waarheen', titel: "Waar komt het bericht"},
            {id: 'koppelingen', titel: "chat-koppelingen.json"},
            {id: 'configuratie', titel: "Configuratie"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '10.2.8', titel: "Berichten uit Google Chat", pagina: '420-chat-events.html', blok: 'Koppelingen', koppeling: 'helios2chat',
        paragrafen: [
            {id: 'werking', titel: "Hoe het werkt"},
            {id: 'configuratie', titel: "Configuratie"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '10.2.9', titel: "Herinnering diensten in Google Chat", pagina: '425-chat-diensten.html', blok: 'Koppelingen', koppeling: 'helios2chat',
        paragrafen: [
            {id: 'bericht', titel: "Het bericht"},
            {id: 'configuratie', titel: "Configuratie"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '10.2.10', titel: "Bericht na een landing in Google Chat", pagina: '427-chat-start-info.html', blok: 'Koppelingen', koppeling: 'helios2chat',
        paragrafen: [
            {id: 'wanneer', titel: "Wanneer een bericht"},
            {id: 'bericht', titel: "Het bericht"},
            {id: 'configuratie', titel: "Configuratie"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '10.3', titel: "helios2email", pagina: '430-email.html', blok: 'Koppelingen', koppeling: 'helios2email',
        paragrafen: [
            {id: 'wat', titel: "Welke berichten"},
            {id: 'werking', titel: "Hoe het werkt"},
            {id: 'helios', titel: "Toegang tot Helios.js"},
            {id: 'configuratie', titel: "Configuratie"},
            {id: 'fouten', titel: "Fouten, log en heartbeat"},
            {id: 'code', titel: "Opbouw van de code"},
        ],
    },
    {
        nr: '10.3.7', titel: "Dagrapport", pagina: '440-email-dagrapport.html', blok: 'Koppelingen', koppeling: 'helios2email',
        paragrafen: [
            {id: 'dagrapport', titel: "Dagrapport"},
            {id: 'herinnering', titel: "Herinnering dagrapport"},
            {id: 'materieel', titel: "Rollend en vliegend materieel"},
            {id: 'veiligheid', titel: "Veiligheid"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: '10.3.8', titel: "Logboek en startlijst", pagina: '450-email-vluchten.html', blok: 'Koppelingen', koppeling: 'helios2email',
        paragrafen: [
            {id: 'logboek', titel: "Dagelijks logboek"},
            {id: 'svs', titel: "Startlijst sleepvluchten"},
        ],
    },
    {
        nr: '10.3.9', titel: "Medical en bevoegdheid", pagina: '460-email-medical.html', blok: 'Koppelingen', koppeling: 'helios2email',
        paragrafen: [
            {id: 'geen-medical', titel: "Vlucht zonder geldig medical"},
            {id: 'verlopen', titel: "Medical verloopt"},
            {id: 'bevoegdheid', titel: "Vlucht zonder bevoegdheid"},
        ],
    },
    {
        nr: '10.3.10', titel: "Herinnering diensten", pagina: '470-email-diensten.html', blok: 'Koppelingen', koppeling: 'helios2email',
        paragrafen: [
            {id: 'email', titel: "E-mail, drie dagen vooraf"},
        ],
    },
    {
        nr: '10.3.11', titel: "Financieel", pagina: '480-email-financieel.html', blok: 'Koppelingen', koppeling: 'helios2email',
        paragrafen: [
            {id: 'penningmeester', titel: "Vluchten niet-leden"},
            {id: 'ddwv', titel: "Startlijst DDWV"},
            {id: 'facturen', titel: "Facturen"},
            {id: 'factuurbericht', titel: "Factuurbericht aan het lid"},
        ],
    },
    {
        nr: '10.3.12', titel: "Leden en opleiding", pagina: '490-email-leden.html', blok: 'Koppelingen', koppeling: 'helios2email',
        paragrafen: [
            {id: 'welkom', titel: "Welkom"},
            {id: 'dto', titel: "DTO vluchten overzicht"},
            {id: 'dbo', titel: "DBO maandoverzicht"},
        ],
    },
    {
        nr: '10.4', titel: "flarm.js", pagina: '500-flarm.html', blok: 'Koppelingen', koppeling: 'flarm.js',
        paragrafen: [
            {id: 'wat', titel: "Wat doet flarm.js"},
            {id: 'werking', titel: "Hoe het werkt"},
            {id: 'helios', titel: "Toegang tot Helios.js"},
            {id: 'configuratie', titel: "Configuratie"},
            {id: 'fouten', titel: "Fouten, log en heartbeat"},
            {id: 'code', titel: "Opbouw van de code"},
        ],
    },
    {
        nr: '10.4.7', titel: "Vluchtstatus", pagina: '510-flarm-vluchtstatus.html', blok: 'Koppelingen', koppeling: 'flarm.js',
        paragrafen: [
            {id: 'ontvangst', titel: "Ontvangst en filtering"},
            {id: 'koppelen', titel: "Starts koppelen aan Flarm"},
            {id: 'status', titel: "Hoe de vluchtstatus werkt"},
            {id: 'circuit', titel: "Het circuit en landing zonder signaal"},
            {id: 'overland', titel: "Buiten het ontvangstgebied"},
            {id: 'geofence', titel: "De baan en het vliegveld (GeoJSON)"},
            {id: 'aanmelden', titel: "Aanmelden als aanwezig"},
        ],
    },
    {
        nr: '10.4.8', titel: "Startlijst bijwerken", pagina: '520-flarm-startlijst.html', blok: 'Koppelingen', koppeling: 'flarm.js',
        paragrafen: [
            {id: 'starttijd', titel: "Starttijd"},
            {id: 'landingstijd', titel: "Landingstijd"},
            {id: 'startmethode', titel: "Startmethode en sleepvliegtuig"},
            {id: 'sleephoogte', titel: "Sleephoogte"},
        ],
    },
    {
        nr: '10.4.9', titel: "Live posities in Pegasus", pagina: '530-flarm-pegasus.html', blok: 'Koppelingen', koppeling: 'flarm.js',
        paragrafen: [
            {id: 'websocket', titel: "De websocket"},
            {id: 'wanneer', titel: "Welke vliegtuigen en wanneer"},
            {id: 'berichten', titel: "De berichten"},
        ],
    },
    {
        nr: '10.5', titel: "helios_ddwv", pagina: '540-ddwv.html', blok: 'Koppelingen', koppeling: 'helios_ddwv',
        paragrafen: [
            {id: 'wat', titel: "Wat doet helios_ddwv"},
            {id: 'werking', titel: "Hoe het werkt"},
            {id: 'helios', titel: "Toegang tot Helios.js"},
            {id: 'configuratie', titel: "Configuratie"},
            {id: 'fouten', titel: "Fouten en log"},
            {id: 'code', titel: "Opbouw van de code"},
        ],
    },
    {
        nr: '10.5.7', titel: "De beslissing en de mails", pagina: '550-ddwv-beslissing.html', blok: 'Koppelingen', koppeling: 'helios_ddwv',
        paragrafen: [
            {id: 'toetsing', titel: "Hoe de beslissing tot stand komt"},
            {id: 'uitkomsten', titel: "De vier uitkomsten"},
            {id: 'vliegers', titel: "Mail aan de vliegers"},
            {id: 'crew', titel: "Mail aan de crew"},
            {id: 'templates', titel: "De templates"},
            {id: 'geen-ddwv', titel: "Als morgen geen DDWV dag is"},
        ],
    },
    {
        nr: '10.5.8', titel: "DDWV transacties en bezwaar", pagina: '560-ddwv-transacties.html', blok: 'Koppelingen', koppeling: 'helios_ddwv',
        paragrafen: [
            {id: 'overzicht', titel: "Het proces in het kort"},
            {id: 'wanneer', titel: "Wanneer de transacties gemaakt worden"},
            {id: 'wie', titel: "Wie betaalt"},
            {id: 'tarieven', titel: "Wat er betaald wordt"},
            {id: 'mail', titel: "De mail met de kosten"},
            {id: 'pagina', titel: "De bezwaarpagina"},
            {id: 'indienen', titel: "Bezwaar indienen"},
            {id: 'aanpassen', titel: "Bezwaar aanpassen en intrekken"},
            {id: 'melding', titel: "De mail aan de coördinator"},
            {id: 'afhandelen', titel: "Het bezwaar afhandelen"},
            {id: 'factureren', titel: "De factuur en de factuurmails"},
            {id: 'fouten', titel: "Foutmails"},
        ],
    },
    {
        nr: '10.6', titel: "gsheet2helios", pagina: '570-gsheet.html', blok: 'Koppelingen', koppeling: 'gsheet2helios',
        paragrafen: [
            {id: 'wat', titel: "Wat doet gsheet2helios"},
            {id: 'werking', titel: "Hoe het werkt"},
            {id: 'helios', titel: "Toegang tot Helios.js"},
            {id: 'google', titel: "Google"},
            {id: 'configuratie', titel: "Configuratie"},
            {id: 'fouten', titel: "Fouten en log"},
            {id: 'code', titel: "Opbouw van de code"},
        ],
    },
    {
        nr: '10.6.8', titel: "Sheets en vinkjes", pagina: '580-gsheet-sheets.html', blok: 'Koppelingen', koppeling: 'gsheet2helios',
        paragrafen: [
            {id: 'sheets', titel: "Een sheet instellen (sheets.json)"},
            {id: 'regel', titel: "Een regel verwerken"},
            {id: 'lid', titel: "Een regel aan een lid koppelen"},
            {id: 'competentie', titel: "De competentie zetten"},
            {id: 'status', titel: "Niet twee keer verwerken: de statuskolom"},
            {id: 'email', titel: "De e-mail aan het lid"},
            {id: 'fouten', titel: "Onbekend lid en fouten"},
        ],
    },
];

// de titel van een pagina zoals in de zijbalk en de zoekindex: "8. Opbouw van de code", "9.18 Transacties"
function kopTekst(h) {
    return String(h.nr).includes('.') ? `${h.nr} ${h.titel}` : `${h.nr}. ${h.titel}`;
}

(function () {
    const huidigePagina = location.pathname.split('/').pop() || 'index.html';
    const zijbalk = document.getElementById('zijbalk');
    if (!zijbalk) {
        return;
    }

    // inhoudsopgave opbouwen
    const details = document.createElement('details');
    details.open = true;
    details.innerHTML = '<summary>Inhoud</summary>';
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'Inhoud van de handleiding');
    nav.innerHTML = '<a class="start" href="index.html">Start</a>';

    const lijst = document.createElement('ol');
    const BLOK_TITELS = {Modules: '9. Modules', Koppelingen: '10. Koppelingen'};

    // de blokken (hoofdstuk 9 Modules en hoofdstuk 10 Koppelingen) ieder in een eigen uitklapbaar kopje, alleen open
    // als we op een pagina van dat blok zijn. Een pagina met een groep zonder blok hoort bij Modules
    const blokVan = h => h.blok ?? (h.groep ? 'Modules' : null);
    const blokken = new Map();
    const blokLijst = naam => {
        if (!blokken.has(naam)) {
            const blok = document.createElement('details');
            blok.className = 'modules';
            blok.open = HOOFDSTUKKEN.some(h => blokVan(h) === naam && h.pagina === huidigePagina);
            blok.innerHTML = `<summary>${BLOK_TITELS[naam] ?? naam}</summary>`;
            const ol = document.createElement('ol');
            blok.appendChild(ol);
            blokken.set(naam, {blok, ol, vorigeGroep: ''});
        }
        return blokken.get(naam);
    };

    for (const h of HOOFDSTUKKEN) {
        const opDezePagina = h.pagina === huidigePagina;
        const blok = blokVan(h) ? blokLijst(blokVan(h)) : null;
        const doel = blok ? blok.ol : lijst;
        if (blok && h.groep && h.groep !== blok.vorigeGroep) {
            const kopGroep = document.createElement('li');
            kopGroep.className = 'groep';
            kopGroep.textContent = h.groep;
            blok.ol.appendChild(kopGroep);
            blok.vorigeGroep = h.groep;
        }
        const li = document.createElement('li');
        // een pagina van een koppeling na de algemene pagina (10.1.7) springt in
        const diepte = String(h.nr).split('.').length;
        li.className = 'hoofdstuk' + (diepte > 2 ? ' sub' : '') + (opDezePagina ? ' actief' : '');

        const kop = document.createElement('a');
        kop.href = h.pagina;
        kop.textContent = kopTekst(h);
        li.appendChild(kop);

        // alleen het hoofdstuk van deze pagina toont zijn paragrafen, anders wordt de lijst te lang
        if (!opDezePagina) {
            doel.appendChild(li);
            continue;
        }
        const sub = document.createElement('ol');
        sub.className = 'paragrafen';
        h.paragrafen.forEach((p, i) => {
            const a = document.createElement('a');
            a.href = opDezePagina ? `#${p.id}` : `${h.pagina}#${p.id}`;
            a.textContent = `${h.nr}.${i + 1} ${p.titel}`;
            a.dataset.id = p.id;
            const pli = document.createElement('li');
            pli.appendChild(a);
            sub.appendChild(pli);
        });
        li.appendChild(sub);
        doel.appendChild(li);
    }
    for (const {blok} of blokken.values()) {
        const blokLi = document.createElement('li');
        blokLi.appendChild(blok);
        lijst.appendChild(blokLi);
    }
    nav.appendChild(lijst);
    details.appendChild(nav);
    zijbalk.appendChild(details);

    // op een smal scherm staat de inhoud boven de tekst: dan standaard ingeklapt
    if (window.matchMedia('(max-width: 800px)').matches) {
        details.open = false;
    }

    // de paragraaf die nu in beeld is markeren
    const links = [...zijbalk.querySelectorAll('.hoofdstuk.actief .paragrafen a')];
    const koppen = links.map(a => document.getElementById(a.dataset.id)).filter(Boolean);
    if (koppen.length === 0 || !('IntersectionObserver' in window)) {
        return;
    }
    const markeer = id => links.forEach(a => a.classList.toggle('actief', a.dataset.id === id));
    const zichtbaar = new Set();
    const waarnemer = new IntersectionObserver(entries => {
        entries.forEach(e => e.isIntersecting ? zichtbaar.add(e.target.id) : zichtbaar.delete(e.target.id));
        // de bovenste kop die in beeld is, anders de laatste kop boven het scherm
        const inBeeld = koppen.find(k => zichtbaar.has(k.id));
        const erboven = koppen.filter(k => k.getBoundingClientRect().top < 0).pop();
        markeer((inBeeld ?? erboven ?? koppen[0]).id);
    }, {rootMargin: '0px 0px -60% 0px'});
    koppen.forEach(k => waarnemer.observe(k));
})();

// het zoekveld boven de inhoud (zoeken.js), zo hoeft niet iedere pagina een eigen <script> te hebben
(function () {
    const script = document.createElement('script');
    script.src = 'zoeken.js';
    document.body.appendChild(script);
})();
