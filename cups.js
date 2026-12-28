// ----- Make-your-own drink picture: cup, glass or mug, and the drink's colour -----
// Kept per drink (what is in the pot + method), saved by decor.js.
(function() {
    const LINE = 'stroke="#3b2314" stroke-width="3"';
    const EXTRA = '<path d="M46 24q-10-10 0-20M64 24q-10-10 0-20M80 24q-10-10 0-20" fill="none" stroke="#b9832f" stroke-width="3" stroke-linecap="round"/>';
    const DISH = '<ellipse cx="62" cy="96" rx="52" ry="6" fill="#d9a441"/>';
    const SHAPES = {
        cup: function(c) { return '<path d="M26 32h70v24a35 35 0 01-70 0z" fill="#fff8e8" ' + LINE + '/><path d="M96 40q24-2 20 16t-28 14" fill="none" ' + LINE + '/><path d="M32 42h58v10a29 29 0 01-58 0z" fill="' + c + '"/>'; },
        glass: function(c) { return '<path d="M34 28h56l-8 66H42z" fill="#fff8e8" ' + LINE + '/><path d="M38 44h48l-6 46H44z" fill="' + c + '"/><path d="M70 40L96 8" stroke="#a9473a" stroke-width="5"/>'; },
        mug: function(c) { return '<rect x="28" y="30" width="64" height="64" rx="10" fill="#fff8e8" ' + LINE + '/><path d="M92 44q28 0 24 22t-26 16" fill="none" ' + LINE + '/><rect x="34" y="36" width="52" height="16" rx="5" fill="' + c + '"/>'; }
    };
    const COLORS = [['', 'Brew colour'], ['#c0662b', 'Amber'], ['#a9473a', 'Berry'], ['#8fb36a', 'Green'], ['#e9d7b0', 'Milky']];
    const USUAL = { hot: 'cup', cold: 'glass', stovetop: 'mug' };
    const img = document.getElementById('drink-image');

    function brewColor() {
        const m = cauldronItems.length ? mixCauldronColor() : null;
        return m ? 'rgb(' + [m.r, m.g, m.b].map(Math.round).join(',') + ')' : '#d9a441';
    }
    function draw(shape, color, steam) {
        const body = (steam && shape !== 'glass' ? EXTRA : '') + DISH + SHAPES[shape](color || brewColor());
        return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -6 136 114" width="272" height="228">' + body + '</svg>');
    }
    const all = Decor.cups;
    function where() { return cauldronItems.slice().sort().join('|') + '#' + outputTemp; }
    function put(cup) {
        const cups = all();
        if (cup) cups[where()] = cup; else delete cups[where()];
        Decor.save();
        updateDrinkImage();
        refresh();
    }

    // The app tries your photo first and falls back to a stock drawing. When you
    // have made a cup for this drink, that is the fallback instead.
    const own = window.updateDrinkImage;
    let photo = false;
    window.updateDrinkImage = function() {
        own();
        photo = false;
        const cup = cauldronItems.length ? all()[where()] : null;
        const stock = img.onerror, loaded = img.onload;
        img.onload = function() { photo = img.getAttribute('src').indexOf('data:image/svg') !== 0 && img.getAttribute('src').indexOf('drink-' + outputTemp + '.svg') !== 0; if (loaded && photo) loaded(); refresh(); };
        if (!cup || !stock) return;
        img.onerror = function() {
            stock();
            img.src = draw(cup.shape, cup.color, outputTemp !== 'cold');
        };
    };

    const pencil = document.createElement('button');
    pencil.type = 'button';
    pencil.className = 'cup-edit-btn';
    pencil.title = 'Draw your own cup';
    pencil.setAttribute('aria-label', 'Draw your own cup');
    pencil.setAttribute('aria-expanded', 'false');
    pencil.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3"/></svg>';
    document.querySelector('.output-picture').appendChild(pencil);

    const box = document.createElement('div');
    box.id = 'cup-editor';
    box.hidden = true;
    box.innerHTML = '<p class="cup-photo-note" hidden>Your photo is showing. Remove it to see this cup.</p>Cup<div class="cup-row">' +
        ['cup', 'glass', 'mug'].map(function(s) { return '<button type="button" data-shape="' + s + '"><img alt="">' + s[0].toUpperCase() + s.slice(1) + '</button>'; }).join('') +
        '</div>Drink colour<div class="cup-row">' +
        COLORS.map(function(c) { return '<button type="button" data-color="' + c[0] + '" title="' + c[1] + '" aria-label="' + c[1] + '"></button>'; }).join('') +
        '</div><div class="cup-foot"><button type="button" data-do="usual">Usual picture</button><button type="button" data-do="done">Done</button></div>';
    document.getElementById('stage').appendChild(box);

    function refresh() {
        const saved = cauldronItems.length ? all()[where()] : null;
        const color = saved ? saved.color : '';
        box.querySelectorAll('[data-shape]').forEach(function(b) {
            b.classList.toggle('on', !!saved && saved.shape === b.dataset.shape);
            b.setAttribute('aria-pressed', !!saved && saved.shape === b.dataset.shape);
            b.firstChild.src = draw(b.dataset.shape, color, false);
        });
        box.querySelectorAll('[data-color]').forEach(function(b) {
            b.style.background = b.dataset.color || brewColor();
            b.classList.toggle('on', !!saved && color === b.dataset.color);
            b.setAttribute('aria-pressed', !!saved && color === b.dataset.color);
        });
        box.querySelector('.cup-photo-note').hidden = !photo;
        if (!cauldronItems.length) open(false);
    }
    function open(on) {
        box.hidden = !on;
        pencil.setAttribute('aria-expanded', String(on));
    }
    pencil.addEventListener('click', function() {
        if (!cauldronItems.length) { showToast('⚠️ Add ingredients to the cauldron first'); return; }
        refresh();
        open(box.hidden);
    });
    box.addEventListener('click', function(e) {
        const b = e.target.closest('button');
        if (!b) return;
        const now = all()[where()] || { shape: USUAL[outputTemp], color: '' };
        if (b.dataset.shape) put({ shape: b.dataset.shape, color: now.color });
        else if (b.dataset.color !== undefined) put({ shape: now.shape, color: b.dataset.color });
        else if (b.dataset.do === 'usual') put(null);
        else open(false);
    });
    document.addEventListener('keydown', function(e) { if (e.key === 'Escape') open(false); });
    document.addEventListener('pointerdown', function(e) {
        if (!box.hidden && !e.target.closest('#cup-editor, .cup-edit-btn')) open(false);
    });
    updateDrinkImage();
    Decor.ready.then(updateDrinkImage);
})();
