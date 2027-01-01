/* THE PAGE
   Keeps the sheets, lists the shipments and shows the open one.
   What comes next is decided in rules.js, the words are in data/steps.js and the look is in css/styles.css.
   The address ends in #s- and the sheet's id while a sheet is open, so Back works on a phone. */
(() => {
    const $ = id => document.getElementById(id);
    const make = (tag, className, text) => {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    };
    // Leaves the element alone when nothing changed, so screen readers don't repeat it
    const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
    const capital = text => text.charAt(0).toUpperCase() + text.slice(1);
    const pounds = number => number.toLocaleString('en-US');

    const wide = matchMedia('(min-width: 52rem)');     // the list and the sheet side by side, as in styles.css
    const KEY = 'sitClearing';


    /* ---------- Saving ---------- */

    let sheets = load();

    // Sheets that can't be read are left out, so one damaged entry doesn't take the others with it
    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(KEY));
            return (Array.isArray(saved?.sheets) ? saved.sheets : [])
                .filter(s => s && /^s-\w+$/.test(s.id) && typeof s.name === 'string' && s.name.trim())
                .map(Rules.sheet);
        } catch { return []; }
    }

    function save() {
        try { localStorage.setItem(KEY, JSON.stringify({ version: 1, sheets })); }
        catch { toast('This browser is not saving the sheets. They will be gone when you close the page.'); }
    }

    // Another tab changed something
    addEventListener('storage', event => {
        if (event.key !== KEY && event.key !== null) return;
        sheets = load();
        render();
    });


    /* ---------- Adding, renaming and removing ---------- */

    const tidyName = text => text.replace(/\s+/g, ' ').trim().slice(0, 60);
    const named = (name, except) => sheets.find(s => s !== except && s.name.toLowerCase() === name.toLowerCase());
    const taken = name => `${name} already has a sheet. For another portion, add to the name, like “${name} portion 2”.`;

    function addSheets(names) {
        const added = [];
        const skipped = [];
        names.map(tidyName).filter(Boolean).forEach(name => {
            if (named(name)) { skipped.push(name); return; }
            let id;
            do id = `s-${Math.random().toString(36).slice(2, 10)}`; while (id.length < 6 || sheets.some(s => s.id === id));
            sheets.push(Rules.sheet({ id, name, added: new Date().toISOString() }));
            added.push(name);
        });
        if (added.length) { save(); render(); }
        return { added, skipped };
    }

    function addError(text) {
        $('add-error').hidden = !text;
        put($('add-error'), text);
        $('add-name').setAttribute('aria-invalid', Boolean(text));
    }

    $('add').addEventListener('submit', event => {
        event.preventDefault();
        const name = tidyName($('add-name').value);
        if (!name) { addError('Type the GBL or name of the shipment.'); $('add-name').focus(); return; }
        const { added } = addSheets([name]);
        addError(added.length ? '' : taken(name));
        if (added.length) { $('add-name').value = ''; $('say').textContent = `Added ${name}.`; }
        $('add-name').focus();
    });
    $('add-name').addEventListener('input', () => addError(''));

    // A pasted list makes a sheet for each line. One line on its own is pasted as usual.
    $('add-name').addEventListener('paste', event => {
        const lines = (event.clipboardData?.getData('text') || '').split(/[\r\n]+/).filter(line => line.trim());
        if (lines.length < 2) return;
        event.preventDefault();
        const { added, skipped } = addSheets(lines);
        addError('');
        toast(`Added ${added.length} ${added.length === 1 ? 'shipment' : 'shipments'}.${skipped.length ? ` Skipped ${skipped.length} that already had a sheet.` : ''}`);
    });

    $('name').addEventListener('change', () => {
        const s = current();
        if (!s) return;
        const name = tidyName($('name').value);
        if (name && !named(name, s)) { s.name = name; save(); }
        else if (name) toast(taken(name));
        render();
    });
    $('name').addEventListener('keydown', event => { if (event.key === 'Enter') $('name').blur(); });

    function removeSheets(gone, text) {
        const before = sheets;
        sheets = sheets.filter(s => !gone.includes(s));
        save();
        if (gone.some(s => s.id === openId)) location.replace('#');
        render();
        toast(text, () => {
            // Puts them back where they were, and keeps anything done since
            const back = gone.filter(s => !sheets.some(other => other.id === s.id));
            const order = s => { const i = before.findIndex(other => other.id === s.id); return i < 0 ? Infinity : i; };
            sheets = [...sheets, ...back].sort((a, b) => order(a) - order(b) || 0);
            save();
            render();
        });
    }
    $('remove').addEventListener('click', () => { const s = current(); if (s) removeSheets([s], `Removed ${s.name}.`); });


    /* ---------- The line at the bottom ---------- */

    let toastTimer;
    let undo = null;
    function toast(text, onUndo) {
        clearTimeout(toastTimer);
        undo = onUndo || null;
        $('undo').hidden = !undo;
        $('toast').hidden = false;
        $('toast-text').textContent = text;
        toastTimer = setTimeout(() => { $('toast').hidden = true; undo = null; }, undo ? 12000 : 5000);
    }
    $('undo').addEventListener('click', () => { const again = undo; $('toast').hidden = true; undo = null; if (again) again(); });


    /* ---------- The list ---------- */

    // The sheet on the page. It follows the address, but only once what was being typed is saved.
    let openId = '';
    const current = () => sheets.find(s => s.id === openId);
    const words = (text, s) => text.replace('{load}', s.load || 'whole or split');
    const say = (facts, s) => facts.next ? words(facts.next.next, s)
        : facts.waits.length ? `Waiting on ${facts.waits.map(check => check.wait).join(' and ')}`
        : 'SIT is approved';

    // Groups and rows are kept and only changed where something differs, so a click on one always lands
    const rows = new Map();
    const groups = Object.entries(GROUPS).map(([id, title]) => {
        const el = make('div', 'group');
        const head = make('div', 'group-head');
        const name = make('h2');
        const list = make('ul');
        head.append(name);
        if (id === 'cleared') {
            const clear = Object.assign(make('button', 'link', 'Remove all'), { type: 'button' });
            clear.setAttribute('aria-label', 'Remove all cleared shipments');
            clear.addEventListener('click', () => {
                const gone = sheets.filter(s => Rules.read(s).group === 'cleared');
                removeSheets(gone, `Removed ${gone.length} cleared ${gone.length === 1 ? 'shipment' : 'shipments'}.`);
            });
            head.append(clear);
        }
        el.append(head, list);
        $('groups').append(el);
        return { id, title, el, name, list };
    });

    function rowFor(s) {
        if (!rows.has(s.id)) {
            const row = make('li');
            const link = Object.assign(make('a', 'item'), { href: `#${s.id}` });
            const name = make('span', 'item-name');
            const flag = make('span', 'flag', 'Weight correction');
            const next = make('span', 'item-next');
            link.append(name, flag, next);
            row.append(link);
            rows.set(s.id, { row, link, name, flag, next });
        }
        return rows.get(s.id);
    }

    function renderList() {
        const focused = document.activeElement;
        const facts = new Map(sheets.map(s => [s, Rules.read(s)]));
        groups.forEach(({ id, title, el, name, list }) => {
            const members = sheets.filter(s => facts.get(s).group === id);
            el.hidden = !members.length;
            put(name, `${title} (${members.length})`);
            const wanted = members.map(s => {
                const part = rowFor(s);
                put(part.name, s.name);
                part.flag.hidden = !facts.get(s).needsCorrection;
                // The heading already says it for the other groups
                part.next.hidden = !['todo', 'waiting'].includes(id);
                put(part.next, say(facts.get(s), s));
                if (s.id === openId) part.link.setAttribute('aria-current', 'true');
                else part.link.removeAttribute('aria-current');
                return part.row;
            });
            if (wanted.length !== list.children.length || wanted.some((row, i) => row !== list.children[i])) list.replaceChildren(...wanted);
        });
        rows.forEach((part, id) => { if (!sheets.some(s => s.id === id)) rows.delete(id); });
        if (focused?.matches?.('.item') && focused.isConnected && document.activeElement !== focused) focused.focus();
    }


    /* ---------- The open sheet ---------- */

    // The steps are built once. After that only their state changes, so a click or a tap never loses its target.
    const parts = {};
    STEPS.forEach(step => {
        const row = make('section', 'step');
        const title = make('h2', '', step.title);
        const body = make('div', 'checks');
        step.checks.forEach(check => {
            const part = build(check);
            parts[check.id] = part;
            body.append(part.el);
        });
        row.append(title, body);
        $('steps').append(row);
    });

    function build(check) {
        const { id, kind } = check;
        const needs = make('span', 'needs');
        needs.id = `${id}-needs`;

        if (kind === 'choice') {
            const el = make('fieldset', 'check');
            const choices = make('div', 'choices');
            const inputs = Object.entries(check.options).map(([value, text]) => {
                const label = make('label', 'box');
                const input = Object.assign(make('input'), { type: 'radio', name: id, value });
                input.addEventListener('change', () => set(id, value));
                label.append(input, make('span', '', text));
                choices.append(label);
                return input;
            });
            el.append(make('legend', '', check.label), choices, needs);
            return { el, needs, inputs, show: s => inputs.forEach(input => { input.checked = s[id] === input.value; }) };
        }

        const el = make('div', 'check');
        const label = make('label', kind === 'box' ? 'box' : 'field');
        const text = make('span');
        const input = Object.assign(make('input'), { id });
        input.setAttribute('aria-describedby', needs.id);

        if (kind === 'box') {
            input.type = 'checkbox';
            input.addEventListener('change', () => set(id, Rules.REMEMBERS_LOAD.includes(id) ? (input.checked ? current().load : '') : input.checked));
            label.append(input, text);
            el.append(label, needs);
            return { el, needs, inputs: [input], show: (s, done) => { input.checked = done; put(text, words(check.label, s)); } };
        }

        const error = make('span', 'error', 'Numbers only, like 4200');
        error.id = `${id}-error`;
        input.setAttribute('aria-describedby', `${needs.id} ${error.id}`);
        Object.assign(input, { type: 'text', inputMode: 'numeric', maxLength: 12, autocomplete: 'off' });
        // Saved with every key, so leaving the field moves nothing on the page and a click on the next box lands
        input.addEventListener('input', () => set(id, input.value));
        input.addEventListener('blur', () => {
            const number = Rules.weight(input.value);
            set(id, number ? pounds(number) : input.value.trim());
        });
        input.addEventListener('keydown', event => { if (event.key === 'Enter') input.blur(); });
        const line = make('span', 'field-row');
        line.append(input, make('span', '', 'lb'), error);
        text.textContent = check.label;
        label.append(text, line);
        el.append(label, needs);
        return {
            el, needs, inputs: [input],
            show: (s, done) => {
                const typing = document.activeElement === input;
                if (!typing) input.value = s[id];
                const bad = Boolean(s[id]) && !done && !typing;
                error.hidden = !bad;
                input.setAttribute('aria-invalid', bad);
            }
        };
    }

    function set(id, value) {
        const s = current();
        if (!s) return;
        Rules.change(s, id, value);
        save();
        render();
    }

    function renderSheet(s) {
        const facts = Rules.read(s);
        if (document.activeElement !== $('name')) $('name').value = s.name;

        const waiting = !facts.next && facts.waits.length > 0;
        $('next').dataset.state = facts.next ? 'next' : waiting ? 'waiting' : 'cleared';
        put($('next-label'), facts.next ? 'Next' : facts.group === 'pend' ? 'SIT PEND' : waiting ? 'Waiting on' : 'Cleared');
        put($('next-text'), facts.next ? words(facts.next.next, s)
            : facts.group === 'pend' ? 'Waiting on SIT approval in DPS'
            : waiting ? capital(facts.waits.map(check => check.wait).join(' and ')) : 'SIT is approved');
        const more = facts.next && facts.waits.length ? `Still waiting on ${facts.waits.map(check => check.wait).join(' and ')}` : '';
        $('next-more').hidden = !more;
        put($('next-more'), more);

        const here = facts.next ? [facts.next] : facts.waits;
        Object.entries(parts).forEach(([id, part]) => {
            const { state, needs } = facts.checks[id];
            part.el.hidden = state === 'hidden';
            part.el.dataset.state = state;
            part.el.toggleAttribute('data-here', here.some(check => check.id === id));
            part.inputs.forEach(input => { input.disabled = state === 'held' && !input.checked; });
            part.show(s, state === 'done');
            put(part.needs, needs);
        });
        // How long docs still has, and the weight DPS will ask for, beside the box where it is needed
        if (s.docs === 'yes' && ['waiting', 'open'].includes(facts.checks.entered.state)) put(parts.entered.needs, `Docs has until ${clock(Rules.docsDue(s))}`);
        const weight = Rules.weight(s.load === 'split' ? s.portionWeight : s.wholeWeight);
        if (facts.checks.arrivedDps.state === 'open' && weight) put(parts.arrivedDps.needs, `${s.load === 'split' ? 'Net weight of the portion' : 'Weight'}: ${pounds(weight)} lb`);
    }

    const clock = time => new Date(time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

    function render() {
        openId = location.hash.slice(1);
        // Side by side there is always a sheet to show. It stays open when it moves to another group.
        if (!current() && wide.matches && sheets.length) {
            renderList();
            openId = document.querySelector('.item').hash.slice(1);
            location.replace(`#${openId}`);
        }
        const s = current();
        document.body.dataset.view = s ? 'sheet' : 'list';
        $('sheet').hidden = !s;
        $('empty').hidden = sheets.length > 0;
        if (s) renderSheet(s);
        renderList();
    }

    addEventListener('hashchange', () => {
        if (location.hash.slice(1) === openId) return;
        // What is being typed belongs to the sheet that is closing
        if ($('sheet').contains(document.activeElement)) document.activeElement.blur();
        render();
        if (!wide.matches) scrollTo(0, 0);
    });
    setInterval(render, 20000);     // for a docs team that has run out of time
    wide.addEventListener('change', render);
    render();
    if (!sheets.length) $('add-name').focus();
})();
