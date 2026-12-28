// The open book around Log, Notepad, Settings and Combo Notes.
(function() {
    const right = document.querySelector('.page-right');
    const wide = window.matchMedia('(min-width: 801px)');

    // The right-hand page scrolls instead of the window. The Log remembers its
    // place with window.scrollY / window.scrollTo, so point those at the page.
    const realTo = window.scrollTo.bind(window);
    const realY = Object.getOwnPropertyDescriptor(window, 'scrollY');
    Object.defineProperty(window, 'scrollY', { configurable: true, get: function() { return wide.matches ? right.scrollTop : realY.get.call(window); } });
    window.scrollTo = function(x, y) { if (wide.matches) right.scrollTo(x, y); else realTo(x, y); };

    // Log: anything saved counts as brewed, even with an empty description.
    if (typeof window.comboIsTried === 'function') window.comboIsTried = function() { return true; };

    // Log > Ratings: "Clear filters" also switches off "Try again only".
    document.addEventListener('click', function(e) {
        const b = e.target.closest && e.target.closest('#rating-list button');
        if (b && b.textContent.indexOf('Clear filters') !== -1) ratingTableFilterTryAgainOnly = false;
    }, true);

    // Settings has no tabs of its own, so its chapters are its headings.
    const list = document.querySelector('.settings-chapters');
    if (list) document.querySelectorAll('.settings-section').forEach(function(section) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'tab-btn';
        b.textContent = section.querySelector('h2').textContent;
        b.addEventListener('click', function() { section.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
        list.appendChild(b);
    });

    // A page turns over when you open a chapter.
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    document.querySelector('.open-book').addEventListener('click', function(e) {
        const tab = e.target.closest('.tab-btn');
        if (!tab || tab.id === 'tab-add' || tab.closest('.settings-chapters')) return;
        right.scrollTop = 0;
        if (calm.matches || !wide.matches) return;
        const leaf = document.createElement('div');
        leaf.className = 'leaf';
        leaf.setAttribute('aria-hidden', 'true');
        leaf.addEventListener('animationend', function() { leaf.remove(); });
        right.parentNode.appendChild(leaf);
    });
})();
