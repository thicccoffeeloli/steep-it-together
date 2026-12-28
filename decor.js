// Cups, stickers and drawings, kept together in one synced file (/decor), per
// drink: { cups: { "<ingredients>#<method>": {...} }, stickers: { same keys } }.
// Loaded once; every change is saved a moment later, so drawing several lines
// is one save instead of one per line.
(function() {
    const data = { cups: {}, stickers: {} };
    let loaded = false;
    let timer = null;
    let unsaved = false;

    function post() {
        clearTimeout(timer);
        if (!unsaved) return Promise.resolve();
        unsaved = false;
        return fetch('/decor', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(function(r) { return r.json(); }).then(function(r) {
            if (!r.success) throw new Error(r.error);
        }).catch(function(err) { showToast('⚠️ Your cup or sticker was not saved: ' + err.message, 5000); });
    }

    window.Decor = {
        cups: function() { return data.cups; },
        stickers: function() { return data.stickers; },
        save: function() {
            // Never save over a file that hasn't been read yet.
            if (!loaded) { showToast('⚠️ Your cups and stickers haven\'t loaded, so this change won\'t be kept', 5000); return; }
            unsaved = true;
            clearTimeout(timer);
            timer = setTimeout(post, 1500);
        },
        saveNow: post,
        ready: fetch('/decor').then(function(r) { return r.ok ? r.json() : Promise.reject(new Error('not loaded')); }).then(function(saved) {
            Object.assign(data.cups, saved.cups);
            Object.assign(data.stickers, saved.stickers);
            loaded = true;
        }).catch(function() {})
    };
    window.addEventListener('beforeunload', function(e) {
        if (!unsaved) return;
        post();
        e.preventDefault();
        e.returnValue = '';
    });

    // Renaming an ingredient keeps the cups, stickers and drawings of its drinks.
    document.addEventListener('click', function(e) {
        if (!e.target.closest || !e.target.closest('#save-edits-btn') || !pendingImageRenames.length || !loaded) return;
        let changed = false;
        ['cups', 'stickers'].forEach(function(kind) {
            Object.keys(data[kind]).forEach(function(k) {
                const cut = k.lastIndexOf('#');
                let names = k.slice(0, cut).split('|');
                pendingImageRenames.forEach(function(r) { names = names.map(function(n) { return n === r.oldName ? r.newName : n; }); });
                const next = names.sort().join('|') + k.slice(cut);
                if (next === k) return;
                data[kind][next] = data[kind][k];
                delete data[kind][k];
                changed = true;
            });
        });
        if (changed) window.Decor.save();
    }, true);
})();
