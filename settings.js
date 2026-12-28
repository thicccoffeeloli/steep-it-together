// ===== Display setting =====

const statusEl = document.getElementById('settings-status');
let statusTimer = null;

function flashStatus(message, isError) {
    statusEl.textContent = message;
    statusEl.classList.toggle('settings-status-error', !!isError);
    clearTimeout(statusTimer);
    statusTimer = setTimeout(function() { statusEl.textContent = ''; }, 2500);
}

function renderModeButtons() {
    const holder = document.getElementById('display-mode-switch');
    holder.innerHTML = '';
    holder.appendChild(makeModeSwitch({
        id: 'settings-display-mode',
        left: ['word', '🔤 Word mode'],
        right: ['icon', '🖼️ Icon mode'],
        value: AppSettings.get().displayMode,
        onChange: function(value) {
            AppSettings.save({ displayMode: value }).then(function() {
                flashStatus('✓ Saved');
            }).catch(function(err) {
                flashStatus('⚠️ Couldn\'t save: ' + err.message, true);
            });
            renderModeButtons();
        }
    }));
}

renderModeButtons();
// The cached value above paints instantly; this swaps in the real, synced one.
AppSettings.load().then(renderModeButtons).catch(function() {});


// ===== Data export / import =====

// Unlike the local version, this can't just navigate straight to
// /export - there's no real server here for the browser to
// download a response from, so github-storage.js can only
// intercept an actual fetch() call, not a page navigation. Same
// end result (a downloaded file), just triggered via a temporary
// blob link instead of the browser's native download prompt.
document.getElementById('export-data-btn').addEventListener('click', function() {
    fetch('/export').then(function(r) { return r.blob(); }).then(function(blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'steep-it-together-export.json';
        a.click();
        URL.revokeObjectURL(url);
    });
});

document.getElementById('import-data-btn').addEventListener('click', function() {
    const file = document.getElementById('import-data-input').files[0];
    if (!file) {
        alert('Choose an exported file first.');
        return;
    }
    if (!confirm('This replaces ALL current data with the contents of this file. Continue?')) return;

    const reader = new FileReader();
    reader.onload = function() {
        let bundle;
        try {
            bundle = JSON.parse(reader.result);
        } catch (e) {
            alert('That file isn\'t valid JSON.');
            return;
        }
        fetch('/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bundle)
        }).then(function(r) { return r.json(); }).then(function(result) {
            if (result.success) {
                alert('Imported! Reloading...');
                window.location.reload();
            } else {
                alert('Import failed: ' + (result.error || 'unknown error'));
            }
        });
    };
    reader.readAsText(file);
});

// ===== Share with a friend =====

(function friendLinks() {
    const section = document.getElementById('share-section');
    if (window.steepIsGuest()) { section.remove(); return; } // friends have nothing to share from here

    const base = window.location.origin + window.location.pathname.replace(/settings\.html$/, '') + '?friend';
    const linkA = document.getElementById('friend-link-a');
    const linkB = document.getElementById('friend-link-b');
    const copyA = document.getElementById('copy-friend-link-a');
    const newLink = document.getElementById('friends-new-link-btn');
    const status = document.getElementById('friends-status');
    linkB.value = base;

    function wireCopy(btn, input) {
        btn.addEventListener('click', function() {
            input.select();
            (navigator.clipboard ? navigator.clipboard.writeText(input.value) : Promise.reject()).catch(function() {
                document.execCommand('copy');
            }).then(function() { flashStatus('✓ Link copied'); });
        });
    }
    wireCopy(copyA, linkA);
    wireCopy(document.getElementById('copy-friend-link-b'), linkB);

    function showLinkA(key) {
        linkA.value = base + '#k=' + key;
        copyA.disabled = false;
        newLink.disabled = false;
    }
    function showStatus() {
        const s = window.steepFriends.status();
        const icon = { ok: '✅ ', busy: '⏳ ', waiting: '' }[s.state];
        status.textContent = (icon === undefined ? '⚠️ ' : icon) + s.message +
            (s.state === 'needs-access' ? '. On GitHub, open your token\'s settings and add that repo to it, then press Update.' : '');
    }
    window.addEventListener('steep-friends-status', showStatus);

    if (!window.steepFriends.available) {
        linkA.value = linkB.value = 'Only works on the live site';
        document.getElementById('copy-friend-link-b').disabled = true;
        status.textContent = '';
        document.getElementById('friends-update-btn').disabled = true;
        return;
    }
    function load() {
        window.steepFriends.key().then(function(key) {
            showLinkA(key);
            return window.steepFriends.update();
        }).catch(function(err) {
            linkA.value = 'Not ready yet';
            status.textContent = '⚠️ ' + err.message;
        });
    }
    load();
    document.getElementById('friends-update-btn').addEventListener('click', load);
    newLink.addEventListener('click', function() {
        if (!confirm('Make a new link A? Everyone with the old one stops seeing your new brews, so you\'d have to send the new link to the friends you still want to share with.')) return;
        newLink.disabled = true;
        window.steepFriends.newLink().then(function(key) { showLinkA(key); flashStatus('✓ New link made'); })
            .catch(function(err) { newLink.disabled = false; flashStatus('⚠️ ' + err.message, true); });
    });
})();

// ===== GitHub connection =====

// A friend has nothing to disconnect - offer the owner's way in instead.
if (window.steepIsGuest && window.steepIsGuest()) {
    document.getElementById('connection-title').textContent = 'Your log';
    const text = document.getElementById('connection-note');
    text.removeAttribute('data-callout-id');
    text.textContent = 'Your log is saved in this browser only. Clearing your browsing data would delete it, so press Export now and then to keep a backup.';
    const btn = document.getElementById('gh-disconnect-btn');
    btn.textContent = '🔑 This is my app - connect to GitHub';
    btn.id = 'gh-leave-guest-btn';
    btn.addEventListener('click', function() { window.leaveGuestMode(); });
}

// disconnectGitHubStorage (github-storage.js) clears the saved
// owner/repo/token and reloads, which puts the connect screen
// straight back up - same effect as a sign-out.
if (document.getElementById('gh-disconnect-btn')) document.getElementById('gh-disconnect-btn').addEventListener('click', function() {
    if (confirm('Disconnect this device from its current GitHub repo? You\'ll need to reconnect (or connect to a different repo) to use the app again.')) {
        window.disconnectGitHubStorage();
    }
});
