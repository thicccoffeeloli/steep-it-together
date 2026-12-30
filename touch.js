// Touch screens have no right-click: pressing and holding does the same job, on every page.
// It sends the page an ordinary "contextmenu" event, so each menu keeps its own code.
(function() {
    let press = null, opened = 0;
    function drop() { if (press) clearTimeout(press.timer); press = null; }
    document.addEventListener('touchstart', function(e) {
        drop();
        if (e.touches.length !== 1 || e.target.closest('input, textarea, select, canvas, #context-menu')) return;
        const t = e.touches[0], p = press = { x: t.clientX, y: t.clientY, target: e.target, done: false };
        e.target.addEventListener('touchend', lift, { passive: false, once: true });
        p.timer = setTimeout(function() {
            // a handler that shows a menu cancels the event; anything else is left alone
            p.done = !p.target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: p.x, clientY: p.y }));
            if (p.done) { opened = Date.now(); if (navigator.vibrate) navigator.vibrate(15); }
        }, 450);
    }, { passive: true });
    document.addEventListener('touchmove', function(e) {
        if (!press || press.done) return;
        const slack = document.documentElement.classList.contains('rooms') ? 22 : 10;
        if (Math.hypot(e.touches[0].clientX - press.x, e.touches[0].clientY - press.y) > slack) drop();
    }, { passive: true });
    // Lifting the finger must not also count as a tap, which would close the menu. Listened for on
    // the pressed thing itself: if the page redrew it meanwhile, the event no longer reaches document.
    function lift(e) {
        if (press && press.done && e.cancelable) e.preventDefault();
        drop();
    }
    document.addEventListener('touchend', drop);
    document.addEventListener('touchcancel', drop);
    // the browser's own long-press (its menu, or picking the tile up) would fight with ours
    ['contextmenu', 'dragstart'].forEach(function(type) {
        document.addEventListener(type, function(e) {
            if (e.isTrusted && Date.now() - opened < 1500) { e.preventDefault(); e.stopImmediatePropagation(); }
        }, true);
    });
})();
