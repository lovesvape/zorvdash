(function () {
  'use strict';
  const Z = window.ZORV;
  const { state, ctx, esc, toast } = Z;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const { chOptions, roleOptions, chName, roleName, idList, lines, sw, card, saveBar, num, connectionCard, bindConnection, ACTIONS, ACTION_LABELS, MODULES, HOME_CHANNEL_TYPES } = window.ZORV_UI;
  const pages = window.ZORV_PAGES = window.ZORV_PAGES || {};
  // ---------------------------------------------------------------- guild picker

  pages.guilds = function (view) {
    const list = state.guilds || [];
    const cards = list.map((g) =>
      '<div class="list-item"><div class="row" style="gap:12px">' +
      (g.icon ? '<img src="' + esc(g.icon) + '" alt="" width="44" height="44" style="border-radius:50%">' : '<div class="brand-mark small">' + esc((g.name || '?').charAt(0)) + '</div>') +
      '<div class="li-main"><div><strong>' + esc(g.name) + '</strong></div><div class="li-sub">' + esc(g.memberCount || 0) + ' members</div></div></div>' +
      '<button class="btn btn-gold btn-sm" data-guild="' + esc(g.id) + '" type="button">Manage</button></div>'
    ).join('');
    view.innerHTML = card('Choose a server', 'Only servers where you have Manage Server and where Zorv is present are shown.', list.length ? '<div class="list">' + cards + '</div>' : '<div class="empty">No servers found. Add Zorv to a server first, or check your Discord login.</div>') + connectionCard();
    $$('[data-guild]', view).forEach((btn) => btn.addEventListener('click', async () => {
      try {
        await ctx.loadGuild(btn.dataset.guild);
        state.page = 'overview';
        Z.buildNav();
        Z.render();
      } catch (e) { toast(e.message, true); }
    }));
    bindConnection(view);
  };

  // ---------------------------------------------------------------- overview

  pages.overview = function (view) {
    const c = ctx.cfg;
    const g = ctx.guild;
    const am = c.automod || {};
    const amOn = MODULES.filter((m) => am[m] && am[m] !== 'off').length + (c.linkfilter && c.linkfilter.mode !== 'off' ? 1 : 0);
    const badge = (on, label) => '<span class="badge ' + (on ? 'green' : 'red') + '">' + esc(label) + ': ' + (on ? 'ON' : 'OFF') + '</span>';
    const stat = (n, l) => '<div class="stat"><div class="num">' + esc(n) + '</div><div class="lbl">' + esc(l) + '</div></div>';
    const bot = (ctx.meta && ctx.meta.bot) || null;
    view.innerHTML =
      card(g.name, 'Server overview and live status.', '<div class="stats">' +
        stat(g.memberCount || 0, 'Members') + stat(c.prefix, 'Prefix') + stat(amOn, 'Auto mod filters on') +
        stat((c.whitelist || []).length + (c.whitelistRoles || []).length + (c.whitelistChannels || []).length, 'Whitelisted') +
        stat((c.blacklist || []).length, 'Blacklisted') + stat((ctx.backups || []).length, 'Backups') +
        '</div>' +
        '<div class="actions" style="gap:8px">' + badge(c.antinuke.enabled, 'Anti-nuke') + badge(c.antiraid.enabled, 'Anti-raid') + badge(c.joingate.enabled, 'Join gate') + badge(c.panic.active, 'Panic mode') + badge(c.lockdown.active, 'Lockdown') + badge(c.altguard.enabled, 'Alt guard') + '</div>' +
        '<p class="muted small" style="margin-top:12px">Link filter: <span class="gold">' + esc(c.linkfilter.mode) + '</span> • Auto mod: <span class="gold">' + esc(amOn) + '</span> filters on • Anti-nuke action: <span class="gold">' + esc(c.antinuke.action) + '</span>' +
        (bot ? ' • Bot role: <span class="gold">' + esc(bot.topRole || 'unknown') + '</span>' : '') + '</p>') +
      card('Quick actions', 'Jump to the pages you use most.', '<div class="actions">' +
        '<button class="btn btn-outline" data-go="wizard" type="button">Setup Wizard</button>' +
        '<button class="btn btn-outline" data-go="logging" type="button">Logging</button>' +
        '<button class="btn btn-outline" data-go="antinuke" type="button">Anti Nuke</button>' +
        '<button class="btn btn-outline" data-go="am-filters" type="button">Filters</button>' +
        '<button class="btn btn-outline" data-go="backups" type="button">Backups</button>' +
        '<button class="btn btn-outline" data-go="commands" type="button">Commands</button></div>') +
      connectionCard();
    $$('[data-go]', view).forEach((b) => b.addEventListener('click', () => {
      const map = { antinuke: 'an-general' };
      Z.go(map[b.dataset.go] || b.dataset.go, b.dataset.go === 'antinuke' ? 'antinuke' : null);
    }));
    bindConnection(view);
  };

  // ---------------------------------------------------------------- wizard

  pages.wizard = function (view) {
    const c = ctx.cfg;
    view.innerHTML = card('Setup Wizard', 'Answer a few questions and press Save. You can fine-tune everything later on each page.', '<div class="steps">' +
      '<div class="wizard-row"><div><div class="field"><label for="w-prefix">Server prefix (1-3 characters)</label><input id="w-prefix" type="text" maxlength="3" value="' + esc(c.prefix) + '"></div></div></div>' +
      '<div class="wizard-row"><div><div class="field"><label for="w-log">Security log channel</label><select id="w-log">' + chOptions(c.logs.security, { textOnly: true }) + '</select></div></div></div>' +
      '<div class="wizard-row"><div>' + sw('w-an', 'Turn on anti-nuke', 'Stops mass bans, kicks, channel/role edits, webhook and bot adds and admin grants.', c.antinuke.enabled) + '</div></div>' +
      '<div class="wizard-row"><div>' + sw('w-raid', 'Turn on anti-raid', 'Locks the server when many accounts join in a few seconds.', c.antiraid.enabled) + '</div></div>' +
      '<div class="wizard-row"><div><div class="field"><label for="w-link">Link filter</label><select id="w-link"><option value="phishing"' + (c.linkfilter.mode === 'phishing' ? ' selected' : '') + '>Phishing links only (recommended)</option><option value="all"' + (c.linkfilter.mode === 'all' ? ' selected' : '') + '>All links except allowed domains</option><option value="off"' + (c.linkfilter.mode === 'off' ? ' selected' : '') + '>Off</option></select></div></div></div>' +
      '<div class="wizard-row"><div><div class="field"><label for="w-welcome">Welcome channel (optional)</label><select id="w-welcome">' + chOptions(c.welcome.channelId, { textOnly: true }) + '</select></div></div></div>' +
      '</div><div class="actions"><button class="btn btn-gold" id="w-save" type="button">Save setup</button></div>');
    $('#w-save', view).addEventListener('click', async () => {
      const patch = {
        prefix: $('#w-prefix', view).value.trim() || '?',
        logs: { security: $('#w-log', view).value || null },
        antinuke: { enabled: $('#w-an', view).checked },
        antiraid: { enabled: $('#w-raid', view).checked },
        linkfilter: { mode: $('#w-link', view).value },
      };
      const welcomeCh = $('#w-welcome', view).value || null;
      patch.welcome = { channelId: welcomeCh, enabled: Boolean(welcomeCh) };
      await ctx.save(patch, 'Setup saved.');
    });
  };

  // ---------------------------------------------------------------- general + permits

  pages.general = function (view) {
    const c = ctx.cfg;
    const g = ctx.guild;
    view.innerHTML = card('General Settings', 'Basic server settings for Zorv.', '<div class="field"><label for="g-prefix">Command prefix (1-3 characters, no spaces)</label><input id="g-prefix" type="text" maxlength="3" value="' + esc(c.prefix) + '"></div>' +
      '<p class="muted small">Server: <strong>' + esc(g.name) + '</strong> • ID: <code>' + esc(g.id) + '</code> • Members: ' + esc(g.memberCount || 0) + '</p>' + saveBar()) + connectionCard();
    $('#save-btn', view).addEventListener('click', () => ctx.save({ prefix: $('#g-prefix', view).value.trim() }, 'Prefix saved.'));
    bindConnection(view);
  };

  function idListCard(title, lead, field, values, placeholder) {
    return card(title, lead, '<div class="field"><label>One ID per line (or comma separated)</label><textarea id="f-' + field + '" placeholder="' + esc(placeholder || '123456789012345678') + '">' + esc((values || []).join('\n')) + '</textarea></div>' +
      saveBar('Save ' + title.toLowerCase()));
  }

  pages.permits = function (view) {
    pages['am-whitelist'](view, true);
  };

  pages['am-whitelist'] = function (view, withBlacklist) {
    const c = ctx.cfg;
    const showBlacklist = withBlacklist === true || state.page === 'permits';
    view.innerHTML = idListCard('Whitelist users', 'These users skip auto-mod, the link filter, anti-nuke, anti-raid, alt guard and join gate.', 'whitelist', c.whitelist) +
      idListCard('Whitelist roles', 'Members with these roles get the same bypass as whitelisted users.', 'whitelistRoles', c.whitelistRoles) +
      idListCard('Whitelist channels', 'Auto-mod and the link filter skip messages in these channels.', 'whitelistChannels', c.whitelistChannels) +
      idListCard('Trusted users', 'Trusted staff bypass anti-nuke, anti-raid, alt guard, join gate and auto-mod.', 'trusted', c.trusted) +
      (showBlacklist ? blacklistCard() : '');
    [['whitelist', 'whitelist'], ['whitelistRoles', 'whitelist roles'], ['whitelistChannels', 'whitelist channels'], ['trusted', 'trusted users']].forEach(([field, label]) => {
      const btn = $$('#save-btn', view);
      void btn;
    });
    ['whitelist', 'whitelistRoles', 'whitelistChannels', 'trusted'].forEach((field) => {
      const ta = $('#f-' + field, view);
      const btn = ta.closest('.card').querySelector('#save-btn');
      btn.addEventListener('click', () => {
        const ids = idList(ta.value);
        ctx.save({ [field]: ids }, 'Saved ' + ids.length + ' ID(s).');
      });
    });
    if (showBlacklist) bindBlacklist(view);
  };

  function blacklistCard() {
    const rows = (ctx.cfg.blacklist || []).map((b) =>
      '<div class="list-item"><div class="li-main"><strong>' + esc(b.tag || b.id) + '</strong> <span class="li-sub"><code>' + esc(b.id) + '</code> — ' + esc(b.reason || 'No reason') + '</span></div>' +
      '<button class="btn btn-crimson btn-sm" data-unbl="' + esc(b.id) + '" type="button">Remove</button></div>'
    ).join('');
    return card('Blacklist', 'Blacklisted users are banned at once and on every rejoin.', '<div class="list">' + (rows || '<div class="empty">The blacklist is empty.</div>') + '</div>' +
      '<div class="grid"><div class="field"><label for="bl-id">User ID</label><input id="bl-id" type="text" placeholder="123456789012345678"></div>' +
      '<div class="field"><label for="bl-reason">Reason</label><input id="bl-reason" type="text" maxlength="300" placeholder="Why they are blacklisted"></div></div>' +
      '<div class="actions"><button class="btn btn-crimson" id="bl-add" type="button">Add to blacklist</button></div>');
  }

  function bindBlacklist(view) {
    $$('[data-unbl]', view).forEach((btn) => btn.addEventListener('click', () => {
      const next = (ctx.cfg.blacklist || []).filter((b) => b.id !== btn.dataset.unbl);
      ctx.save({ blacklist: next }, 'Removed from the blacklist.');
    }));
    $('#bl-add', view).addEventListener('click', () => {
      const id = idList($('#bl-id', view).value)[0];
      if (!id) { toast('Enter a valid user ID.', true); return; }
      const list = (ctx.cfg.blacklist || []).slice();
      if (list.some((b) => b.id === id)) { toast('That user is already blacklisted.', true); return; }
      list.push({ id, tag: '', reason: $('#bl-reason', view).value.trim().slice(0, 300), by: (state.user && state.user.id) || null, at: Date.now() });
      ctx.save({ blacklist: list }, 'Added to the blacklist.');
    });
  }

  // ---------------------------------------------------------------- logging, backups, lockdown

  pages.logging = function (view) {
    const logs = ctx.cfg.logs || {};
    const row = (key, label, hint) => '<div class="field"><label for="log-' + key + '">' + esc(label) + ' <span class="muted small">' + esc(hint) + '</span></label><select id="log-' + key + '">' + chOptions(logs[key], { textOnly: true }) + '</select></div>';
    view.innerHTML = card('Logging', 'Pick one channel for each log type. Zorv needs View Channel, Send Messages and Embed Links there.', '<div class="grid">' +
      row('mod', 'Moderation', 'cases and mod actions') + row('joins', 'Joins', 'new members') + row('leaves', 'Leaves', 'members who left') +
      row('messages', 'Messages', 'deleted and edited') + row('server', 'Server', 'channels and roles') + row('security', 'Security', 'anti-nuke, raid, panic') +
      '</div>' + saveBar());
    $('#save-btn', view).addEventListener('click', () => {
      const patch = { logs: {} };
      ['mod', 'joins', 'leaves', 'messages', 'server', 'security'].forEach((k) => { patch.logs[k] = $('#log-' + k, view).value || null; });
      ctx.save(patch, 'Log channels saved.');
    });
  };

  pages.backups = function (view) {
    const list = ctx.backups || [];
    const rows = list.map((b) =>
      '<div class="list-item"><div class="li-main"><strong>' + esc(b.name) + '</strong> <span class="li-sub"><code>' + esc(b.id) + '</code> • ' + esc(b.roles || 0) + ' roles • ' + esc(b.channels || 0) + ' channels • by ' + esc(b.by || 'unknown') + ' • ' + new Date(b.createdAt).toLocaleString() + '</span></div>' +
      '<div class="row" style="gap:6px;flex:0 0 auto"><button class="btn btn-outline btn-sm" data-restore="' + esc(b.id) + '" type="button">Restore</button><button class="btn btn-crimson btn-sm" data-del="' + esc(b.id) + '" type="button">Delete</button></div></div>'
    ).join('');
    view.innerHTML = card('Backups', 'Save server roles, channels and permissions. Restore recreates missing roles and channels and updates existing ones. Nothing is deleted. Last 5 backups are kept.', '<div class="row"><input id="bk-name" type="text" maxlength="60" placeholder="Backup name (optional)"><button class="btn btn-gold" id="bk-create" type="button">Create backup</button></div>') +
      card('Saved backups', '', '<div class="list">' + (rows || '<div class="empty">No backups yet.</div>') + '</div>');
    $('#bk-create', view).addEventListener('click', async () => {
      const btn = $('#bk-create', view);
      btn.disabled = true;
      try {
        const res = await ctx.request('/api/guilds/' + encodeURIComponent(ctx.guildId) + '/backups', { method: 'POST', body: { name: $('#bk-name', view).value.trim() } });
        state.data.backups = res.backups || [];
        toast('Backup created.');
        Z.render();
      } catch (e) { toast(e.message, true); btn.disabled = false; }
    });
    $$('[data-del]', view).forEach((btn) => btn.addEventListener('click', async () => {
      if (!window.confirm('Delete this backup?')) return;
      try {
        const res = await ctx.request('/api/guilds/' + encodeURIComponent(ctx.guildId) + '/backups/' + encodeURIComponent(btn.dataset.del), { method: 'DELETE' });
        state.data.backups = res.backups || [];
        toast('Backup deleted.');
        Z.render();
      } catch (e) { toast(e.message, true); }
    }));
    $$('[data-restore]', view).forEach((btn) => btn.addEventListener('click', async () => {
      if (!window.confirm('Restore this backup now? Missing roles and channels will be recreated and existing ones updated.')) return;
      btn.disabled = true;
      btn.textContent = 'Restoring...';
      try {
        const res = await ctx.request('/api/guilds/' + encodeURIComponent(ctx.guildId) + '/backups/' + encodeURIComponent(btn.dataset.restore) + '/restore', { method: 'POST', body: {} });
        const r = res.report || {};
        toast('Restored: ' + (r.rolesCreated || 0) + ' roles created, ' + (r.channelsCreated || 0) + ' channels created' + (r.errors && r.errors.length ? ', errors: ' + r.errors.length : '') + '.');
        ctx.refresh();
      } catch (e) { toast(e.message, true); btn.disabled = false; btn.textContent = 'Restore'; }
    }));
  };

  pages.lockdown = function (view) {
    const active = ctx.cfg.lockdown && ctx.cfg.lockdown.active;
    view.innerHTML = card('Lockdown', 'Lock every text channel at once, or unlock them again.', (active ? '<div class="banner red">Lockdown is ACTIVE. Channels are locked.</div>' : '<div class="banner">No lockdown is active.</div>') +
      '<div class="actions"><button class="btn btn-crimson" id="ld-on" type="button"' + (active ? ' disabled' : '') + '>Start lockdown</button><button class="btn btn-gold" id="ld-off" type="button"' + (active ? '' : ' disabled') + '>End lockdown</button></div>');
    $('#ld-on', view).addEventListener('click', () => {
      if (window.confirm('Lock every text channel now?')) ctx.action('lockdown-on');
    });
    $('#ld-off', view).addEventListener('click', () => ctx.action('lockdown-off'));
  };

  // ---------------------------------------------------------------- auto mod

  pages['am-general'] = function (view) {
    const am = ctx.cfg.automod || {};
    const limits = am.limits || {};
    const modRows = MODULES.map((m) =>
      '<div class="field"><label for="am-' + m + '">' + esc(m.charAt(0).toUpperCase() + m.slice(1)) + (m === 'badwords' ? ' (uses your bad words list)' : '') + '</label><select id="am-' + m + '">' +
      ACTIONS.map((a) => '<option value="' + a + '"' + (am[m] === a ? ' selected' : '') + '>' + esc(ACTION_LABELS[a]) + '</option>').join('') + '</select></div>'
    ).join('');
    const limitFields = [['capsPercent', 'Caps percent (10-100)'], ['capsMinLength', 'Caps minimum letters (5-100)'], ['mentions', 'Mentions limit (1-50)'], ['emojis', 'Emoji limit (1-50)'], ['attachments', 'Attachment limit (0-10)'], ['spamCount', 'Spam messages (2-30)'], ['spamSeconds', 'Spam window seconds (1-60)'], ['zalgoPercent', 'Zalgo percent (1-100)'], ['timeoutSeconds', 'Mute seconds (60-86400)']];
    const limRows = limitFields.map(([k, label]) => '<div class="field"><label for="lim-' + k + '">' + esc(label) + '</label>' + num('lim-' + k, limits[k], 0) + '</div>').join('');
    view.innerHTML = card('Auto Mod • General', 'Choose an action for every filter. Off means the filter is not active.', '<div class="grid">' + modRows + '</div>' + saveBar('Save auto mod')) +
      card('Limits', 'When a filter triggers.', '<div class="grid">' + limRows + '</div>' + saveBar('Save limits'));
    const saveAll = (message) => {
      const patch = { automod: { limits: {} } };
      MODULES.forEach((m) => { patch.automod[m] = $('#am-' + m, view).value; });
      limitFields.forEach(([k]) => { patch.automod.limits[k] = Number($('#lim-' + k, view).value); });
      ctx.save(patch, message);
    };
    $$('#save-btn', view).forEach((b) => b.addEventListener('click', () => saveAll('Auto mod saved.')));
  };

  pages['am-filters'] = function (view) {
    const c = ctx.cfg;
    const lf = c.linkfilter || { mode: 'phishing', allow: [], block: [] };
    const badwords = c.badwords || [];
    view.innerHTML = card('Link Filter (anti-phishing)', 'Default mode removes only scam and phishing links. "All links" removes every link except allowed domains. A blocked domain is always removed. Whitelisted users, roles and channels skip the filter.', '' +
      '<div class="field"><label for="lf-mode">Mode</label><select id="lf-mode"><option value="phishing"' + (lf.mode === 'phishing' ? ' selected' : '') + '>Phishing links only (default)</option><option value="all"' + (lf.mode === 'all' ? ' selected' : '') + '>All links except allowed domains</option><option value="off"' + (lf.mode === 'off' ? ' selected' : '') + '>Off</option></select></div>' +
      '<div class="grid"><div class="field"><label for="lf-allow">Allowed domains (one per line)</label><textarea id="lf-allow" placeholder="youtube.com\nwikipedia.org">' + esc((lf.allow || []).join('\n')) + '</textarea></div>' +
      '<div class="field"><label for="lf-block">Blocked domains (one per line)</label><textarea id="lf-block" placeholder="bad-site.example">' + esc((lf.block || []).join('\n')) + '</textarea></div></div>' +
      saveBar('Save link filter')) +
      card('Bad words', 'Bad words are managed with the /badwords command in Discord. Current list:', (badwords.length ? '<p>' + badwords.map((w) => '<span class="badge">' + esc(w) + '</span>').join(' ') + '</p>' : '<div class="empty">No bad words yet. Add them with /badwords add in Discord.</div>'));
    $('#save-btn', view).addEventListener('click', () => {
      ctx.save({ linkfilter: { mode: $('#lf-mode', view).value, allow: lines($('#lf-allow', view).value), block: lines($('#lf-block', view).value) } }, 'Link filter saved.');
    });
  };

  function panicCard() {
    const p = ctx.cfg.panic || {};
    return card('Panic Mode', 'Panic mode locks every text channel and raises the server verification level to highest. Use it when the server is under attack.', (p.active ? '<div class="banner red">Panic mode is ACTIVE.</div>' : '<div class="banner">Panic mode is off.</div>') +
      '<div class="actions"><button class="btn btn-crimson" id="panic-on" type="button"' + (p.active ? ' disabled' : '') + '>Turn panic mode ON</button><button class="btn btn-gold" id="panic-off" type="button"' + (p.active ? '' : ' disabled') + '>Turn panic mode OFF</button></div>');
  }
  function bindPanic(view) {
    $('#panic-on', view).addEventListener('click', () => {
      if (window.confirm('Lock every channel and raise verification now?')) ctx.action('panic-on');
    });
    $('#panic-off', view).addEventListener('click', () => ctx.action('panic-off'));
  }
  pages['am-panic'] = function (view) { view.innerHTML = panicCard() + panicCard2(); bindPanic(view); };
  pages['an-panic'] = function (view) { view.innerHTML = panicCard() + panicCard2(); bindPanic(view); };
  function panicCard2() {
    return card('Notes', '', '<p class="muted small">Panic mode is shared by Auto Mod and Anti Nuke. When it is on, new joins are locked out until you turn it off. You can also use /panic in Discord.</p>');
  }

  // ---------------------------------------------------------------- anti nuke

  pages['an-general'] = function (view) {
    const an = ctx.cfg.antinuke;
    view.innerHTML = card('Anti Nuke • General', 'Stops mass destructive actions from users who are not owner, whitelisted, trusted or the server owner. The server owner also gets a DM alert.', '' +
      sw('an-enabled', 'Enable anti-nuke', 'Watch audit log events and stop abusers.', an.enabled) +
      '<div class="grid"><div class="field"><label for="an-action">Punishment</label><select id="an-action"><option value="ban"' + (an.action === 'ban' ? ' selected' : '') + '>Ban</option><option value="kick"' + (an.action === 'kick' ? ' selected' : '') + '>Kick</option><option value="strip"' + (an.action === 'strip' ? ' selected' : '') + '>Strip roles + 24h timeout</option></select></div>' +
      '<div class="field"><label for="an-window">Window in seconds (5-600)</label>' + num('an-window', an.windowSec, 5, 600) + '</div></div>' +
      sw('an-revert', 'Revert the action', 'Delete new channels/roles/webhooks, recreate deleted ones, unban affected users.', an.revert) + saveBar('Save anti-nuke'));
    $('#save-btn', view).addEventListener('click', () => ctx.save({ antinuke: { enabled: $('#an-enabled', view).checked, action: $('#an-action', view).value, windowSec: Number($('#an-window', view).value), revert: $('#an-revert', view).checked } }, 'Anti-nuke saved.'));
  };

  pages['an-filters'] = function (view) {
    const th = ctx.cfg.antinuke.thresholds || {};
    const rules = [['ban', 'Mass bans'], ['kick', 'Mass kicks'], ['channel', 'Channel create/delete'], ['role', 'Role create/delete'], ['webhook', 'Webhook create/delete'], ['bot', 'Bot additions'], ['admin', 'Admin permission grants']];
    view.innerHTML = card('Anti Nuke • Filters', 'How many actions inside the window trigger anti-nuke. Value 1 means the first action is stopped at once.', '<div class="grid">' +
      rules.map(([k, label]) => '<div class="field"><label for="th-' + k + '">' + esc(label) + ' (1-20)</label>' + num('th-' + k, th[k], 1, 20) + '</div>').join('') + '</div>' + saveBar('Save thresholds'));
    $('#save-btn', view).addEventListener('click', () => {
      const thresholds = {};
      rules.forEach(([k]) => { thresholds[k] = Number($('#th-' + k, view).value); });
      ctx.save({ antinuke: { thresholds } }, 'Thresholds saved.');
    });
  };

})();
