/* THE LOOK
   Works out every color on the page from the two of a color set in data/looks.js, for light and for dark, and puts
   them on the page as the names that css/styles.css uses. Loaded first, so the page never flashes the wrong colors.
   The choice is saved in this browser only. The panel where it is made is in js/colors.js. */
const Look = (() => {
    const KEY = 'sitClearingLook';
    const SHADES = ['light', 'dark', 'auto'];       // auto goes along with the computer
    const root = document.documentElement;
    const night = matchMedia('(prefers-color-scheme: dark)');


    /* ---------- Color math ---------- */

    const isColor = text => /^#[0-9a-f]{6}$/i.test(text);
    const channels = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
    const toHex = list => `#${list.map(n => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0')).join('')}`;
    const mix = (a, b, share) => { const other = channels(b); return toHex(channels(a).map((n, i) => n + (other[i] - n) * share)); };

    const linear = n => n <= 10.31475 ? n / 255 / 12.92 : ((n / 255 + .055) / 1.055) ** 2.4;
    const gamma = n => 255 * (n <= .0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - .055);

    // How well one shows on the other: 1 is not at all, 21 is black on white. Words need 4.5, lines around fields 3.
    const light = hex => { const [r, g, b] = channels(hex).map(linear); return .2126 * r + .7152 * g + .0722 * b; };
    const contrast = (a, b) => { const [low, high] = [light(a), light(b)].sort((x, y) => x - y); return (high + .05) / (low + .05); };
    const worst = (color, grounds) => Math.min(...grounds.map(ground => contrast(color, ground)));

    // Lightness, strength and hue as the eye sees them (OKLCH), so that a darker yellow stays yellow
    function split(hex) {
        const [r, g, b] = channels(hex).map(linear);
        const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
        const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
        const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
        const a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s;
        const c = .0259040371 * l + .7827717662 * m - .808675766 * s;
        return { l: .2104542553 * l + .793617785 * m - .0040720468 * s, c: Math.hypot(a, c), h: Math.atan2(c, a) };
    }
    function join({ l, c, h }) {
        const at = strength => {
            const [a, b] = [strength * Math.cos(h), strength * Math.sin(h)];
            const [x, y, z] = [l + .3963377774 * a + .2158037573 * b, l - .1055613458 * a - .0638541728 * b, l - .0894841775 * a - 1.291485548 * b].map(n => n ** 3);
            return [4.0767416621 * x - 3.3077115913 * y + .2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - .3413193965 * z, -.0041960863 * x - .7034186147 * y + 1.707614701 * z];
        };
        // A color that a screen can't show is made weaker until it can
        let strength = c;
        while (strength > 0 && at(strength).some(n => n < -.0005 || n > 1.0005)) strength -= .004;
        return toHex(at(Math.max(0, strength)).map(n => gamma(Math.min(1, Math.max(0, n)))));
    }


    /* ---------- From two colors to all of them ---------- */

    function colors({ next, page }, dark) {
        const base = split(page);
        const pen = split(next);
        const tint = (l, most) => join({ l, c: Math.min(base.c * .7, most), h: base.h });

        // Words on these backgrounds: full, softer, and the line around a field. Each as soft as it may be and still show.
        function words(grounds) {
            let text = [tint(.22, .03), tint(.95, .012)].sort((a, b) => worst(b, grounds) - worst(a, grounds))[0];
            if (worst(text, grounds) < 7) text = worst('#000000', grounds) > worst('#ffffff', grounds) ? '#000000' : '#ffffff';
            const toward = (share, need) => { while (share > 0 && worst(mix(text, grounds[0], share), grounds) < need) share -= .02; return mix(text, grounds[0], Math.max(0, share)); };
            return { text, soft: toward(.3, 4.6), edge: toward(.46, 3.1) };
        }
        const isLight = color => light(color) > .18;

        // Red for what is late or wrong, as far from the background as it has to be
        function red(grounds) {
            const up = worst('#ffffff', grounds) > worst('#000000', grounds);
            let l = up ? .74 : .5;
            const at = () => join({ l, c: .18, h: .5 });
            while (worst(at(), grounds) < 4.6 && l > 0 && l < 1) l += up ? .01 : -.01;
            return at();
        }

        const ground = dark ? join({ l: .2, c: Math.min(base.c, .035), h: base.h }) : page;
        const onPage = words([ground]);
        let hover = mix(ground, '#ffffff', isLight(onPage.text) ? .08 : .5);
        if (worst(onPage.text, [hover]) < 7) hover = mix(ground, isLight(onPage.text) ? '#000000' : '#ffffff', .2);
        const pageWords = words([ground, hover]);

        const card = dark ? tint(.27, .03) : '#ffffff';
        const quiet = dark ? tint(.315, .03) : tint(.967, .008);
        const cardWords = words([card, quiet]);

        // At night the highlighter is toned down. Nearly white would not show on a white card, nor nearly black on a dark one.
        const marker = dark ? join({ ...pen, l: Math.min(.86, Math.max(.48, pen.l)) }) : pen.l > .93 ? join({ ...pen, l: .93 }) : next;
        const onMarker = words([marker]).text;
        let button = isLight(onMarker) ? mix(marker, '#ffffff', .16) : dark ? mix(marker, '#ffffff', .68) : '#ffffff';
        if (worst(onMarker, [button]) < 5) button = mix(marker, '#000000', .3);
        const markerWords = words([marker, button]);

        const done = dark ? tint(.15, .02) : cardWords.text;
        const doneWords = words([done]);
        const lit = split(marker);
        while (contrast(join(lit), done) < 4.6 && lit.l < 1) lit.l += .02;
        const doneNext = join(lit);

        // New lines in the card light up in the highlighter for a moment, as strong as their words allow
        let flash = 1;
        while (flash > 0 && contrast(mix(card, marker, flash), cardWords.text) < 4.6) flash -= .05;

        return {
            'page': ground, 'page-text': pageWords.text, 'page-soft': pageWords.soft, 'page-edge': pageWords.edge, 'page-hover': hover, 'page-flag': red([ground, hover]),
            'card': card, 'card-text': cardWords.text, 'card-soft': cardWords.soft, 'card-edge': cardWords.edge, 'card-flag': red([card, quiet]),
            'quiet': quiet, 'line': dark ? tint(.37, .03) : tint(.923, .01),
            'next': marker, 'next-text': markerWords.text, 'next-soft': markerWords.soft, 'next-edge': markerWords.edge, 'next-flag': red([marker, button]), 'next-button': button,
            'done': done, 'done-text': doneWords.text, 'done-soft': doneWords.soft, 'done-next': doneNext, 'done-next-text': words([doneNext]).text,
            'flash': mix(card, marker, Math.max(0, flash)),
            'page-scheme': isLight(pageWords.text) ? 'dark' : 'light', 'next-scheme': isLight(markerWords.text) ? 'dark' : 'light'
        };
    }


    /* ---------- The choice ---------- */

    // Anything missing or damaged falls back to the first color set
    function load() {
        let saved = {};
        try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* stays as it comes */ }
        const own = isColor(saved.next) && isColor(saved.page) ? { next: saved.next, page: saved.page } : null;
        return {
            shade: SHADES.includes(saved.shade) ? saved.shade : 'auto',
            look: LOOKS.some(({ id }) => id === saved.look) || (saved.look === 'custom' && own) ? saved.look : LOOKS[0].id,
            own
        };
    }

    let now = load();
    const isDark = () => now.shade === 'dark' || (now.shade === 'auto' && night.matches);
    const picked = () => now.look === 'custom' ? now.own : LOOKS.find(({ id }) => id === now.look);
    const watchers = [];

    function show() {
        const dark = isDark();
        const all = colors(picked(), dark);
        Object.entries(all).forEach(([name, value]) => root.style.setProperty(`--${name}`, value));
        root.style.colorScheme = dark ? 'dark' : 'light';
        root.dataset.shade = dark ? 'dark' : 'light';
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', all.page);
        watchers.forEach(watcher => watcher());
    }

    // Takes { shade }, { look } or { look: 'custom', own: { next, page } }
    function choose(change) {
        Object.assign(now, change);
        if (now.look === 'custom' && !now.own) now.own = { next: picked.last.next, page: picked.last.page };
        picked.last = picked();
        try { localStorage.setItem(KEY, JSON.stringify({ shade: now.shade, look: now.look, ...now.own })); } catch { /* lasts until the page is closed */ }
        show();
    }

    night.addEventListener('change', show);
    addEventListener('storage', event => {
        if (event.key !== KEY && event.key !== null) return;
        now = load();
        show();
    });
    picked.last = picked();
    show();

    return { colors, contrast, choose, isDark, picked, watch: watcher => watchers.push(watcher), get shade() { return now.shade; }, get look() { return now.look; }, get own() { return now.own; } };
})();
