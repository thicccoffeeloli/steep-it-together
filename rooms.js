// Phones held upright, and narrow laptop windows: the same trunk, one compartment at a time.
// Swipe sideways or use the bottom tabs, like the old Ingredients / Cauldron / Drink rooms.
(function() {
    const html = document.documentElement, stage = document.getElementById('stage');
    const title = document.getElementById('case-title'), books = document.querySelector('.books');
    let TOP = 112, BOTTOM = 124; // bar heights; the page is 840 wide on a phone
    // set by the script in index.html's head on phones, which also widens their page to 840
    const phone = Math.min(screen.width, screen.height) < 600 && window.matchMedia('(pointer: coarse)').matches;
    const NARROW = 864; // below this the whole trunk would be too small to read
    // the part of the 1440 x 900 board each room shows
    const ROOMS = [
        { id: 'ingredients', label: '🌿 Ingredients', x: 14, y: 42, w: 432, h: 0 }, // full width, list runs to the bottom
        { id: 'cauldron', label: '🍯 Cauldron', x: 508, y: 98, w: 558, h: 776 },
        { id: 'drink', label: '🍵 Drink', x: 1054, y: 126, w: 380, h: 748 }
    ];
    let now = 0;
    const top = document.createElement('div'), nav = document.createElement('nav');
    top.id = 'rooms-top'; nav.id = 'rooms-nav';
    ROOMS.forEach(function(r, i) {
        const b = document.createElement('button');
        b.type = 'button'; b.id = 'rooms-' + r.id; b.textContent = r.label;
        b.onclick = function() { show(i); };
        nav.append(b);
    });
    document.body.append(top, nav);

    // The case's top edge (128 on the board) sits at the same height in every room, so nothing
    // steps up or down between them. The room above it is what Ingredients needs for its colour key.
    const EDGE = 128, FOOT = 874;
    function view(i) {
        const r = ROOMS[i], W = html.clientWidth, H = html.clientHeight - TOP - BOTTOM;
        const first = phone ? W / ROOMS[0].w : Math.min(W / ROOMS[0].w, H / 600);
        const level = TOP + (EDGE - ROOMS[0].y) * first;
        const s = r.h ? Math.min(W / r.w, (TOP + H - level) / (FOOT - EDGE)) : first;
        const seen = W / s;
        let left = r.x + (r.w - seen) / 2;
        // a window is wider for its height than a phone: the compartments next door fill the rest
        if (!phone && seen < 1440) left = Math.max(0, Math.min(1440 - seen, left));
        return { s: s, x: !phone && seen >= 1440 ? (W - 1440 * s) / 2 : -left * s, y: level - EDGE * s, H: H };
    }
    function place(drag) {
        const v = view(now);
        stage.style.transform = 'translate(' + (v.x + (drag || 0)) + 'px,' + v.y + 'px) scale(' + v.s + ')';
    }
    function mark() { Array.from(nav.children).forEach(function(b, n) { b.classList.toggle('here', n === now); }); }
    function show(i) {
        now = Math.max(0, Math.min(ROOMS.length - 1, i));
        if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
        mark();
        stage.classList.add('sliding');
        place();
    }
    function setUp() {
        if (!phone) {
            html.classList.toggle('rooms', html.clientWidth < NARROW);
            html.classList.toggle('window', html.clientWidth < NARROW);
            TOP = 56; BOTTOM = 62;
        }
        if (!html.classList.contains('rooms')) {
            if (top.contains(title)) { stage.prepend(title, books); stage.style.transform = ''; window.dispatchEvent(new Event('resize')); }
            return;
        }
        if (!top.contains(title)) {
            top.append(title, books);
        }
        html.style.setProperty('--L', '0px'); html.style.setProperty('--R', '0px');
        const v = view(0);
        html.style.setProperty('--room-list', Math.min(658, (TOP + v.H - v.y) / v.s - 196) + 'px');
        const typing = document.activeElement;
        if (typing && typing.closest('#ingredients-panel') && typing.matches('input')) typing.scrollIntoView({ block: 'center' });
        mark(); place(); // not show(): the keyboard opening is a resize too, and must keep its field
    }

    // swiping: only a clearly sideways move counts, and never on something that is dragged itself
    let from = null, frame = 0;
    stage.addEventListener('touchstart', function(e) {
        const own = e.target.closest('input, textarea, canvas, .sticker, #sticker-shelf, #cup-editor');
        from = html.classList.contains('rooms') && e.touches.length === 1 && !own ? { x: e.touches[0].clientX, y: e.touches[0].clientY, on: false } : null;
    }, { passive: true });
    stage.addEventListener('touchmove', function(e) {
        if (!from) return;
        const dx = e.touches[0].clientX - from.x, dy = e.touches[0].clientY - from.y;
        if (!from.on) {
            if (Math.abs(dy) > 24 && Math.abs(dy) > Math.abs(dx)) { from = null; return; }
            if (Math.abs(dx) < 24 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
            from.on = true;
        }
        if (e.cancelable) e.preventDefault();
        stage.classList.remove('sliding');
        stage.classList.add('dragging');
        from.dx = dx;
        if (!frame) frame = requestAnimationFrame(function() { frame = 0; if (from && from.on) place(from.dx); });
    }, { passive: false });
    function end() {
        if (from && from.on) show(now + (from.dx < -110 ? 1 : from.dx > 110 ? -1 : 0));
        from = null;
    }
    stage.addEventListener('transitionend', function(e) { if (e.target === stage) stage.classList.remove('dragging'); });
    stage.addEventListener('touchend', end); stage.addEventListener('touchcancel', end);
    window.addEventListener('resize', setUp);
    setUp();
})();
