(function () {
  'use strict';
  const Z = window.ZORV;
  const { state, ctx, esc, toast } = Z;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const { chOptions, roleOptions, chName, roleName, idList, lines, sw, card, saveBar, num, connectionCard, bindConnection, ACTIONS, ACTION_LABELS, MODULES, HOME_CHANNEL_TYPES } = window.ZORV_UI;
  const pages = window.ZORV_PAGES = window.ZORV_PAGES || {};
  // ---------------------------------------------------------------- starboard, giveaways, utility, commands

  pages.starboard = function (view) {
    const sb = ctx.cfg.starboard || {};
    const options = (ctx.meta.channels || []).filter((c) => HOME_CHANNEL_TYPES.includes(c.type)).map((c) =>
      '<option value="' + esc(c.id) + '"' + ((sb.ignoreChannels || []).includes(c.id) ? ' selected' : '') + '>#' + esc(c.name) + '</option>'
    ).join('');
    view.innerHTML = card('Starboard', 'Post the best messages in a starboard channel when they get enough reactions.', sw('sb-enabled', 'Enable starboard', '', sb.enabled) +
      '<div class="grid"><div class="field"><label for="sb-channel">Starboard channel</label><select id="sb-channel">' + chOptions(sb.channelId, { textOnly: true }) + '</select></div>' +
      '<div class="field"><label for="sb-emoji">Emoji</label><input id="sb-emoji" type="text" maxlength="80" value="' + esc(sb.emoji || '⭐') + '"></div>' +
      '<div class="field"><label for="sb-threshold">Reactions needed (1-20)</label>' + num('sb-threshold', sb.threshold || 3, 1, 20) + '</div></div>' +
      '<div class="field"><label for="sb-ignore">Ignored channels (hold Ctrl/Cmd to pick more than one)</label><select id="sb-ignore" multiple size="6">' + options + '</select></div>' + saveBar('Save starboard'));
    $('#save-btn', view).addEventListener('click', () => {
      const ignoreChannels = Array.from($('#sb-ignore', view).selectedOptions).map((o) => o.value);
      ctx.save({ starboard: { enabled: $('#sb-enabled', view).checked, channelId: $('#sb-channel', view).value || null, emoji: $('#sb-emoji', view).value.trim() || '⭐', threshold: Number($('#sb-threshold', view).value), ignoreChannels } }, 'Starboard saved.');
    });
  };

  pages.giveaways = function (view) {
    const cmds = (window.ZORV_COMMANDS || []).filter((c) => c.name === 'giveaway');
    const cmd = cmds[0];
    view.innerHTML = card('Giveaways', 'Free giveaways with a join button, automatic end and winners. Start and manage them in Discord with /giveaway (or ?gw). Timers come back after a restart.', cmd ?
      '<div class="cmd-card"><div class="cmd-name">/giveaway <span class="badge">' + esc(cmd.perm || 'Manage Server') + '</span></div><div class="cmd-desc">' + esc(cmd.description) + '</div><div class="cmd-subs">Subcommands: ' + esc((cmd.subs || []).join(', ')) + '</div></div>' :
      '<div class="empty">Giveaway command is not in the command list.</div>') +
      card('How to run one', '', '<div class="steps"><div class="wizard-row"><div>Run <code>/giveaway start channel:#general duration:1d prize:Nitro</code> in Discord.</div></div><div class="wizard-row"><div>Members press <strong>Enter giveaway</strong> on the message.</div></div><div class="wizard-row"><div>Zorv ends it at the set time and picks winners. Use <code>/giveaway end</code> or <code>/giveaway reroll</code> if needed.</div></div></div>' +
      '<div class="actions"><button class="btn btn-outline" data-go="commands" type="button">See all commands</button></div>');
    $$('[data-go]', view).forEach((b) => b.addEventListener('click', () => Z.go('commands')));
  };

  pages.utility = function (view) {
    const tags = ctx.cfg.tags || [];
    const rows = tags.map((t, i) =>
      '<div class="list-item"><div class="li-main"><strong>' + esc(t.name) + '</strong> <span class="li-sub">' + esc(t.content) + '</span></div><button class="btn btn-crimson btn-sm" data-tag-del="' + i + '" type="button">Remove</button></div>'
    ).join('');
    view.innerHTML = card('Tags', 'Saved text that members can show with /tag show <name>. Up to 200 tags.', '<div class="list">' + (rows || '<div class="empty">No tags yet.</div>') + '</div>' +
      '<div class="grid"><div class="field"><label for="tag-name">Tag name (letters, numbers, - or _)</label><input id="tag-name" type="text" maxlength="32" placeholder="rules"></div>' +
      '<div class="field"><label for="tag-content">Tag text</label><textarea id="tag-content" maxlength="1500"></textarea></div></div>' +
      '<div class="actions"><button class="btn btn-gold" id="tag-add" type="button">Save tag</button></div>') +
      card('More utility commands', 'These are used in Discord. They are free like every other command.', '<div class="cmd-grid">' +
      ['remind', 'afk', 'roleinfo', 'channelinfo', 'membercount', 'botinfo', 'note', 'emoji'].map((n) => {
        const c = (window.ZORV_COMMANDS || []).find((x) => x.name === n);
        return c ? '<div class="cmd-card"><div class="cmd-name">/' + esc(c.name) + ' ' + (c.perm ? '<span class="badge">' + esc(c.perm) + '</span>' : '') + '</div><div class="cmd-desc">' + esc(c.description) + '</div></div>' : '';
      }).join('') + '</div>');
    $('#tag-add', view).addEventListener('click', () => {
      const name = $('#tag-name', view).value.trim().toLowerCase();
      const content = $('#tag-content', view).value.trim();
      if (!/^[a-z0-9_-]{1,32}$/.test(name)) { toast('Tag name must be 1-32 letters, numbers, - or _.', true); return; }
      if (!content) { toast('Add tag text.', true); return; }
      const next = tags.filter((t) => t.name !== name).concat([{ name, content }]);
      ctx.save({ tags: next }, 'Tag saved.');
    });
    $$('[data-tag-del]', view).forEach((btn) => btn.addEventListener('click', () => {
      const next = tags.slice(); next.splice(Number(btn.dataset.tagDel), 1);
      ctx.save({ tags: next }, 'Tag removed.');
    }));
  };

  pages.commands = function (view) {
    const all = window.ZORV_COMMANDS || [];
    const cats = Array.from(new Set(all.map((c) => c.category)));
    const totalSubs = all.reduce((n, c) => n + (c.subs ? c.subs.length : 0), 0);
    view.innerHTML = card('Commands', all.length + ' slash commands with ' + totalSubs + ' subcommands. All free. Every command also works with the server prefix.', '' +
      '<div class="row"><input id="cmd-search" type="text" placeholder="Search commands..."><select id="cmd-cat" style="max-width:200px"><option value="">All categories</option>' + cats.map((c) => '<option value="' + esc(c) + '">' + esc(c) + '</option>').join('') + '</select></div>' +
      '<div id="cmd-grid" class="cmd-grid" style="margin-top:14px"></div>');
    const draw = () => {
      const q = $('#cmd-search', view).value.trim().toLowerCase();
      const cat = $('#cmd-cat', view).value;
      const list = all.filter((c) => (!cat || c.category === cat) && (!q || c.name.includes(q) || (c.description || '').toLowerCase().includes(q) || (c.subs || []).some((s) => s.includes(q))));
      $('#cmd-grid', view).innerHTML = list.length ? list.map((c) =>
        '<div class="cmd-card"><div class="cmd-name">/' + esc(c.name) + ' ' + (c.perm ? '<span class="badge">' + esc(c.perm) + '</span>' : '') + ' <span class="badge">' + esc(c.category) + '</span></div>' +
        '<div class="cmd-desc">' + esc(c.description) + '</div>' +
        (c.aliases && c.aliases.length ? '<div class="cmd-subs">Aliases: ' + esc(c.aliases.join(', ')) + '</div>' : '') +
        (c.subs && c.subs.length ? '<div class="cmd-subs">Subcommands (' + c.subs.length + '): ' + esc(c.subs.join(', ')) + '</div>' : '') + '</div>'
      ).join('') : '<div class="empty">No commands match that search.</div>';
    };
    $('#cmd-search', view).addEventListener('input', draw);
    $('#cmd-cat', view).addEventListener('change', draw);
    draw();
  };

})();
