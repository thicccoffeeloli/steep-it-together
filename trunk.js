// The trunk look: decoration on top of the unchanged app. Nothing here saves your log.
(function() {
    const $ = function(s) { return document.querySelector(s); };
    function make(tag, attrs, html) {
        const el = document.createElement(tag);
        Object.keys(attrs || {}).forEach(function(k) { el.setAttribute(k, attrs[k]); });
        if (html) el.innerHTML = html;
        return el;
    }
    const svg = function(body) { return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">' + body + '</svg>'; };
    const ICONS = {
        cold: svg('<path d="M12 2v20M3.300 7l17.400 10M3.300 17L20.700 7M9 3l3 3 3-3M9 21l3-3 3 3"/>'),
        hot: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'),
        stovetop: svg('<path d="M2 11h13v6a2 2 0 01-2 2H4a2 2 0 01-2-2zM15 13h8M3 11c1-4 10-4 11 0M8.500 8V6"/>')
    };
    const stage = $('#stage');
    const panel = $('#ingredients-panel');

    // scale the board (900 tall, 1440 or more wide) to the window
    const phone = window.matchMedia('(max-width: 800px) and (pointer: coarse)');
    function fit() {
        if (document.documentElement.classList.contains('rooms')) return; // rooms.js places the board
        if (phone.matches) { stage.style.transform = ''; return; }
        // Not innerWidth/innerHeight: on a touch screen those grow to include the
        // 1440px board itself, which would leave it unshrunk and cut off.
        const winW = document.documentElement.clientWidth, winH = document.documentElement.clientHeight;
        // A wide window gets a wider case: the first and third panels share the extra.
        const extra = Math.round(Math.min(560, Math.max(0, winW / winH * 900 - 1440)));
        const root = document.documentElement.style;
        root.setProperty('--L', Math.round(extra / 2) + 'px');
        root.setProperty('--R', extra - Math.round(extra / 2) + 'px');
        const W = 1440 + extra;
        const s = Math.min(winW / W, winH / 900);
        stage.style.transform = 'translate(' + Math.max(0, (winW - W * s) / 2) + 'px,' + Math.max(0, (winH - 900 * s) / 2) + 'px) scale(' + s + ')';
    }
    window.addEventListener('resize', fit);
    stage.prepend($('#case-title'), $('.books'));
    fit();

    [['#cauldron-hot-btn', 'hot'], ['#cauldron-cold-btn', 'cold'], ['#cauldron-stove-btn', 'stovetop'],
     ['#hot-tab', 'hot'], ['#cold-tab', 'cold'], ['#stovetop-tab', 'stovetop']].forEach(function(p) {
        const b = $(p[0]);
        b.setAttribute('aria-label', p[1]);
        b.innerHTML = ICONS[p[1]] + (b.closest('#temp-tabs') ? '<small>' + { hot: 'Hot', cold: 'Cold', stovetop: 'Stove' }[p[1]] + '</small>' : '');
    });
    ['#brew-btn', '#clear-btn'].forEach(function(id) {
        const b = $(id);
        b.insertAdjacentHTML('beforeend', '<span class="lever" aria-hidden="true"><i></i></span>');
        b.addEventListener('click', function() { b.classList.remove('pulled'); void b.offsetWidth; b.classList.add('pulled'); });
    });
    const die = $('#random-brew-btn');
    die.addEventListener('click', function() { die.classList.remove('rolled'); void die.offsetWidth; die.classList.add('rolled'); });

    // sticky note with - and +
    const count = $('#random-count');
    stage.appendChild(make('span', { class: 'note' }));
    [['less', '−', -1], ['more', '+', 1]].forEach(function(d) {
        const b = make('button', { type: 'button', class: 'count-step ' + d[0], 'aria-label': d[0] + ' ingredients' });
        b.textContent = d[1];
        b.addEventListener('click', function() { count.value = Math.min(8, Math.max(1, (Number(count.value) || 1) + d[2])); });
        stage.appendChild(b);
    });
    const newOnly = $('.random-untried-label');
    Array.from(newOnly.childNodes).forEach(function(n) { if (n.nodeType === 3) n.textContent = n.textContent.trim() ? 'New only' : ''; });

    // the Drink card's notes heading
    const head = make('span', { class: 'notes-head' });
    head.textContent = 'Notes';
    $('#drink-room').appendChild(head);
    const about = make('span', { class: 'notes-head about-head' });
    about.textContent = 'Description';
    $('#drink-room').appendChild(about);
    $('#drink-description').placeholder = 'How does it taste?';
    $('#drink-notes').placeholder = '• add a note';
    $('#drink-name').placeholder = 'Drink Name';

    // method colour for the crystals
    const syncMethod = function() {
        const on = $('#temp-tabs .active') || $('#cauldron-temp-select .active');
        stage.dataset.method = on ? on.dataset.temp : 'hot';
    };
    new MutationObserver(syncMethod).observe($('#temp-tabs'), { subtree: true, attributes: true, attributeFilter: ['class'] });
    syncMethod();

    // ingredients in the pot shrink past six
    const pot = $('#cauldron');
    new MutationObserver(function() {
        const n = pot.children.length;
        pot.style.setProperty('--in-pot', (n <= 4 ? 70 : n <= 6 ? 62 : n <= 12 ? 48 : 36) + 'px');
    }).observe(pot, { childList: true });

    // Run something of ours straight after one of the app's own functions.
    function after(name, extra) {
        const own = window[name];
        window[name] = function() { const r = own.apply(this, arguments); extra(); return r; };
    }

    // anything saved counts as brewed, even with an empty description
    window.comboIsTried = function() { return true; };

    // the app rebuilds the whole ingredient list on every change; keep the drum where it was
    const rebuild = window.buildIngredientsPanel;
    window.buildIngredientsPanel = function() {
        const at = panel.scrollTop;
        rebuild();
        panel.scrollTop = at;
    };

    // long drink names shrink to fit the line; hover shows the whole name
    const nameBox = $('#drink-name');
    function fitName() {
        nameBox.style.fontSize = '';
        for (let size = 26; size >= 12 && nameBox.value; size--) {
            nameBox.style.fontSize = size + 'px';
            if (nameBox.scrollWidth <= nameBox.clientWidth) break;
        }
        nameBox.title = nameBox.value;
    }
    after('showOutputForCurrentTab', fitName);
    after('resetDrinkOutput', fitName);
    nameBox.addEventListener('input', fitName);
    updateTempTabs(); // the app starts on Hot; show it on the dials and ribbons too

    $('#drink-tryagain-btn').innerHTML = svg('<path d="M20 11a8 8 0 10-2 6M20 5v6h-6"/>');
    $('#drink-image-upload-btn').innerHTML = svg('<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>');
    $('#drink-image-remove-btn').innerHTML = svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>');

    // ----- Potential pairings: one shelf per ingredient in the pot -----
    // Same rules as the app's own renderPotentialPairings (pairings, blocked
    // pairs, the under-7 rule, A-Z order), but kept apart by ingredient. So
    // adding or removing a name changes that shelf's ingredient only.
    function linkPair(item, name, on) {
        [[item, name], [name, item]].forEach(function(p) {
            const list = pairings[p[0]] || (pairings[p[0]] = []);
            const at = list.indexOf(p[1]);
            if (on && at === -1) list.push(p[1]);
            if (!on && at !== -1) list.splice(at, 1);
        });
        savePairings();
        renderPotentialPairings();
    }
    function pairShelf(item, i) {
        const names = Array.from(new Set(pairings[item] || [])).filter(function(other) {
            return !cauldronItems.includes(other) && pairingSuggestionAllowed(item, other);
        }).sort(alphabeticalCompare);
        const shelf = make('div', { class: 'pair-shelf' });
        shelf.dataset.name = item;
        const top = make('div', { class: 'pair-shelf-top' });
        const icon = make('img', { alt: '' });
        icon.src = displayIconSrc(item) + '?v=' + iconCacheBust;
        usePlaceholderOnError(icon);
        const title = make('span', {});
        title.textContent = item;
        top.append(icon, title);
        shelf.appendChild(top);

        names.forEach(function(name) {
            const color = categoryColorHex(categoryOfIngredient(name) || 'Uncategorized');
            const chip = make('span', { class: 'pairing-chip' });
            chip.style.setProperty('--chip-color', color);
            chip.style.setProperty('--chip-text-color', categoryPillTextColor(color));
            const label = make('span', { title: 'Add to cauldron' });
            label.textContent = name;
            label.addEventListener('click', function() { addToCauldron(name); });
            const off = make('span', { class: 'pairing-remove', title: 'Not a pairing for ' + item });
            off.textContent = '×';
            off.addEventListener('click', function() { linkPair(item, name, false); });
            chip.append(label, off);
            shelf.appendChild(chip);
        });
        if (!names.length) {
            const none = make('span', { class: 'pair-none' });
            none.textContent = 'No pairings yet';
            shelf.appendChild(none);
        }

        const form = make('div', { class: 'pairing-add-form' });
        const options = make('datalist', { id: 'pair-options-' + i });
        getAllIngredientNames().forEach(function(name) {
            if (!cauldronItems.includes(name) && !names.includes(name)) options.appendChild(make('option', { value: name }));
        });
        const input = make('input', { type: 'text', list: 'pair-options-' + i, placeholder: 'Add pairing', 'aria-label': 'Add a pairing for ' + item });
        const add = make('button', { type: 'button', title: 'Add this pairing' });
        add.textContent = '+';
        add.addEventListener('click', function() {
            const value = input.value.trim();
            if (!value || value === item) return;
            if (!getAllIngredientNames().includes(value)) addNewIngredientToUncategorized(value);
            linkPair(item, value, true);
        });
        submitOnEnter(input, add);
        form.append(options, input, add);
        shelf.appendChild(form);
        return shelf;
    }
    window.renderPotentialPairings = function() {
        const box = $('#potential-pairings');
        const at = box.scrollTop;
        box.innerHTML = '';
        const blocked = buildBlockedPairsBox();
        if (blocked) box.appendChild(blocked);
        cauldronItems.forEach(function(item, i) { box.appendChild(pairShelf(item, i)); });
        for (let i = cauldronItems.length; i < 3; i++) {
            box.appendChild(make('div', { class: 'pair-shelf pair-unknown', 'aria-hidden': 'true' },
                '<b>?</b><svg width="80" height="30" viewBox="0 0 80 30"><path d="M8 8q32 26 64 0" stroke="#d9a441" stroke-width="7" fill="none" stroke-linecap="round"/></svg>'));
        }
        box.scrollTop = at;
    };
    renderPotentialPairings();

    // pairings arrows
    const pairs = $('#potential-pairings');
    [['▲', 222, -170, 'Roll pairings up'], ['▼', 816, 170, 'Roll pairings down']].forEach(function(a) {
        const b = make('button', { type: 'button', class: 'pair-arrow', style: 'top:' + a[1] + 'px', 'aria-label': a[3] });
        b.textContent = a[0];
        b.addEventListener('click', function() { pairs.scrollBy({ top: a[2], behavior: 'smooth' }); });
        stage.appendChild(b);
    });

    // cog board (Mode, Order) and wrench (colour refresh)
    const gear = '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M10 2h4l.5 3 1.7.7 2.500-1.800 2.800 2.800-1.800 2.500.7 1.700 3 .5v4l-3 .5-.7 1.700 1.800 2.500-2.800 2.800-2.500-1.800-1.700.7-.5 3h-4l-.5-3-1.700-.7-2.500 1.800-2.800-2.800 1.800-2.500-.7-1.700-3-.5v-4l3-.5.7-1.700-1.800-2.500 2.800-2.800 2.500 1.800 1.700-.7zM12 8.500a3.500 3.500 0 100 7 3.500 3.500 0 000-7z"/>';
    const cogBox = make('details', { id: 'cog-board' }, '<summary title="Mode and order">' + svg(gear) + '</summary><div class="board"></div>');
    const fixBox = make('details', { id: 'fix-board' }, '<summary title="Fixes">' + svg('<path d="M14.500 6.500a4 4 0 00-5 5L3 18l3 3 6.500-6.500a4 4 0 005-5l-3 3-3-3z"/>') + '</summary><div class="board"></div>');
    stage.appendChild(cogBox);
    stage.appendChild(fixBox);
    // right-clicking the hanging sign still offers "Add section"
    $('#sign').addEventListener('contextmenu', function(e) {
        e.preventDefault();
        e.stopPropagation(); // or the page's own "close the menu" listener shuts it straight away
        const h2 = panel.querySelector('h2');
        if (h2) h2.dispatchEvent(new MouseEvent('contextmenu', { clientX: e.clientX, clientY: e.clientY }));
    });

    // pulley: wheels, rope and grip follow the drum, and the grip drives it
    const grip = $('#grip');
    const TRAVEL = 436;
    function syncRope() {
        const max = panel.scrollHeight - panel.clientHeight;
        const y = (max > 0 ? panel.scrollTop / max : 0) * TRAVEL;
        grip.style.transform = 'translateY(' + y + 'px)';
        document.querySelectorAll('#pulley .wheel').forEach(function(w) { w.style.transform = 'rotate(' + (y / 24) + 'rad)'; });
        $('#pulley .twist1').style.strokeDashoffset = y;
        $('#pulley .twist2').style.strokeDashoffset = -y;
    }
    let held = null;
    grip.addEventListener('pointerdown', function(e) {
        held = { y: e.clientY, top: panel.scrollTop };
        grip.setPointerCapture(e.pointerId);
        e.preventDefault();
    });
    grip.addEventListener('pointerup', function() { held = null; });
    grip.addEventListener('pointermove', function(e) {
        if (!held) return;
        const s = stage.getBoundingClientRect().width / stage.offsetWidth;
        panel.scrollTop = held.top + (e.clientY - held.y) / s / TRAVEL * (panel.scrollHeight - panel.clientHeight);
    });
    panel.addEventListener('scroll', syncRope, { passive: true });

    // collapse-all lever drives the app's own button
    const allLever = $('#all-lever');
    allLever.addEventListener('click', function() { const b = $('#toggle-all-btn'); if (b) b.click(); });

    let opened = false;
    function dress() {
        const search = panel.querySelector('input');
        if (search) search.placeholder = 'Search ingredients';
        // shelves start open, as drawn (the old page starts them shut)
        const start = !opened && panel.querySelector('.ingredient-section') && panel.querySelector('#toggle-all-btn');
        if (start) {
            opened = true;
            if (start.textContent.indexOf('Expand') !== -1) { start.click(); return; }
        }
        panel.classList.toggle('editing', panelMode === 'editing');
        const move = function(id, box, before) {
            if (phone.matches) return; // the phone layout keeps the app's own buttons
            const fresh = panel.querySelector('#' + id);
            if (!fresh) return;
            const old = box.querySelector('#' + id);
            if (old) old.replaceWith(fresh); else box.insertBefore(fresh, before ? box.querySelector(before) : null);
        };
        move('display-mode-btn', cogBox.querySelector('.board'), '#alpha-toggle-btn');
        move('alpha-toggle-btn', cogBox.querySelector('.board'));
        move('refresh-colors-btn', fixBox.querySelector('.board'));
        const all = panel.querySelector('#toggle-all-btn');
        if (all) allLever.classList.toggle('shut', all.textContent.indexOf('Expand') !== -1);
        panel.querySelectorAll('.ingredient-section').forEach(function(section) {
            if (section.querySelector('.charm')) return;
            const name = section.dataset.section;
            section.classList.toggle('folded', !section.querySelector('ul'));
            const data = (typeof ingredientsData !== 'undefined' ? ingredientsData : []).find(function(s) { return s.section === name; });
            if (!data || !data.items.length) return;
            section.appendChild(make('span', { class: 'charm-string' }));
            const img = make('img', { class: 'charm', alt: '', draggable: 'false' });
            img.src = displayIconSrc(data.items[0]);
            usePlaceholderOnError(img);
            section.appendChild(img);
        });
        syncRope();
    }
    new MutationObserver(dress).observe(panel, { childList: true });
    dress();
    // crossing between phone and desktop width: hand the buttons back and redraw
    phone.addEventListener('change', function() {
        document.querySelectorAll('.board > button').forEach(function(b) { b.remove(); });
        buildIngredientsPanel();
        fit();
        layoutRatingSlider();
    });

    // ----- stickers and doodles (saved by decor.js) -----
    const STICKERS = {
        dot: '<circle cx="20" cy="20" r="15" fill="#5f8f8b" stroke="#fff" stroke-width="3"/>',
        square: '<rect x="6" y="8" width="28" height="24" rx="5" fill="#a9473a" stroke="#fff" stroke-width="3"/>',
        triangle: '<path d="M20 6L35 32H5z" fill="#d9a441" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>'
    };
    const sticker = function(kind) { return '<svg viewBox="0 0 40 40" aria-hidden="true">' + STICKERS[kind] + '</svg>'; };
    const page = $('#drink-room');
    const room = stage;
    const shelf = make('div', { id: 'sticker-shelf' },
        ['dot', 'square', 'triangle'].map(function(k) {
            return '<button type="button" data-kind="' + k + '" title="Pick this sticker, then click the page">' + sticker(k) + '</button>';
        }).join('') + '<button type="button" data-kind="quill" title="Draw on the page"></button><button type="button" id="wipe-ink" hidden>Wipe drawing</button>');
    stage.appendChild(shelf);
    const layer = make('div', { id: 'deco-layer' });
    const canvas = make('canvas', {});
    layer.appendChild(canvas);
    stage.appendChild(layer);
    let tool = '';
    const readAll = Decor.stickers;
    const where = function() {
        const names = Array.from(document.querySelectorAll('#cauldron li')).map(function(li) { return li.dataset.name; }).sort();
        return names.join('|') + '#' + room.dataset.method;
    };
    function current() { return readAll()[where()] || { stickers: [], ink: '' }; }
    function store(change) {
        const all = readAll(), next = Object.assign(current(), change);
        if (next.stickers.length || next.ink) all[where()] = next; else delete all[where()];
        Decor.save();
    }
    let shown = null;
    function paint(force) {
        const key = where();
        if (!force && key === shown) return;
        shown = key;
        const deco = current();
        canvas.width = layer.clientWidth;
        canvas.height = layer.clientHeight;
        if (deco.ink) {
            const img = new Image();
            img.onload = function() { if (shown === key) canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height); };
            img.src = deco.ink;
        }
        layer.querySelectorAll('.stuck').forEach(function(s) { s.remove(); });
        deco.stickers.forEach(function(t, i) {
            const b = make('button', { type: 'button', class: 'stuck ' + t.kind, title: 'Peel off', style: 'left:' + t.x + '%;top:' + t.y + '%' }, sticker(t.kind));
            b.addEventListener('click', function(e) {
                e.stopPropagation();
                const list = current().stickers;
                list.splice(i, 1);
                store({ stickers: list });
                paint(true);
            });
            layer.appendChild(b);
        });
    }
    shelf.addEventListener('click', function(e) {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.id === 'wipe-ink') { store({ ink: '' }); paint(true); return; }
        pick( tool === b.dataset.kind ? '' : b.dataset.kind);
    });
    function pick(kind) {
        tool = kind;
        shelf.querySelectorAll('button').forEach(function(x) { x.classList.toggle('on', x.dataset.kind === tool); });
        layer.classList.toggle('active', !!tool);
        $('#wipe-ink').hidden = tool !== 'quill';
        paint(true);
    }
    // put the sticker or quill down: Escape, or a click anywhere off the page
    document.addEventListener('keydown', function(e) { if (e.key === 'Escape' && tool) pick(''); });
    document.addEventListener('pointerdown', function(e) {
        if (tool && !e.target.closest('#deco-layer, #sticker-shelf')) pick('');
    });
    const spot = function(e) {
        const r = canvas.getBoundingClientRect();
        return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height];
    };
    let pen = false;
    canvas.addEventListener('pointerdown', function(e) {
        const p = spot(e);
        if (tool === 'quill') {
            pen = true;
            canvas.setPointerCapture(e.pointerId);
            const ctx = canvas.getContext('2d');
            ctx.strokeStyle = '#3b2314';
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p[0], p[1]);
        } else if (tool) {
            const list = current().stickers;
            list.push({ kind: tool, x: (p[0] / canvas.width) * 100, y: (p[1] / canvas.height) * 100 });
            store({ stickers: list });
            paint(true);
        }
    });
    canvas.addEventListener('pointermove', function(e) {
        if (!pen) return;
        const p = spot(e), ctx = canvas.getContext('2d');
        ctx.lineTo(p[0], p[1]);
        ctx.stroke();
    });
    canvas.addEventListener('pointerup', function() {
        if (!pen) return;
        pen = false;
        store({ ink: canvas.toDataURL() });
    });
    new MutationObserver(function() { paint(); }).observe($('#cauldron'), { childList: true });
    new MutationObserver(function() { paint(); }).observe(room, { attributes: true, attributeFilter: ['data-method'] });
    window.addEventListener('resize', function() { paint(true); fitName(); });
    paint();
    Decor.ready.then(function() { paint(true); });
})();
