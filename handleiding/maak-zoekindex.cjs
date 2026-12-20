// Maakt zoekindex.js: de tekst van iedere paragraaf van de handleiding, voor het zoekveld in de zijbalk (zoeken.js).
// Draaien na iedere wijziging van de handleiding: npm run handleiding:zoekindex (een test controleert of de index bij is).
// De index is een gewoon script (geen JSON die met fetch() geladen wordt), zodat zoeken ook werkt als de handleiding
// direct als bestand geopend wordt (file://).
const fs = require('fs');
const path = require('path');

const MAP = __dirname;
const UITVOER = path.join(MAP, 'zoekindex.js');

const ENTITEITEN = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rarr: '→', larr: '←', mdash: '—', ndash: '–', hellip: '…'};

// HTML naar platte tekst: scripts en tags weg, entiteiten omzetten, witruimte samenvoegen
function tekst(html) {
    return html
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<wbr\s*\/?>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
            if (e[0] === '#') {
                return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
            }
            return ENTITEITEN[e.toLowerCase()] ?? m;
        })
        .replace(/\s+/g, ' ')
        .trim();
}

// de hoofdstukken uit navigatie.js (de enige plek waar ze staan)
function hoofdstukken() {
    const bron = fs.readFileSync(path.join(MAP, 'navigatie.js'), 'utf8');
    const definitie = bron.slice(0, bron.indexOf('(function ()'));
    return new Function(`${definitie}; return HOOFDSTUKKEN.map(h => ({...h, kop: kopTekst(h)}));`)();
}

// per pagina: de inleiding (tekst voor de eerste <h2>) en iedere paragraaf (<h2 id> tot de volgende <h2>)
function paragrafen(h) {
    const html = fs.readFileSync(path.join(MAP, h.pagina), 'utf8');
    const main = (html.match(/<main>([\s\S]*?)<\/main>/i) ?? [, html])[1].replace(/<footer[\s\S]*?<\/footer>/gi, '');
    const delen = main.split(/(?=<h2\b)/i);
    const resultaat = [];
    for (const deel of delen) {
        const kop = deel.match(/<h2\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/i);
        if (!kop) {
            const inleiding = tekst(deel.replace(/<h1[\s\S]*?<\/h1>/i, ''));
            if (inleiding) {
                resultaat.push({p: h.pagina, a: '', t: h.kop, x: inleiding});
            }
            continue;
        }
        resultaat.push({p: h.pagina, a: kop[1], t: tekst(kop[2]), x: tekst(deel.slice(kop.index + kop[0].length))});
    }
    return resultaat;
}

function maakIndex() {
    const index = hoofdstukken().flatMap(paragrafen);
    return '// Gegenereerd door maak-zoekindex.cjs (npm run handleiding:zoekindex), niet met de hand aanpassen.\n' +
        '// Per paragraaf: p = pagina, a = anker (id van de <h2>), t = titel, x = tekst\n' +
        `const ZOEKINDEX = ${JSON.stringify(index)};\n`;
}

module.exports = {maakIndex, UITVOER};

if (require.main === module) {
    const inhoud = maakIndex();
    fs.writeFileSync(UITVOER, inhoud);
    console.log(`${path.basename(UITVOER)}: ${(inhoud.length / 1024).toFixed(0)} kB`);
}
