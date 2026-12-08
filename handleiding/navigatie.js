// Inhoudsopgave van de Helios handleiding, links op iedere pagina.
// De enige plek waar de hoofdstukken en paragrafen staan: een nieuwe pagina is een nieuw hoofdstuk,
// de koppen <h2 id="..."> op die pagina zijn de paragrafen. Een hoofdstuk met een groep (de modules) staat in de
// zijbalk onder het in- en uitklapbare kopje Modules. De bestandsnamen beginnen met een volgnummer in stappen van 10
// (hoofdstuk 9 = 090-...), zodat ze in de map in dezelfde volgorde staan.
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
    // de modules (hoofdstuk 9 en verder), in de zijbalk onder het kopje Modules, per groep
    {
        nr: 9, titel: "Typegroepen", pagina: '090-module-types-groepen.html', groep: 'Referentietabellen',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 10, titel: "Types", pagina: '100-module-types.html', groep: 'Referentietabellen',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 11, titel: "Toegangsrechten (authorisatie)", pagina: '110-module-authorisatie.html', groep: 'Referentietabellen',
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
        nr: 12, titel: "Leden", pagina: '120-module-leden.html', groep: 'Operationele referentietabellen',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 13, titel: "Vliegtuigen", pagina: '130-module-vliegtuigen.html', groep: 'Operationele referentietabellen',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 14, titel: "Competenties", pagina: '140-module-competenties.html', groep: 'Operationele referentietabellen',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 15, titel: "Startlijst", pagina: '150-module-startlijst.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 16, titel: "Aanwezig leden", pagina: '160-module-aanwezig-leden.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'scheduler', titel: "Scheduler"},
        ],
    },
    {
        nr: 17, titel: "Aanwezig vliegtuigen", pagina: '170-module-aanwezig-vliegtuigen.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'scheduler', titel: "Scheduler"},
        ],
    },
    {
        nr: 18, titel: "Rooster", pagina: '180-module-rooster.html', groep: 'Operationele data',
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
        nr: 19, titel: "Diensten", pagina: '190-module-diensten.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'scheduler', titel: "Scheduler"},
        ],
    },
    {
        nr: 20, titel: "Dag info", pagina: '200-module-dag-info.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 21, titel: "Dagrapporten", pagina: '210-module-dag-rapporten.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 22, titel: "Reservering", pagina: '220-module-reservering.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 23, titel: "Progressie", pagina: '230-module-progressie.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 24, titel: "Tracks", pagina: '240-module-tracks.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
        ],
    },
    {
        nr: 25, titel: "Journaal", pagina: '250-module-journaal.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 26, titel: "Transacties", pagina: '260-module-transacties.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 27, titel: "Facturen", pagina: '270-module-facturen.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 28, titel: "Brandstof", pagina: '280-module-brandstof.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
        ],
    },
    {
        nr: 29, titel: "Winterwerk", pagina: '290-module-winterwerk.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 30, titel: "Agenda", pagina: '300-module-agenda.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
        ],
    },
    {
        nr: 31, titel: "Documenten", pagina: '310-module-documenten.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Tabel en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
            {id: 'bijzonderheden', titel: "Bijzonderheden"},
        ],
    },
    {
        nr: 32, titel: "Audit", pagina: '320-module-audit.html', groep: 'Operationele data',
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
        nr: 33, titel: "Login", pagina: '330-module-login.html', groep: 'Operationele data',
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
        nr: 34, titel: "Systeemstatus", pagina: '340-module-systeem-status.html', groep: 'Operationele data',
        paragrafen: [
            {id: 'tabel', titel: "Gegevens en DTO's"},
            {id: 'swagger', titel: "Swagger"},
            {id: 'controller', titel: "Controller"},
            {id: 'service', titel: "Service"},
        ],
    },
];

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

    // de modules in een eigen blok, alleen open als we op een modulepagina zijn
    const modules = document.createElement('details');
    modules.className = 'modules';
    modules.open = HOOFDSTUKKEN.some(h => h.groep && h.pagina === huidigePagina);
    modules.innerHTML = '<summary>Modules</summary>';
    const moduleLijst = document.createElement('ol');
    modules.appendChild(moduleLijst);
    let vorigeGroep = '';

    for (const h of HOOFDSTUKKEN) {
        const opDezePagina = h.pagina === huidigePagina;
        const doel = h.groep ? moduleLijst : lijst;
        if (h.groep && h.groep !== vorigeGroep) {
            const kopGroep = document.createElement('li');
            kopGroep.className = 'groep';
            kopGroep.textContent = h.groep;
            moduleLijst.appendChild(kopGroep);
            vorigeGroep = h.groep;
        }
        const li = document.createElement('li');
        li.className = 'hoofdstuk' + (opDezePagina ? ' actief' : '');

        const kop = document.createElement('a');
        kop.href = h.pagina;
        kop.textContent = `${h.nr}. ${h.titel}`;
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
    const modulesLi = document.createElement('li');
    modulesLi.appendChild(modules);
    lijst.appendChild(modulesLi);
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
