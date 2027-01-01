/* THE COLORS PANEL
   Opens from the button beside Export to Excel. What is chosen shows on the page at once.
   The color sets are in data/looks.js, and what is made of them is in js/look.js. */
(() => {
    const $ = id => document.getElementById(id);
    const panel = $('colors');

    // One tile for each color set, and one for the visitor's own colors: a small card on its background
    const tiles = [...LOOKS, { id: 'custom', name: 'Custom' }].map(({ id, name }) => {
        const tile = document.createElement('label');
        const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'look', value: id, className: 'vh' });
        const picture = Object.assign(document.createElement('span'), { className: 'look-pic' });
        picture.append(document.createElement('i'));
        tile.className = 'look';
        tile.append(input, picture, Object.assign(document.createElement('span'), { className: 'look-name', textContent: name }));
        let pressed = false;
        tile.addEventListener('pointerdown', () => { pressed = true; });
        input.addEventListener('change', () => {
            const first = id === 'custom' && !Look.own && pressed;
            Look.choose({ look: id });
            // Without colors of their own yet, they are asked for one right away
            if (first) try { $('own-next').showPicker(); } catch { /* the two buttons below do the same */ }
        });
        $('looks').append(tile);
        return { id, input, picture };
    });
    const shades = [...document.querySelectorAll('input[name="shade"]')];
    shades.forEach(input => input.addEventListener('change', () => Look.choose({ shade: input.value })));

    // Changing a color starts from the set that is showing, and makes it the visitor's own
    const wells = ['next', 'page'].map(name => [name, $(`own-${name}`)]);
    wells.forEach(([name, input]) => input.addEventListener('input', () => {
        const { next, page } = Look.picked();
        Look.choose({ look: 'custom', own: { next, page, [name]: input.value } });
    }));

    function draw() {
        const dark = Look.isDark();
        tiles.forEach(({ id, input, picture }) => {
            const own = id === 'custom' ? Look.own || Look.picked() : LOOKS.find(look => look.id === id);
            const { page, card, next } = Look.colors(own, dark);
            input.checked = Look.look === id;
            picture.classList.toggle('blank', id === 'custom' && !Look.own);
            Object.entries({ page, card, next }).forEach(([name, value]) => picture.style.setProperty(`--${name}`, value));
        });
        $('colors-hint').textContent = `Change either one to make your own. ${dark ? 'Dark keeps only a touch of the background.' : 'Words adjust to stay easy to read.'}`;
        shades.forEach(input => { input.checked = input.value === Look.shade; });
        wells.forEach(([name, input]) => { if (input.value !== Look.picked()[name]) input.value = Look.picked()[name]; });
    }
    Look.watch(draw);
    draw();

    // Under its button, over the list, so the card stays in view. On a phone it comes up from the bottom, in styles.css.
    function place() {
        const button = $('colors-open').getBoundingClientRect();
        const list = document.querySelector('.list-head').getBoundingClientRect();
        panel.style.setProperty('--top', `${Math.round(button.bottom + 8)}px`);
        panel.style.setProperty('--left', `${Math.round(list.left)}px`);
    }
    panel.addEventListener('beforetoggle', event => { if (event.newState === 'open') place(); });
    addEventListener('resize', place);
    panel.addEventListener('toggle', event => { if (event.newState === 'open') panel.querySelector('input[name="shade"]:checked').focus({ preventScroll: true }); });
})();
