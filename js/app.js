/* THE PAGE
   Keeps the cards, lists the shipments and shows the open card.
   What comes next is decided in rules.js, the words are in data/steps.js and the look is in css/styles.css.
   The address ends in #s- and the card's id while a card is open, so Back works on a phone. */
(() => {
    const $ = id => document.getElementById(id);
    const make = (tag, className, text) => {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    };
    const makeButton = (className, text, onClick) => {
        const button = Object.assign(make('button', className, text), { type: 'button' });
        button.addEventListener('click', onClick);
        return button;
    };
    // Leaves the element alone when nothing changed, so a click still lands on it
    const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };

    // Shows the items in order. One that was there already is kept, with what is typed in it. Gives back the new ones.
    function keyed(box, items) {
        const there = new Map([...box.children].map(el => [el.dataset.key, el]));
        const fresh = [];
        const wanted = items.map(({ key, build }) => {
            if (there.has(key)) return there.get(key);
            const el = build();
            el.dataset.key = key;
            fresh.push(el);
            return el;
        });
        if (wanted.length !== box.children.length || wanted.some((el, i) => el !== box.children[i])) box.replaceChildren(...wanted);
        return fresh;
    }

    const wide = matchMedia('(min-width: 54rem)');     // the list and the card side by side, as in styles.css
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const KEY = 'sitClearing';


    /* ---------- Saving ---------- */

    let cards = load();

    // Cards that can't be read are left out, so one damaged entry doesn't take the others with it
    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(KEY));
            return (Array.isArray(saved?.sheets) ? saved.sheets : [])
                .filter(c => c && /^s-\w+$/.test(c.id) && typeof c.name === 'string' && c.name.trim())
                .map(Rules.card);
        } catch { return []; }
    }

    function save() {
        try { localStorage.setItem(KEY, JSON.stringify({ version: 2, sheets: cards })); }
        catch { toast('This browser is not saving the cards. They will be gone when you close the page.'); }
    }

    // Another tab changed something
    addEventListener('storage', event => {
        if (event.key !== KEY && event.key !== null) return;
        cards = load();
        render();
    });


    /* ---------- Adding, renaming and removing ---------- */

    const tidyName = text => text.replace(/\s+/g, ' ').trim().slice(0, 60);
    const named = (name, except) => cards.find(c => c !== except && c.name.toLowerCase() === name.toLowerCase());
    const taken = name => `${name} already has a card. For another portion, add to the name, like “${name} portion 2”.`;

    function addCards(names) {
        const added = [];
        const skipped = [];
        names.map(tidyName).filter(Boolean).forEach(name => {
            if (named(name)) { skipped.push(name); return; }
            let id;
            do id = `s-${Math.random().toString(36).slice(2, 10)}`; while (id.length < 6 || cards.some(c => c.id === id));
            cards.push(Rules.card({ id, name, added: new Date().toISOString() }));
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
        const { added } = addCards([name]);
        addError(added.length ? '' : taken(name));
        if (added.length) { $('add-name').value = ''; $('say').textContent = `Added ${name}.`; }
        $('add-name').focus();
    });
    $('add-name').addEventListener('input', () => addError(''));

    // A pasted list makes a card for each line. One line on its own is pasted as usual.
    $('add-name').addEventListener('paste', event => {
        const lines = (event.clipboardData?.getData('text') || '').split(/[\r\n]+/).filter(line => line.trim());
        if (lines.length < 2) return;
        event.preventDefault();
        const { added, skipped } = addCards(lines);
        addError('');
        toast(`Added ${added.length} ${added.length === 1 ? 'shipment' : 'shipments'}.${skipped.length ? ` Skipped ${skipped.length} that already had a card.` : ''}`);
    });

    $('name').addEventListener('change', () => {
        const c = current();
        if (!c) return;
        const name = tidyName($('name').value);
        if (name && !named(name, c)) { c.name = name; save(); }
        else if (name) toast(taken(name));
        $('name').value = c.name;
        render();
    });
    $('name').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); $('name').blur(); } });

    function removeCards(gone, text) {
        const before = cards;
        cards = cards.filter(c => !gone.includes(c));
        save();
        if (gone.some(c => c.id === openId)) location.replace('#');
        render();
        toast(text, () => {
            // Puts them back where they were, and keeps anything done since
            const back = gone.filter(c => !cards.some(other => other.id === c.id));
            const order = c => { const i = before.findIndex(other => other.id === c.id); return i < 0 ? Infinity : i; };
            cards = [...cards, ...back].sort((a, b) => order(a) - order(b) || 0);
            save();
            render();
        });
    }
    $('remove').addEventListener('click', () => { const c = current(); if (c) removeCards([c], `Removed ${c.name}.`); });


    /* ---------- The line at the bottom ---------- */

    let toastTimer;
    let putBack = null;
    function toast(text, onUndo) {
        clearTimeout(toastTimer);
        putBack = onUndo || null;
        $('put-back').hidden = !putBack;
        $('toast').hidden = false;
        $('toast-text').textContent = text;
        toastTimer = setTimeout(() => { $('toast').hidden = true; putBack = null; }, putBack ? 12000 : 5000);
    }
    $('put-back').addEventListener('click', () => { const again = putBack; $('toast').hidden = true; putBack = null; if (again) again(); });


    /* ---------- Answering ---------- */

    // The card on the page. It follows the address, but only once what was being typed is saved.
    let openId = '';
    const current = () => cards.find(c => c.id === openId);

    const history = new Map();      // for Undo: what each card was before each answer, until the page is closed
    const drafts = new Map();       // weights typed but not saved yet, so looking at another shipment doesn't lose them
    let lockedUntil = 0;            // the next question stands where the last one was, so a double click must not answer both

    function change(c, set) {
        if (!history.has(c.id)) history.set(c.id, []);
        history.get(c.id).push(structuredClone(c));
        Object.entries(set).forEach(([id, value]) => Rules.change(c, id, value));
        save();
    }

    function answer(set) {
        const c = current();
        if (!c || performance.now() < lockedUntil) return;
        lockedUntil = performance.now() + 250;
        change(c, set);
        render(true);
        focusNow();
    }

    function focusNow() {
        const field = $('now').dataset.mode === 'next' && $('asks').querySelector('input');
        (field || $('now')).focus();
    }

    function goTo(c) {
        location.hash = c.id;
        render();
        scrollTo(0, 0);
        focusNow();
    }

    function undo() {
        const before = history.get(openId)?.pop();
        if (!before) return;
        cards = cards.map(c => c.id === openId ? { ...before, name: c.name } : c);
        save();
        render(true);
        focusNow();
    }
    $('undo').addEventListener('click', undo);

    $('later').addEventListener('click', () => {
        const c = current();
        const { next } = Rules.read(c);
        if (!next) return;
        c.later = [...c.later.filter(id => id !== next.id), next.id];
        save();
        render(true);
        focusNow();
    });

    const colorsOpen = () => { try { return $('colors').matches(':popover-open'); } catch { return false; } };     // an older browser doesn't have it

    // 1, 2 and 3 press the answers, Enter the main button. Not while typing.
    addEventListener('keydown', event => {
        if ($('stage').hidden || $('export').open || colorsOpen() || event.repeat || event.altKey || event.target.closest?.('input')) return;
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) { event.preventDefault(); undo(); return; }
        if (event.ctrlKey || event.metaKey || (event.key === 'Enter' && event.target.closest?.('button, a'))) return;
        const button = /^([1-9]|Enter)$/.test(event.key) && $('asks').querySelector(`[data-hot="${event.key}"]`);
        if (button) { event.preventDefault(); button.click(); }
    });


    /* ---------- The list ---------- */

    // What is late comes first
    const inOrder = (some, read) => [...some].sort((a, b) => read(b).late - read(a).late);

    const say = (facts, c) => facts.next ? Rules.words(facts.next.ask, c) : `Waiting on ${facts.waits.map(check => check.wait).join(' and ')}`;

    // Groups and rows are kept and only changed where something differs, so a click on one always lands
    const rows = new Map();
    const groups = Object.entries(GROUPS).map(([id, title]) => {
        const el = make('div', 'group');
        const head = make('div', 'group-head');
        const name = make('h2');
        const list = make('ul');
        head.append(name);
        if (id === 'cleared') {
            const clear = makeButton('quiet', 'Remove all', () => {
                const gone = cards.filter(c => Rules.read(c).group === 'cleared');
                removeCards(gone, `Removed ${gone.length} cleared ${gone.length === 1 ? 'shipment' : 'shipments'}.`);
            });
            clear.setAttribute('aria-label', 'Remove all cleared shipments');
            head.append(clear);
        }
        el.append(head, list);
        $('groups').append(el);
        return { id, title, el, name, list };
    });

    function rowFor(c) {
        if (!rows.has(c.id)) {
            const row = make('li', 'item');
            const link = Object.assign(make('a', 'item-link'), { href: `#${c.id}` });
            const name = make('span', 'item-name');
            const late = make('span', 'item-late', 'Late');
            const next = make('span', 'item-next');
            // The one answer that can be given from the list, since it comes in by phone or email at any moment
            const arrived = makeButton('outlined', 'Arrived', () => {
                const card = cards.find(other => other.id === c.id);
                change(card, { arrived: true });
                goTo(card);
            });
            link.append(name, late, next);
            row.append(link, arrived);
            rows.set(c.id, { row, link, name, late, next, arrived });
        }
        return rows.get(c.id);
    }

    function renderList() {
        const focused = document.activeElement;
        const facts = new Map(cards.map(c => [c, Rules.read(c)]));
        groups.forEach(({ id, title, el, name, list }) => {
            const members = inOrder(cards.filter(c => facts.get(c).group === id), c => facts.get(c));
            el.hidden = !members.length;
            put(name, `${title} ${members.length}`);
            const wanted = members.map(c => {
                const part = rowFor(c);
                put(part.name, c.name);
                part.late.hidden = !facts.get(c).late;
                part.arrived.hidden = id !== 'coming';
                part.arrived.setAttribute('aria-label', `${c.name} has arrived`);
                // The heading already says it for the other groups
                part.next.hidden = !['todo', 'waiting'].includes(id);
                if (!part.next.hidden) put(part.next, say(facts.get(c), c));
                part.next.classList.toggle('flag', facts.get(c).short);
                if (c.id === openId) part.link.setAttribute('aria-current', 'true');
                else part.link.removeAttribute('aria-current');
                return part.row;
            });
            if (wanted.length !== list.children.length || wanted.some((row, i) => row !== list.children[i])) list.replaceChildren(...wanted);
        });
        rows.forEach((part, id) => { if (!cards.some(c => c.id === id)) rows.delete(id); });
        if (focused?.matches?.('.item-link') && focused.isConnected && document.activeElement !== focused) focused.focus();
    }


    /* ---------- The card: what to do now, and who is being waited on ---------- */

    const clock = time => new Date(time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const boxValue = (id, c) => Rules.REMEMBERS_LOAD.includes(id) ? c.load : true;

    function makeField(dated) {
        if (!dated) return Object.assign(make('input'), { type: 'text', inputMode: 'numeric', maxLength: 12, autocomplete: 'off' });
        const input = Object.assign(make('input'), { type: 'date' });
        // The calendar ends today, also on a page that was left open overnight
        const upToToday = () => { input.max = Rules.isoDay(Date.now()); };
        upToToday();
        ['focus', 'pointerdown'].forEach(type => input.addEventListener(type, upToToday));
        return input;
    }

    function askItem(check, c, waiting) {
        const title = waiting ? `Waiting on ${check.wait}` : Rules.words(check.ask, c);
        const hint = check.id === 'docsWeight' ? (waiting ? `Docs has until ${clock(Rules.docsDue(c))}` : '') : check.hint ? Rules.words(check.hint, c) : '';
        // Gone once it would change nothing, such as "Asked" after asking
        const other = check.other && Object.entries(check.other.set).some(([id, value]) => c[id] !== value) ? check.other : null;
        return { key: [c.id, check.id, waiting, title, hint, Boolean(other)].join('|'), build: () => buildAsk(check, c, title, hint, other) };
    }

    function buildAsk(check, c, title, hint, other) {
        const el = make('div', 'ask');
        const head = make('h2', 'ask-title', title);
        const line = make('p', 'ask-hint', hint);
        const answers = make('div', 'answers');
        head.id = `ask-${check.id}`;
        line.id = `hint-${check.id}`;
        el.append(head, answers, line);

        if (check.kind === 'box') answers.append(makeButton('answer main', check.button, () => answer({ [check.id]: boxValue(check.id, current()) })));
        if (check.kind === 'choice') {
            Object.entries(check.options).forEach(([value, text]) => answers.append(makeButton('answer', text, () => answer({ [check.id]: value }))));
        }
        if (check.kind === 'date') {
            [['Today', 0], ['Yesterday', 1]].forEach(([text, back]) => answers.append(makeButton('answer', text, () => {
                const day = new Date();
                day.setDate(day.getDate() - back);
                answer({ [check.id]: Rules.isoDay(day) });
            })));
        }
        if (['weight', 'date'].includes(check.kind)) {
            const dated = check.kind === 'date';
            const draft = `${c.id}/${check.id}`;
            const form = Object.assign(make('form', 'field'), { noValidate: true });       // what is wrong is said under the field
            const box = make('label', 'field-box');
            const input = makeField(dated);
            input.value = drafts.get(draft) || '';
            const error = text => {
                put(line, text || hint);
                line.classList.toggle('error', Boolean(text));
                input.setAttribute('aria-invalid', Boolean(text));
            };
            input.setAttribute('aria-labelledby', head.id);
            input.setAttribute('aria-describedby', line.id);
            input.addEventListener('input', () => { drafts.set(draft, input.value); error(''); });
            form.addEventListener('submit', event => {
                event.preventDefault();
                const problem = Rules.problem(current(), check.id, input.value);
                error(problem);
                if (problem) {
                    if (dated) input.blur();        // so that typing starts at the month again
                    input.focus();
                    return;
                }
                const value = dated ? input.value : Rules.pounds(Rules.weight(input.value));
                drafts.delete(draft);
                answer({ [check.id]: value });
            });
            box.append(input, ...(dated ? [] : [make('span', '', 'lb')]));
            form.append(box, Object.assign(make('button', 'answer main', 'Save'), { type: 'submit' }));
            answers.append(form);
        }
        if (other) answers.append(makeButton('answer', other.text, () => answer(other.set)));
        return el;
    }

    // The keys that press the buttons, shown on them
    function setKeys() {
        const buttons = [...$('asks').querySelectorAll('.answer')];
        const go = $('asks').querySelector('.go');
        const typing = Boolean($('asks').querySelector('input'));
        buttons.forEach((button, i) => {
            const key = button === go || (buttons.length === 1) ? 'Enter' : typing ? '' : String(i + 1);
            button.querySelector('kbd')?.remove();
            if (key) {
                button.dataset.hot = key;
                const kbd = make('kbd', '', key);
                kbd.setAttribute('aria-hidden', 'true');
                button.append(kbd);
            } else delete button.dataset.hot;
        });
    }


    /* ---------- The card: what is known ---------- */

    let editing = '';       // the step that is open to be changed

    function buildFact(title) {
        const el = make('section', 'fact');
        const head = makeButton('fact-head', undefined, () => { editing = editing === title ? '' : title; render(true); });
        const edit = make('div', 'fact-edit');
        edit.id = `edit-${title}`;
        head.setAttribute('aria-controls', edit.id);
        head.append(make('span', 'fact-title', title), make('span', 'fact-text'), make('i', 'fact-arrow'));
        el.append(head, edit);
        return el;
    }

    function editItem(check, c) {
        return { key: `${c.id}|${check.id}|${Rules.words(check.label, c)}`, build: () => {
            const label = Rules.words(check.label, c);
            const set = value => { change(current(), { [check.id]: value }); render(true); };
            if (check.kind === 'box') {
                const el = make('label', 'edit tick');
                const input = Object.assign(make('input'), { type: 'checkbox', checked: true });
                input.addEventListener('change', () => set(input.checked ? boxValue(check.id, current()) : Rules.REMEMBERS_LOAD.includes(check.id) ? '' : false));
                el.append(input, make('span', '', label));
                return el;
            }
            const el = make('div', 'edit');
            const name = make('p', 'edit-label', label);
            name.id = `label-${check.id}`;
            if (check.kind === 'choice') {
                const answers = Object.assign(make('div', 'answers'), { role: 'group' });
                answers.setAttribute('aria-labelledby', name.id);
                Object.entries(check.options).forEach(([value, text]) => {
                    const button = makeButton('answer', text, () => set(value));
                    button.dataset.value = value;
                    answers.append(button);
                });
                el.append(name, answers);
                return el;
            }
            const box = make('label', 'field-box');
            const error = make('p', 'error');
            const dated = check.kind === 'date';
            const input = makeField(dated);
            input.setAttribute('aria-labelledby', name.id);
            // A weight that is emptied is asked again above
            const save = () => {
                if (input.value === current()[check.id]) { put(error, ''); return; }
                const problem = dated || input.value.trim() ? Rules.problem(current(), check.id, input.value) : '';
                put(error, problem);
                if (!problem) set(dated || !input.value.trim() ? input.value : Rules.pounds(Rules.weight(input.value)));
            };
            // A date that is being typed already counts as changed after each digit, so that one is saved on the way out.
            // One that is picked from the calendar is saved at once.
            let typing = false;
            input.addEventListener('pointerdown', () => { typing = false; });
            input.addEventListener('keydown', event => {
                if (event.key === 'Enter') input.blur();
                else if (event.key !== 'Tab') typing = dated;
            });
            input.addEventListener('change', () => { if (!typing) save(); });
            input.addEventListener('blur', () => { if (typing) { typing = false; save(); } });
            box.append(input, ...(dated ? [] : [make('span', '', 'lb')]));
            el.append(name, box, error);
            return el;
        } };
    }

    function renderFacts(c, facts) {
        const known = facts.steps.filter(step => step.fact);
        if (!known.some(step => step.title === editing)) editing = '';
        const fresh = keyed($('facts'), known.map(step => ({ key: `${c.id}|${step.title}`, build: () => buildFact(step.title) })));
        const changed = [];
        known.forEach((step, i) => {
            const el = $('facts').children[i];
            const open = editing === step.title;
            const text = el.querySelector('.fact-text');
            if (text.textContent !== step.fact) { if (text.textContent) changed.push(el); text.textContent = step.fact; }
            el.classList.toggle('open', open);
            el.querySelector('.fact-head').setAttribute('aria-expanded', open);
            const edit = el.querySelector('.fact-edit');
            edit.hidden = !open;
            keyed(edit, open ? step.done.map(check => editItem(check, c)) : []);
            if (open) step.done.forEach((check, n) => {
                const part = edit.children[n];
                part.querySelectorAll('[data-value]').forEach(button => button.setAttribute('aria-pressed', button.dataset.value === c[check.id]));
                const input = part.querySelector('.field-box input');
                if (input && document.activeElement !== input && !part.querySelector('.error').textContent) input.value = c[check.id];
            });
        });
        return { fresh, changed };
    }


    /* ---------- Motion ---------- */

    const EASE = 'cubic-bezier(.2, .8, .2, 1)';
    const grow = (el, from) => {
        const to = el.offsetHeight;
        if (from !== to) el.animate([{ height: `${from}px`, overflow: 'clip' }, { height: `${to}px`, overflow: 'clip' }], { duration: 240, easing: EASE });
    };


    /* ---------- Export to Excel ---------- */

    const PEND = 'sitClearingExportPend';       // whether the last export had the ones that are SIT PEND
    const plural = (count, one, more) => `${count} ${count === 1 ? one : more}`;
    const inGroup = id => cards.filter(c => Rules.read(c).group === id);
    const exported = () => [...inGroup('cleared'), ...($('export-pend').checked ? inGroup('pend') : [])];
    let sent = [];      // the cleared ones in the file that was just made

    function renderExport() {
        const cleared = inGroup('cleared').length;
        const pend = inGroup('pend').length;
        const left = cards.filter(c => c.arrived && !c.submitted);
        put($('export-cleared'), cleared ? `${plural(cleared, 'cleared shipment', 'cleared shipments')} will be in the file.` : 'No shipments are cleared yet.');
        $('export-pend-row').hidden = !pend;
        put($('export-pend-text'), `Also add ${plural(pend, 'shipment that is', 'shipments that are')} SIT PEND`);
        $('export-left').hidden = !left.length;
        const names = left.slice(0, 5).map(c => c.name).join(', ') + (left.length > 5 ? ` and ${left.length - 5} more` : '');
        put($('export-left'), `Arrived, but not submitted for SIT yet: ${names}`);
        $('export-go').disabled = !exported().length;
    }

    $('export-open').addEventListener('click', () => {
        try { $('export-pend').checked = localStorage.getItem(PEND) === 'yes'; } catch { /* stays off */ }
        $('export-pick').hidden = false;
        $('export-done').hidden = true;
        $('export').setAttribute('aria-labelledby', 'export-title');
        renderExport();
        $('export').showModal();
        ($('export-go').disabled ? $('export').querySelector('[data-close]') : $('export-go')).focus();
    });
    $('export-pend').addEventListener('change', () => {
        try { localStorage.setItem(PEND, $('export-pend').checked ? 'yes' : 'no'); } catch { /* asked again next time */ }
        renderExport();
    });
    $('export').querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => $('export').close()));

    $('export-go').addEventListener('click', () => {
        const rows = exported();
        if (!rows.length) return;
        sent = rows.filter(c => c.approved).map(c => c.id);
        const name = `${EXPORT_FILE.replace('{today}', Rules.isoDay(Date.now()))}.xlsx`;
        const file = Excel.file('Cleared for SIT', EXPORT, rows.map(c => EXPORT.map(({ value }) => Rules.column(c, value))));
        const link = Object.assign(make('a'), { href: URL.createObjectURL(file), download: name });
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);

        put($('export-done-title'), `${plural(rows.length, 'shipment', 'shipments')} exported`);
        put($('export-file'), `Look for “${name}” in your downloads.${sent.length ? ' Once you have checked it, you can take the cleared ones off the list.' : ''}`);
        $('export-remove').hidden = !sent.length;
        put($('export-remove'), `Remove ${sent.length} cleared`);
        $('export-pick').hidden = true;
        $('export-done').hidden = false;
        $('export').setAttribute('aria-labelledby', 'export-done-title');
        $('export-done-title').focus();
    });
    $('export-remove').addEventListener('click', () => {
        const gone = cards.filter(c => sent.includes(c.id) && Rules.read(c).group === 'cleared');
        $('export').close();
        if (gone.length) removeCards(gone, `Removed ${plural(gone.length, 'cleared shipment', 'cleared shipments')}.`);
    });


    /* ---------- Showing it all ---------- */

    function renderCard(c, moving) {
        const facts = Rules.read(c);
        const boxes = [$('now'), $('waits'), $('facts')];
        const before = boxes.map(el => el.offsetHeight);
        if (document.activeElement !== $('name')) $('name').value = c.name;

        put($('status'), Rules.words(STATUS[facts.status], c));
        $('status').classList.toggle('error', facts.late);

        const mode = facts.next ? 'next' : facts.waits.length ? 'waiting' : 'cleared';
        $('now').dataset.mode = mode;
        const items = facts.next ? [askItem(facts.next, c, false)] : facts.waits.map(check => askItem(check, c, true));
        if (mode === 'cleared') items.push({ key: `${c.id}|cleared`, build: () => { const el = make('div', 'ask'); el.append(make('h2', 'ask-title', 'Cleared for SIT'), make('p', 'ask-hint')); return el; } });
        // Nothing left to do here, so the way to the next shipment that needs something
        const other = !facts.next && inOrder(cards.filter(another => another !== c && Rules.read(another).group === 'todo'), Rules.read)[0];
        if (other) items.push({ key: `go|${other.id}|${other.name}`, build: () => { const el = make('div', 'ask'); el.append(makeButton('answer main go', `Next: ${other.name}`, () => goTo(other)), make('p', 'ask-hint')); return el; } });
        const fresh = keyed($('asks'), items);
        setKeys();
        $('now').setAttribute('aria-labelledby', $('asks').querySelector('.ask-title').id || 'name-label');
        $('undo').hidden = !history.get(c.id)?.length;
        $('later').hidden = facts.open.length < 2;

        keyed($('waits'), facts.next ? facts.waits.map(check => askItem(check, c, true)) : []);
        const rows = renderFacts(c, facts);

        const done = facts.steps.filter(step => step.state === 'done').length;
        keyed($('pips'), facts.steps.map(step => ({ key: step.title, build: () => make('i') })));
        facts.steps.forEach((step, i) => { $('pips').children[i].dataset.state = step.state; });
        $('pips').setAttribute('aria-label', `${done} of ${facts.steps.length} steps done`);

        if (!moving || still.matches) return;
        boxes.forEach((el, i) => grow(el, before[i]));
        fresh.forEach(el => el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: EASE }));
        // The highlighter passes over what was just filled in
        const marker = getComputedStyle(document.documentElement).getPropertyValue('--flash');
        [...rows.fresh, ...rows.changed].forEach(el => el.firstChild.animate([{ background: marker }, { background: 'transparent' }], { duration: 900, easing: 'ease-in' }));
    }

    function render(moving) {
        const was = openId;
        openId = location.hash.slice(1);
        // Side by side there is always a card to show. It stays open when it moves to another group.
        if (!current() && wide.matches && cards.length) {
            renderList();
            openId = document.querySelector('.group:not([hidden]) .item-link').hash.slice(1);
            location.replace(`#${openId}`);
        }
        if (was !== openId) editing = '';
        const c = current();
        document.body.dataset.view = c ? 'card' : 'list';
        $('stage').hidden = !c;
        $('empty').hidden = cards.length > 0;
        if (c) renderCard(c, moving === true && was === openId);
        renderList();
    }

    addEventListener('hashchange', () => {
        if (location.hash.slice(1) === openId) return;
        // What is being changed belongs to the card that is closing
        if ($('stage').contains(document.activeElement)) document.activeElement.blur();
        render();
        scrollTo(0, 0);
    });
    setInterval(render, 20000);     // for a docs team that has run out of time, and a day that has passed
    wide.addEventListener('change', render);
    render();
    if (!cards.length) $('add-name').focus();
})();
