(function () {
  'use strict';
  const Z = window.ZORV;
  const { state, ctx, esc, toast } = Z;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const { chOptions, roleOptions, chName, roleName, idList, lines, sw, card, saveBar, num, connectionCard, bindConnection, ACTIONS, ACTION_LABELS, MODULES, HOME_CHANNEL_TYPES } = window.ZORV_UI;
  const pages = window.ZORV_PAGES = window.ZORV_PAGES || {};
  // ---------------------------------------------------------------- server joins

  pages['join-gate'] = function (view) {
    const j = ctx.cfg.joingate;
    view.innerHTML = card('Join Gate', 'New members must click the right code in a channel before they get the pass role.', sw('jg-enabled', 'Enable join gate', '', j.enabled) +
      '<div class="grid"><div class="field"><label for="jg-channel">Gate channel (text)</label><select id="jg-channel">' + chOptions(j.channelId, { textOnly: true }) + '</select></div>' +
      '<div class="field"><label for="jg-role">Pass role</label><select id="jg-role">' + roleOptions(j.roleId) + '</select></div>' +
      '<div class="field"><label for="jg-timeout">Time to answer in seconds (30-900)</label>' + num('jg-timeout', j.timeoutSec, 30, 900) + '</div>' +
      '<div class="field"><label for="jg-fail">Action when failed</label><select id="jg-fail"><option value="kick"' + (j.failAction === 'kick' ? ' selected' : '') + '>Kick</option><option value="ban"' + (j.failAction === 'ban' ? ' selected' : '') + '>Ban</option><option value="none"' + (j.failAction === 'none' ? ' selected' : '') + '>Nothing</option></select></div></div>' + saveBar('Save join gate'));
    $('#save-btn', view).addEventListener('click', () => ctx.save({ joingate: { enabled: $('#jg-enabled', view).checked, channelId: $('#jg-channel', view).value || null, roleId: $('#jg-role', view).value || null, timeoutSec: Number($('#jg-timeout', view).value), failAction: $('#jg-fail', view).value } }, 'Join gate saved.'));
  };

  pages['join-raid'] = function (view) {
    const a = ctx.cfg.antiraid;
    view.innerHTML = card('Anti-Raid', 'When many accounts join in a short time, Zorv locks the server for a while.', sw('ar-enabled', 'Enable anti-raid', '', a.enabled) +
      '<div class="grid"><div class="field"><label for="ar-joins">Joins needed (2-100)</label>' + num('ar-joins', a.joins, 2, 100) + '</div>' +
      '<div class="field"><label for="ar-window">In seconds (3-300)</label>' + num('ar-window', a.windowSec, 3, 300) + '</div>' +
      '<div class="field"><label for="ar-action">Raider action</label><select id="ar-action"><option value="lockdown"' + (a.action === 'lockdown' ? ' selected' : '') + '>Lockdown only</option><option value="kick"' + (a.action === 'kick' ? ' selected' : '') + '>Lockdown + kick</option><option value="ban"' + (a.action === 'ban' ? ' selected' : '') + '>Lockdown + ban</option></select></div>' +
      '<div class="field"><label for="ar-min">Lock minutes (1-1440)</label>' + num('ar-min', a.lockdownMin, 1, 1440) + '</div></div>' + saveBar('Save anti-raid'));
    $('#save-btn', view).addEventListener('click', () => ctx.save({ antiraid: { enabled: $('#ar-enabled', view).checked, joins: Number($('#ar-joins', view).value), windowSec: Number($('#ar-window', view).value), action: $('#ar-action', view).value, lockdownMin: Number($('#ar-min', view).value) } }, 'Anti-raid saved.'));
  };

  // ---------------------------------------------------------------- welcome, reaction roles, tickets

  pages.welcome = function (view) {
    const w = ctx.cfg.welcome;
    const g = ctx.cfg.goodbye;
    const ph = 'Placeholders: {user} mention, {name} username, {server} server name, {count} member count';
    view.innerHTML = card('Welcome', ph, sw('w-enabled', 'Enable welcome message', '', w.enabled) +
      '<div class="grid"><div class="field"><label for="w-channel">Welcome channel</label><select id="w-channel">' + chOptions(w.channelId, { textOnly: true }) + '</select></div></div>' +
      '<div class="field"><label for="w-message">Welcome text</label><textarea id="w-message" maxlength="1500">' + esc(w.message) + '</textarea></div>' +
      sw('w-embed', 'Send as a gold embed', 'Uncheck to send plain text.', w.embed !== false) + saveBar('Save welcome')) +
      card('Goodbye', ph, sw('gb-enabled', 'Enable goodbye message', '', g.enabled) +
      '<div class="grid"><div class="field"><label for="gb-channel">Goodbye channel</label><select id="gb-channel">' + chOptions(g.channelId, { textOnly: true }) + '</select></div></div>' +
      '<div class="field"><label for="gb-message">Goodbye text</label><textarea id="gb-message" maxlength="1500">' + esc(g.message) + '</textarea></div>' + saveBar('Save goodbye'));
    $$('#save-btn', view)[0].addEventListener('click', () => ctx.save({ welcome: { enabled: $('#w-enabled', view).checked, channelId: $('#w-channel', view).value || null, message: $('#w-message', view).value.slice(0, 1500), embed: $('#w-embed', view).checked } }, 'Welcome saved.'));
    $$('#save-btn', view)[1].addEventListener('click', () => ctx.save({ goodbye: { enabled: $('#gb-enabled', view).checked, channelId: $('#gb-channel', view).value || null, message: $('#gb-message', view).value.slice(0, 1500) } }, 'Goodbye saved.'));
  };

  pages.reactionroles = function (view) {
    const c = ctx.cfg;
    const entries = (c.reactionroles && c.reactionroles.entries) || [];
    const auto = (c.autorole && c.autorole.roles) || [];
    const rows = entries.map((e, i) =>
      '<div class="list-item"><div class="li-main">' + esc(e.emoji) + ' • message <code>' + esc(e.messageId) + '</code> → ' + esc(roleName(e.roleId)) + '</div><button class="btn btn-crimson btn-sm" data-rr-del="' + i + '" type="button">Remove</button></div>'
    ).join('');
    const roleChecks = (ctx.meta.roles || []).map((r) =>
      '<label class="switch"><span class="sw-text">' + esc(r.name) + '</span><input type="checkbox" data-auto="' + esc(r.id) + '"' + (auto.includes(r.id) ? ' checked' : '') + '></label>'
    ).join('');
    view.innerHTML = card('Reaction roles', 'When a member reacts with the emoji on the message, they get the role. Removing the reaction removes the role.', '<div class="list">' + (rows || '<div class="empty">No reaction roles yet.</div>') + '</div>' +
      '<div class="grid"><div class="field"><label for="rr-msg">Message ID</label><input id="rr-msg" type="text" placeholder="123456789012345678"></div>' +
      '<div class="field"><label for="rr-emoji">Emoji</label><input id="rr-emoji" type="text" maxlength="80" placeholder="⭐"></div>' +
      '<div class="field"><label for="rr-role">Role</label><select id="rr-role">' + roleOptions('', { none: false }) + '</select></div></div>' +
      '<div class="actions"><button class="btn btn-gold" id="rr-add" type="button">Add reaction role</button></div>') +
      card('Autoroles', 'Roles every new member gets after passing the join pipeline. Up to 10.', (roleChecks ? '<div class="grid">' + roleChecks + '</div>' : '<div class="empty">No assignable roles found.</div>') + saveBar('Save autoroles'));
    $$('[data-rr-del]', view).forEach((btn) => btn.addEventListener('click', () => {
      const next = entries.slice(); next.splice(Number(btn.dataset.rrDel), 1);
      ctx.save({ reactionroles: { entries: next } }, 'Reaction role removed.');
    }));
    $('#rr-add', view).addEventListener('click', () => {
      const messageId = $('#rr-msg', view).value.trim();
      const emoji = $('#rr-emoji', view).value.trim();
      const roleId = $('#rr-role', view).value;
      if (!/^\d{15,25}$/.test(messageId)) { toast('Message ID must be a number.', true); return; }
      if (!emoji) { toast('Add an emoji.', true); return; }
      if (!roleId) { toast('Pick a role.', true); return; }
      if (entries.some((e) => e.messageId === messageId && e.emoji === emoji)) { toast('That message and emoji already have a role.', true); return; }
      ctx.save({ reactionroles: { entries: entries.concat([{ messageId, channelId: null, emoji, roleId }]) } }, 'Reaction role added.');
    });
    $('#save-btn', view).addEventListener('click', () => {
      const roles = $$('[data-auto]', view).filter((c2) => c2.checked).map((c2) => c2.dataset.auto);
      if (roles.length > 10) { toast('At most 10 autoroles.', true); return; }
      ctx.save({ autorole: { roles } }, 'Autoroles saved.');
    });
  };

  pages.tickets = function (view) {
    const t = ctx.cfg.tickets || {};
    const panel = t.panel || {};
    view.innerHTML = card('Tickets', 'Members press a button on the panel to open a private channel. Staff answer and close it.', '<div class="grid">' +
      '<div class="field"><label for="t-cat">Ticket category (optional)</label><select id="t-cat">' + chOptions(t.categoryId, { categories: true }) + '</select></div>' +
      '<div class="field"><label for="t-role">Support role</label><select id="t-role">' + roleOptions(t.supportRoleId) + '</select></div>' +
      '<div class="field"><label for="t-log">Log channel</label><select id="t-log">' + chOptions(t.logChannelId, { textOnly: true }) + '</select></div></div>' + saveBar('Save ticket setup')) +
      card('Panel', 'Post the panel with the /ticket panel command in Discord, or set its look here.', '<div class="grid">' +
      '<div class="field"><label for="t-pchan">Panel channel</label><select id="t-pchan">' + chOptions(panel.channelId || null, { textOnly: true }) + '</select></div>' +
      '<div class="field"><label for="t-ptitle">Panel title</label><input id="t-ptitle" type="text" maxlength="256" value="' + esc(panel.title || 'Support Tickets') + '"></div></div>' +
      '<div class="field"><label for="t-pdesc">Panel text</label><textarea id="t-pdesc" maxlength="2000">' + esc(panel.description || '') + '</textarea></div>' + saveBar('Save panel text'));
    $$('#save-btn', view)[0].addEventListener('click', () => ctx.save({ tickets: { categoryId: $('#t-cat', view).value || null, supportRoleId: $('#t-role', view).value || null, logChannelId: $('#t-log', view).value || null } }, 'Ticket setup saved.'));
    $$('#save-btn', view)[1].addEventListener('click', () => {
      const channelId = $('#t-pchan', view).value || null;
      ctx.save({ tickets: { panel: { channelId, title: $('#t-ptitle', view).value.slice(0, 256), description: $('#t-pdesc', view).value.slice(0, 2000) } } }, 'Panel settings saved. Use /ticket panel in Discord to post it.');
    });
  };

})();
