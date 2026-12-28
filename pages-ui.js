(function () {
  'use strict';
  const Z = window.ZORV;
  const { state, ctx, esc, toast } = Z;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const ACTIONS = ['off', 'delete', 'warn', 'timeout', 'kick', 'ban'];
  const ACTION_LABELS = { off: 'Off', delete: 'Delete message', warn: 'Warn', timeout: 'Mute (timeout)', kick: 'Kick', ban: 'Ban' };
  const MODULES = ['invites', 'links', 'spam', 'caps', 'mentions', 'emojis', 'attachments', 'zalgo', 'badwords'];
  const HOME_CHANNEL_TYPES = [0, 5, 13, 15]; // text, announcement, stage, forum

  function chOptions(selected, opts) {
    const o = opts || {};
    let html = o.none === false ? '' : '<option value="">Not set</option>';
    for (const c of ctx.meta.channels || []) {
      if (o.categories && c.type !== 4) continue;
      if (o.textOnly && !HOME_CHANNEL_TYPES.includes(c.type)) continue;
      if (o.voiceOnly && c.type !== 2) continue;
      html += '<option value="' + esc(c.id) + '"' + (c.id === selected ? ' selected' : '') + '>' + (c.type === 4 ? '📁 ' : '#') + esc(c.name) + '</option>';
    }
    return html;
  }

  function roleOptions(selected, opts) {
    const o = opts || {};
    let html = o.none === false ? '' : '<option value="">Not set</option>';
    for (const r of ctx.meta.roles || []) {
      html += '<option value="' + esc(r.id) + '"' + (r.id === selected ? ' selected' : '') + '>' + esc(r.name) + '</option>';
    }
    return html;
  }

  function chName(id) {
    const c = (ctx.meta.channels || []).find((x) => x.id === id);
    return c ? '#' + c.name : (id ? '`' + id + '`' : 'Not set');
  }
  function roleName(id) {
    const r = (ctx.meta.roles || []).find((x) => x.id === id);
    return r ? '@' + r.name : (id ? '`' + id + '`' : 'Not set');
  }

  function idList(text) {
    return String(text || '').split(/[\s,]+/).map((s) => s.trim()).filter((s) => /^\d{15,25}$/.test(s));
  }
  function lines(text) {
    return String(text || '').split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
  }

  function sw(id, label, sub, checked) {
    return '<label class="switch"><span><span class="sw-text">' + esc(label) + '</span>' +
      (sub ? '<br><span class="sw-sub">' + esc(sub) + '</span>' : '') +
      '</span><input type="checkbox" id="' + id + '"' + (checked ? ' checked' : '') + '></label>';
  }

  function card(title, lead, body) {
    return '<div class="card"><h2>' + esc(title) + '</h2>' + (lead ? '<p class="lead">' + esc(lead) + '</p>' : '') + body + '</div>';
  }

  function saveBar(label) {
    return '<div class="actions"><button class="btn btn-gold" id="save-btn" type="button">' + esc(label || 'Save changes') + '</button></div>';
  }

  function num(id, value, min, max) {
    return '<input id="' + id + '" type="number" value="' + esc(value) + '"' + (min !== undefined ? ' min="' + min + '"' : '') + (max !== undefined ? ' max="' + max + '"' : '') + '>';
  }

  function connectionCard() {
    return card('Connection', 'The dashboard talks to the small API that runs inside your Zorv bot. Set its public address here if saving does not work.', '' +
      '<div class="field"><label for="api-input">Bot API address</label><div class="row"><input id="api-input" type="url" value="' + esc(state.api) + '" placeholder="https://your-bot-host:4590"><button class="btn btn-outline" id="api-save" type="button">Connect</button></div></div>' +
      '<p class="muted small">Current address: <span class="gold">' + esc(state.api || 'not set') + '</span>. The address is saved only in this browser.</p>');
  }

  function bindConnection(root) {
    const btn = $('#api-save', root);
    if (btn) btn.addEventListener('click', () => Z.setApi($('#api-input', root).value));
  }

  window.ZORV_UI = { chOptions, roleOptions, chName, roleName, idList, lines, sw, card, saveBar, num, connectionCard, bindConnection, ACTIONS, ACTION_LABELS, MODULES, HOME_CHANNEL_TYPES };
})();
