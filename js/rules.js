/* THE RULES
   Decides, for one card, which checks are done, which can be done now and who is being waited on.
   Nothing here touches the page. The words are in data/steps.js.

   Each check can have:
     shown   whether it belongs on this card at all (always, if left out)
     done    whether it is finished
     ready   whether it can be done yet (always, if left out)
     waits   true while someone else has to act, so the card moves on to the next thing that can be done
     late    true when that has taken too long, so it is the rep's turn again */
const Rules = (() => {
    const DOCS_MINUTES = 30;    // how long the docs team gets to enter a weight
    const docsDue = c => c.docsAt + DOCS_MINUTES * 60000;

    // 4200, 4,200 and "4200 lbs" are all 4200. Anything else isn't a weight.
    function weight(text) {
        const digits = String(text ?? '').trim().replace(/\s*(lbs?\.?|pounds?)$/i, '').replace(/[,\s]/g, '');
        return /^\d{1,6}$/.test(digits) && Number(digits) > 0 ? Number(digits) : null;
    }
    const pounds = number => number.toLocaleString('en-US');

    // The weight that is entered: from the start, by docs, or by the rep with the hauler's weight
    function entered(c) {
        if (!c.notEntered) return weight(c.weight);
        if (c.docs === 'yes') return weight(c.docsWeight);
        return c.docs === 'no' && c.entered ? weight(c.haulerWeight) : null;
    }
    const split = c => c.load === 'split' && Boolean(entered(c));
    const short = c => split(c) && c.allPortions === 'no';      // it leaves a portion out
    const corrected = c => short(c) && c.flagged ? weight(c.correctedWeight) : null;
    const total = c => corrected(c) ?? entered(c);
    const portion = c => { const net = weight(c.portionWeight); return net && net < total(c) ? net : null; };
    const allThere = c => split(c) && (c.allPortions === 'yes' || Boolean(corrected(c)));

    // DPS takes an arrival only with the weight entered, and for a split also the net weight of the portion
    const weightDone = c => c.load === 'whole' ? Boolean(entered(c)) : allThere(c) && Boolean(portion(c));

    // The DA it ends up at: the correct one, one the planner confirmed, or the correct one after all
    const sentOn = c => c.da === 'wrong' && c.planner === 'denied';
    const moved = c => c.da === 'wrong' && (c.planner === 'confirmed' || (sentOn(c) && c.driverThere));
    const unapproved = c => c.da === 'unapproved' || (moved(c) && c.daApproved === 'no');
    const daDone = c => c.da === 'ok' || (moved(c) && c.daApproved === 'yes') || (unapproved(c) && c.rerouted);

    const reweigh = c => c.reweigh === 'known' || (c.reweigh === 'needed' && c.advised);
    const reweighDone = c => c.reweigh === 'no' || (reweigh(c) && Boolean(weight(c.heavyWeight)));

    const RULES = {
        arrived:         { done: c => c.arrived, waits: () => true },

        notEntered:      { done: c => c.notEntered, shown: c => c.notEntered },
        weight:          { done: c => Boolean(weight(c.weight)), shown: c => !c.notEntered },
        docs:            { done: c => Boolean(c.docs), shown: c => c.notEntered },
        docsWeight:      { done: c => Boolean(weight(c.docsWeight)), shown: c => c.notEntered && c.docs === 'yes', waits: () => true, late: (c, now) => now >= docsDue(c) },
        haulerWeight:    { done: c => Boolean(weight(c.haulerWeight)), shown: c => c.notEntered && c.docs === 'no', waits: c => c.haulerAsked },
        entered:         { done: c => c.entered, shown: c => c.notEntered && c.docs === 'no', ready: c => Boolean(weight(c.haulerWeight)) },
        load:            { done: c => Boolean(c.load) },
        allPortions:     { done: c => Boolean(c.allPortions), shown: split },
        flagged:         { done: c => c.flagged, shown: short },
        correctedWeight: { done: c => Boolean(weight(c.correctedWeight)), shown: c => short(c) && c.flagged, waits: () => true },
        portionWeight:   { done: c => Boolean(portion(c)), shown: allThere },

        da:              { done: c => Boolean(c.da) },
        planner:         { done: c => Boolean(c.planner), shown: c => c.da === 'wrong', waits: c => c.plannerAsked },
        driverTold:      { done: c => c.driverTold, shown: sentOn },
        driverThere:     { done: c => c.driverThere, shown: sentOn, ready: c => c.driverTold, waits: () => true },
        daApproved:      { done: c => Boolean(c.daApproved), shown: moved },
        rerouteAsked:    { done: c => c.rerouteAsked, shown: unapproved },
        rerouted:        { done: c => c.rerouted, shown: unapproved, ready: c => c.rerouteAsked, waits: () => true },

        // These two remember whether it was a whole or a split. If that answer changes, they have to be done again.
        toldService:     { done: c => Boolean(c.load) && c.toldService === c.load, ready: c => Boolean(c.load) },
        arrivedDps:      { done: c => Boolean(c.load) && c.arrivedDps === c.load, ready: c => weightDone(c) && daDone(c) },

        reweigh:         { done: c => Boolean(c.reweigh) },
        advised:         { done: c => c.advised, shown: c => c.reweigh === 'needed' },
        heavyWeight:     { done: c => Boolean(weight(c.heavyWeight)), shown: reweigh, waits: c => c.heavyAsked },

        offload:         { done: c => c.offload, ready: c => daDone(c) && reweighDone(c) },
        submitted:       { done: c => c.submitted, ready: c => RULES.arrivedDps.done(c) },
        pend:            { done: c => c.pend, ready: c => c.submitted },
        approved:        { done: c => c.approved, ready: c => c.pend, waits: () => true }
    };
    const REMEMBERS_LOAD = ['toldService', 'arrivedDps'];
    const ASKED = ['haulerAsked', 'plannerAsked', 'heavyAsked'];        // someone has been asked and hasn't answered

    const CHECKS = STEPS.flatMap(step => step.checks);

    // A new card, with every check still open. Also puts right what a damaged or older saved card lacks.
    function card(saved) {
        const old = saved.arrived !== undefined && saved.da === undefined ? fromFirstVersion(saved) : saved;
        const c = { id: old.id, name: old.name, added: old.added, docsAt: Number(old.docsAt) || 0 };
        c.later = (Array.isArray(old.later) ? old.later : []).filter(id => RULES[id]);
        ASKED.forEach(id => { c[id] = old[id] === true; });
        CHECKS.forEach(({ id, kind, options }) => {
            const value = old[id];
            if (REMEMBERS_LOAD.includes(id)) c[id] = ['whole', 'split'].includes(value) ? value : '';
            else if (kind === 'box') c[id] = value === true;
            else if (kind === 'choice') c[id] = Object.hasOwn(options, value || '') ? value : '';
            else c[id] = typeof value === 'string' ? value : '';
        });
        return c;
    }

    // Sheets saved before 2.0.0, when each answer had its own checkbox. A split has to be told its whole weight again.
    function fromFirstVersion(s) {
        const yes = value => value === true || value === 'yes';
        const whole = s.load === 'whole' ? s.wholeWeight : '';
        const late = s.weightIn === 'no';
        return {
            ...s,
            notEntered: late, weight: late ? '' : whole,
            docsWeight: late && s.docs === 'yes' && s.entered ? whole : '',
            haulerWeight: late && s.docs === 'no' && s.entered ? whole : '',
            da: !s.daCorrect ? '' : !yes(s.daCorrect) ? 'wrong' : yes(s.daApproved) ? 'ok' : s.daApproved === 'no' ? 'unapproved' : '',
            reweigh: s.reweigh === 'yes' ? (s.advised ? 'known' : 'needed') : s.reweigh,
            heavyAsked: s.asked
        };
    }

    function change(c, id, value) {
        const before = c[id];
        c[id] = value;
        c.later = c.later.filter(other => other !== id);
        if (before === value) return;
        if (id === 'docs') Object.assign(c, { docsAt: value === 'yes' ? Date.now() : 0, docsWeight: '' });
        // "All portions" was answered for the weight as it was. A first weight leaves it alone.
        if (before && ['notEntered', 'docs', 'weight', 'docsWeight', 'haulerWeight'].includes(id)) Object.assign(c, { allPortions: '', flagged: false, correctedWeight: '' });
        if (id === 'allPortions') Object.assign(c, { flagged: false, correctedWeight: '' });
        // SIT approval belongs to one facility. Once it may be another one, it has to be checked again.
        if (['da', 'planner', 'driverThere'].includes(id)) Object.assign(c, { daApproved: '', rerouteAsked: false, rerouted: false });
        if (id === 'da') Object.assign(c, { planner: '', plannerAsked: false });
        if (['da', 'planner'].includes(id)) Object.assign(c, { driverTold: false, driverThere: false });
    }

    // Puts the words of this shipment into a text from steps.js
    const words = (text, c, value) => text
        .replace('{load}', c.load || 'shipment')
        .replace('{weight}', () => pounds(total(c) || 0))
        .replace('{net}', () => pounds((c.load === 'split' ? portion(c) : total(c)) || 0))
        .replace('{hauler}', () => pounds(weight(c.haulerWeight) || 0))
        .replace('{value}', () => pounds(weight(value) || 0));

    function factOf(check, c) {
        const text = typeof check.fact === 'string' ? check.fact : check.fact?.[c[check.id]];
        return text ? words(text, c, c[check.id]) : '';
    }

    // Each check is hidden, done, held, waiting or open. What to do next is the first open one,
    // or the one put off longest ago when all of them were put off.
    function read(c, now = Date.now()) {
        const checks = {};
        const open = [];
        const waits = [];
        CHECKS.forEach(check => {
            const rule = RULES[check.id];
            const late = Boolean(rule.late?.(c, now));
            const state = rule.shown && !rule.shown(c) ? 'hidden'
                : rule.done(c) ? 'done'
                : (!c.arrived && check.id !== 'arrived') || (rule.ready && !rule.ready(c)) ? 'held'
                : rule.waits?.(c) && !late ? 'waiting' : 'open';
            checks[check.id] = state;
            if (state === 'waiting') waits.push(check);
            if (state === 'open') open.push(late ? { ...check, ask: check.late } : check);
        });
        const next = [...open].sort((a, b) => c.later.indexOf(a.id) - c.later.indexOf(b.id))[0] || null;

        const steps = STEPS.map(step => {
            const seen = step.checks.filter(check => checks[check.id] !== 'hidden');
            const fact = seen.filter(check => checks[check.id] === 'done').map(check => factOf(check, c)).filter(Boolean).join(', ');
            return {
                title: step.title,
                fact: fact.charAt(0).toUpperCase() + fact.slice(1),
                done: seen.filter(check => checks[check.id] === 'done'),
                state: seen.every(check => checks[check.id] === 'done') ? 'done' : seen.some(check => checks[check.id] === 'waiting') ? 'waiting' : ''
            };
        });

        const group = next ? 'todo'
            : !waits.length ? 'cleared'
            : !c.arrived ? 'coming'
            : waits.length === 1 && waits[0].id === 'approved' ? 'pend' : 'waiting';
        return { checks, open, next, waits, steps, group, short: short(c) && !corrected(c) };
    }

    // Why a typed weight can't be used, or nothing if it can
    function problem(c, id, text) {
        if (!weight(text)) return 'Numbers only, like 4200';
        if (id === 'portionWeight' && weight(text) >= total(c)) return `This portion has to be less than ${pounds(total(c))} lb`;
        return '';
    }

    return { weight, pounds, card, change, read, words, problem, docsDue, CHECKS, REMEMBERS_LOAD };
})();
