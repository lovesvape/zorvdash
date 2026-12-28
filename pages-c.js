(function () {
  'use strict';
  const Z = window.ZORV;
  const { state, ctx, esc, toast } = Z;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const { chOptions, roleOptions, chName, roleName, idList, lines, sw, card, saveBar, num, connectionCard, bindConnection, ACTIONS, ACTION_LABELS, MODULES, HOME_CHANNEL_TYPES } = window.ZORV_UI;
  const pages = window.ZORV_PAGES = window.ZORV_PAGES || {};
  // ---------------------------------------------------------------- embeds

  pages.embeds = function (view) {
    const saved = (ctx.cfg.embeds && ctx.cfg.embeds.saved) || [];
    const rows = saved.map((e, i) =>
      '<div class="list-item"><div class="li-main"><strong>' + esc(e.name) + '</strong> <span class="li-sub">' + esc(e.title || e.description || '') + '</span></div>' +
      '<div class="row" style="gap:6px;flex:0 0 auto"><button class="btn btn-outline btn-sm" data-use-embed="' + i + '" type="button">Use</button><button class="btn btn-crimson btn-sm" data-del-embed="' + i + '" type="button">Delete</button></div></div>'
    ).join('');
    view.innerHTML = card('Send an embed', 'Send a dark red / gold embed to a channel now.', '<div class="grid">' +
      '<div class="field"><label for="em-channel">Channel</label><select id="em-channel">' + chOptions('', { textOnly: true, none: false }) + '</select></div>' +
      '<div class="field"><label for="em-color">Color (hex)</label><input id="em-color" type="text" maxlength="7" value="#a31621"></div>' +
      '<div class="field"><label for="em-title">Title</label><input id="em-title" type="text" maxlength="256" placeholder="Announcement"></div></div>' +
      '<div class="field"><label for="em-desc">Text</label><textarea id="em-desc" maxlength="4000" placeholder="Write your message here"></textarea></div>' +
      '<div class="grid"><div class="field"><label for="em-footer">Footer (optional)</label><input id="em-footer" type="text" maxlength="500"></div>' +
      '<div class="field"><label for="em-image">Image URL (optional)</label><input id="em-image" type="url"></div>' +
      '<div class="field"><label for="em-thumb">Thumbnail URL (optional)</label><input id="em-thumb" type="url"></div></div>' +
      '<div class="actions"><button class="btn btn-gold" id="em-send" type="button">Send embed</button><button class="btn btn-outline" id="em-save" type="button">Save as template</button></div>') +
      card('Saved templates', 'Up to 30 templates. They are stored in the bot settings.', '<div class="list">' + (rows || '<div class="empty">No saved templates yet.</div>') + '</div>' +
        '<div class="field"><label for="em-name">Template name (to save the form above)</label><input id="em-name" type="text" maxlength="50" placeholder="Rules"></div>');
    const readForm = () => ({
      channelId: $('#em-channel', view).value,
      embed: {
        title: $('#em-title', view).value.slice(0, 256),
        description: $('#em-desc', view).value.slice(0, 4000),
        color: $('#em-color', view).value,
        footer: $('#em-footer', view).value.slice(0, 500),
        image: $('#em-image', view).value.trim(),
        thumbnail: $('#em-thumb', view).value.trim(),
      },
    });
    $('#em-send', view).addEventListener('click', async () => {
      const body = readForm();
      if (!body.channelId) { toast('Pick a channel.', true); return; }
      if (!body.embed.title && !body.embed.description) { toast('Add a title or text.', true); return; }
      const btn = $('#em-send', view);
      btn.disabled = true;
      await ctx.action('send-embed', body);
      btn.disabled = false;
    });
    $('#em-save', view).addEventListener('click', () => {
      const name = ($('#em-name', view).value || '').trim();
      if (!name) { toast('Add a template name.', true); return; }
      const f = readForm().embed;
      if (!f.title && !f.description) { toast('Add a title or text.', true); return; }
      const entry = { name };
      ['title', 'description', 'footer', 'image', 'thumbnail', 'color'].forEach((k) => { if (f[k]) entry[k] = f[k]; });
      const next = saved.filter((e) => e.name.toLowerCase() !== name.toLowerCase()).concat([entry]);
      ctx.save({ embeds: { saved: next } }, 'Template saved.');
    });
    $$('[data-del-embed]', view).forEach((btn) => btn.addEventListener('click', () => {
      const next = saved.slice(); next.splice(Number(btn.dataset.delEmbed), 1);
      ctx.save({ embeds: { saved: next } }, 'Template deleted.');
    }));
    $$('[data-use-embed]', view).forEach((btn) => btn.addEventListener('click', () => {
      const e = saved[Number(btn.dataset.useEmbed)];
      if (!e) return;
      $('#em-title', view).value = e.title || '';
      $('#em-desc', view).value = e.description || '';
      $('#em-footer', view).value = e.footer || '';
      $('#em-image', view).value = e.image || '';
      $('#em-thumb', view).value = e.thumbnail || '';
      $('#em-color', view).value = e.color || '#a31621';
      toast('Template loaded. Pick a channel and press Send embed.');
    }));
  };

  // ---------------------------------------------------------------- autoresponder / autoreaction

  pages.autoresponder = function (view) {
    const a = ctx.cfg.autoresponder || { enabled: true, entries: [] };
    const entries = a.entries || [];
    const rows = entries.map((e, i) =>
      '<div class="list-item"><div class="li-main"><strong>' + esc(e.trigger) + '</strong> <span class="li-sub">→ ' + esc(e.reply) + '</span></div><button class="btn btn-crimson btn-sm" data-ar-del="' + i + '" type="button">Remove</button></div>'
    ).join('');
    view.innerHTML = card('Autoresponder', 'Zorv replies when a message contains a keyword. Placeholders: {user}, {name}, {server}, {channel}, {count}. Up to 50 auto replies.', sw('ar-enabled', 'Autoresponder on', '', a.enabled !== false) +
      '<div class="list">' + (rows || '<div class="empty">No auto replies yet.</div>') + '</div>' +
      '<div class="grid"><div class="field"><label for="ar-trigger">Keyword</label><input id="ar-trigger" type="text" maxlength="100" placeholder="hello"></div>' +
      '<div class="field"><label for="ar-reply">Reply</label><input id="ar-reply" type="text" maxlength="500" placeholder="Hi {user}!"></div></div>' +
      '<div class="actions"><button class="btn btn-gold" id="ar-add" type="button">Add auto reply</button><button class="btn btn-outline" id="ar-toggle" type="button">Save on/off</button></div>');
    $('#ar-add', view).addEventListener('click', () => {
      const trigger = $('#ar-trigger', view).value.trim();
      const reply = $('#ar-reply', view).value.trim();
      if (trigger.length < 2) { toast('Keyword must be at least 2 characters.', true); return; }
      if (!reply) { toast('Add a reply.', true); return; }
      if (entries.some((e) => e.trigger.toLowerCase() === trigger.toLowerCase())) { toast('That keyword already exists.', true); return; }
      const next = entries.concat([{ trigger, reply, exact: false }]);
      ctx.save({ autoresponder: { enabled: $('#ar-enabled', view).checked, entries: next } }, 'Auto reply added.');
    });
    $$('[data-ar-del]', view).forEach((btn) => btn.addEventListener('click', () => {
      const next = entries.slice(); next.splice(Number(btn.dataset.arDel), 1);
      ctx.save({ autoresponder: { enabled: a.enabled !== false, entries: next } }, 'Auto reply removed.');
    }));
    $('#ar-toggle', view).addEventListener('click', () => ctx.save({ autoresponder: { enabled: $('#ar-enabled', view).checked, entries } }, 'Autoresponder saved.'));
  };

  pages.autoreaction = function (view) {
    const entries = (ctx.cfg.autoreaction && ctx.cfg.autoreaction.entries) || [];
    const rows = entries.map((e, i) =>
      '<div class="list-item"><div class="li-main"><strong>' + esc(e.trigger) + '</strong> <span class="li-sub">→ ' + esc(e.emoji) + '</span></div><button class="btn btn-crimson btn-sm" data-ar-del="' + i + '" type="button">Remove</button></div>'
    ).join('');
    view.innerHTML = card('Autoreaction', 'Zorv reacts with an emoji when a message contains a trigger word. Use one emoji or a custom emoji like <:name:id>.', '<div class="list">' + (rows || '<div class="empty">No auto reactions yet.</div>') + '</div>' +
      '<div class="grid"><div class="field"><label for="ar-trigger">Trigger word</label><input id="ar-trigger" type="text" maxlength="100" placeholder="good morning"></div>' +
      '<div class="field"><label for="ar-emoji">Emoji</label><input id="ar-emoji" type="text" maxlength="80" placeholder="☀️"></div></div>' +
      '<div class="actions"><button class="btn btn-gold" id="ar-add" type="button">Add auto reaction</button></div>');
    $('#ar-add', view).addEventListener('click', () => {
      const trigger = $('#ar-trigger', view).value.trim();
      const emoji = $('#ar-emoji', view).value.trim();
      if (trigger.length < 2) { toast('Trigger must be at least 2 characters.', true); return; }
      if (!emoji) { toast('Add an emoji.', true); return; }
      if (entries.some((e) => e.trigger.toLowerCase() === trigger.toLowerCase())) { toast('That trigger already exists.', true); return; }
      ctx.save({ autoreaction: { entries: entries.concat([{ trigger, emoji, exact: false }]) } }, 'Auto reaction added.');
    });
    $$('[data-ar-del]', view).forEach((btn) => btn.addEventListener('click', () => {
      const next = entries.slice(); next.splice(Number(btn.dataset.arDel), 1);
      ctx.save({ autoreaction: { entries: next } }, 'Auto reaction removed.');
    }));
  };
})();
