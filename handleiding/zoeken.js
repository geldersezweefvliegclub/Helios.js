// Zoeken in de handleiding: een zoekveld boven de inhoud in de zijbalk. De tekst komt uit zoekindex.js (gemaakt door
// maak-zoekindex.cjs), die pas geladen wordt als het zoekveld gebruikt wordt. Een resultaat opent de paragraaf met
// ?zoek=...; de gevonden woorden worden daar gemarkeerd. Sneltoets: / zet de cursor in het zoekveld.
(function () {
    const MAX_RESULTATEN = 25;
    const zijbalk = document.getElementById('zijbalk');
    if (!zijbalk) {
        return;
    }

    // kleine letters en zonder accenten, zodat "categorieen" ook "categorieën" vindt
    const normaal = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const woorden = s => normaal(s).split(/\s+/).filter(Boolean);
    const escape = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);

    // ---------- het zoekveld ----------
    const vak = document.createElement('div');
    vak.className = 'zoeken';
    vak.innerHTML =
        '<input type="search" placeholder="Zoeken ( / )" aria-label="Zoeken in de handleiding" autocomplete="off">' +
        '<div class="zoekresultaten" role="listbox" hidden></div>';
    zijbalk.prepend(vak);
    const veld = vak.querySelector('input');
    const lijst = vak.querySelector('.zoekresultaten');

    // de index (zoekindex.js) één keer laden, als gewoon script zodat het ook via file:// werkt
    let index = null;
    let laden = null;
    function laadIndex() {
        laden ??= new Promise((klaar, fout) => {
            const script = document.createElement('script');
            script.src = 'zoekindex.js';
            script.onload = () => {
                // eslint-disable-next-line no-undef
                index = ZOEKINDEX.map(z => ({...z, nt: normaal(z.t), nx: normaal(z.x)}));
                klaar();
            };
            script.onerror = fout;
            document.head.appendChild(script);
        });
        return laden;
    }

    // alle woorden moeten voorkomen; een treffer in de titel telt zwaarder dan in de tekst
    function zoek(vraag) {
        const termen = woorden(vraag);
        if (termen.length === 0 || termen.join('').length < 2) {
            return [];
        }
        const telling = (tekst, term) => tekst.split(term).length - 1;
        return index
            .filter(z => termen.every(t => z.nt.includes(t) || z.nx.includes(t)))
            .map(z => ({z, score: termen.reduce((s, t) => s + 10 * telling(z.nt, t) + telling(z.nx, t), 0)}))
            .sort((a, b) => b.score - a.score)
            .slice(0, MAX_RESULTATEN)
            .map(r => r.z);
    }

    // een stukje tekst rond de eerste treffer, met de zoekwoorden gemarkeerd
    // (komt de hele zoekvraag letterlijk voor, dan rond die zin)
    function fragment(z, termen) {
        const zin = z.nx.indexOf(termen.join(' '));
        const pos = zin >= 0 ? zin : Math.max(0, Math.min(...termen.map(t => z.nx.indexOf(t)).filter(i => i >= 0)));
        const begin = Math.max(0, pos - 60);
        const stuk = (begin > 0 ? '… ' : '') + z.x.slice(begin, begin + 180) + (begin + 180 < z.x.length ? ' …' : '');
        return markeer(stuk, termen);
    }

    // zet <mark> om de zoekwoorden in een stuk platte tekst (de tekst zelf wordt ge-escaped)
    function markeer(tekst, termen) {
        const n = normaal(tekst);       // zelfde lengte als tekst (NFD + verwijderen accenten kan afwijken, dan geen mark)
        if (n.length !== tekst.length) {
            return escape(tekst);
        }
        const stukken = [];
        for (const t of termen) {
            for (let i = n.indexOf(t); i >= 0; i = n.indexOf(t, i + t.length)) {
                stukken.push([i, i + t.length]);
            }
        }
        stukken.sort((a, b) => a[0] - b[0]);
        let html = '';
        let tot = 0;
        for (const [van, naar] of stukken) {
            if (van < tot) {
                continue;
            }
            html += escape(tekst.slice(tot, van)) + '<mark>' + escape(tekst.slice(van, naar)) + '</mark>';
            tot = naar;
        }
        return html + escape(tekst.slice(tot));
    }

    function toon() {
        const vraag = veld.value.trim();
        const termen = woorden(vraag);
        if (!index || termen.join('').length < 2) {
            lijst.hidden = true;
            lijst.innerHTML = '';
            return;
        }
        const resultaten = zoek(vraag);
        lijst.hidden = false;
        if (resultaten.length === 0) {
            lijst.innerHTML = '<p class="geen">Niets gevonden</p>';
            return;
        }
        lijst.innerHTML = resultaten.map(z => {
            const href = `${z.p}?zoek=${encodeURIComponent(vraag)}${z.a ? '#' + z.a : ''}`;
            return `<a href="${escape(href)}" role="option"><strong>${markeer(z.t, termen)}</strong>` +
                `<span>${fragment(z, termen)}</span></a>`;
        }).join('') + (resultaten.length === MAX_RESULTATEN ? '<p class="geen">Alleen de eerste 25, maak de zoekvraag preciezer</p>' : '');
    }

    veld.addEventListener('focus', () => laadIndex().then(toon));
    veld.addEventListener('input', () => laadIndex().then(toon));

    // met de pijltjes door de resultaten, Enter opent, Escape wist
    vak.addEventListener('keydown', e => {
        const links = [...lijst.querySelectorAll('a')];
        const nu = links.indexOf(document.activeElement);
        if (e.key === 'ArrowDown' && links.length) {
            e.preventDefault();
            links[Math.min(nu + 1, links.length - 1)].focus();
        } else if (e.key === 'ArrowUp' && links.length) {
            e.preventDefault();
            (nu <= 0 ? veld : links[nu - 1]).focus();
        } else if (e.key === 'Enter' && document.activeElement === veld && links.length) {
            e.preventDefault();
            links[0].click();
        } else if (e.key === 'Escape') {
            veld.value = '';
            toon();
            veld.focus();
        }
    });

    // sneltoets /
    document.addEventListener('keydown', e => {
        const invoer = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
        if (e.key === '/' && !invoer && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            veld.focus();
        }
    });

    // ---------- gekomen via een zoekresultaat: de zoekwoorden op de pagina markeren ----------
    const vraag = new URLSearchParams(location.search).get('zoek');
    if (vraag) {
        veld.value = vraag;
        const termen = woorden(vraag);
        const main = document.querySelector('main');
        const loper = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, {
            acceptNode: n => n.parentElement.closest('script, style, mark') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
        });
        const knopen = [];
        while (loper.nextNode()) {
            knopen.push(loper.currentNode);
        }
        for (const knoop of knopen) {
            const n = normaal(knoop.data);
            if (n.length !== knoop.data.length || !termen.some(t => n.includes(t))) {
                continue;
            }
            const span = document.createElement('span');
            span.innerHTML = markeer(knoop.data, termen);
            span.querySelectorAll('mark').forEach(m => m.classList.add('zoektreffer'));
            knoop.replaceWith(...span.childNodes);
        }
        // naar de eerste treffer in de gekozen paragraaf (of op de pagina)
        const kop = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
        const treffers = [...main.querySelectorAll('mark.zoektreffer')];
        const eerste = treffers.find(m => !kop || (kop.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING)) ?? treffers[0];
        eerste?.scrollIntoView({block: 'center'});
    }
})();
