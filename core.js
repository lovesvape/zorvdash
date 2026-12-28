/* Zorv dashboard core: login (Discord implicit OAuth), API client, navigation, helpers. */
(function () {
  'use strict';

  const CFG = window.ZORV_CONFIG || {};
  const LS_API = 'zorv_api';
  const SS_TOKEN = 'zorv_token';
  const SS_EXP = 'zorv_token_exp';
  const SS_GUILD = 'zorv_guild';
  const SS_STATE = 'zorv_oauth_state';

  const state = {
    api: localStorage.getItem(LS_API) || CFG.defaultApi || '',
    token: sessionStorage.getItem(SS_TOKEN) || '',
    expiresAt: Number(sessionStorage.getItem(SS_EXP) || 0),
    user: null,
    guilds: [],
    guildId: sessionStorage.getItem(SS_GUILD) || '',
    data: null,
    page: 'overview',
    openGroups: { settings: true },
  };

  const NAV = [
    { id: 'overview', label: 'Overview', icon: '◆' },
    { group: 'settings', label: 'Settings', icon: '⚙', items: [
      { id: 'wizard', label: 'Wizard', icon: '✦' },
      { id: 'general', label: 'General', icon: '✎' },
      { id: 'permits', label: 'Permits', icon: '✔' },
    ] },
    { id: 'logging', label: 'Logging', icon: '☰' },
    { id: 'backups', label: 'Backups', icon: '⛁' },
    { id: 'lockdown', label: 'Lockdown', icon: '⛔' },
    { group: 'automod', label: 'Auto Mod', icon: '⚡', items: [
      { id: 'am-general', label: 'General', icon: '•' },
      { id: 'am-filters', label: 'Filters', icon: '•' },
      { id: 'am-whitelist', label: 'Whitelist', icon: '•' },
      { id: 'am-panic', label: 'Panic Mode', icon: '•' },
    ] },
    { group: 'antinuke', label: 'Anti Nuke', icon: '✹', items: [
      { id: 'an-general', label: 'General', icon: '•' },
      { id: 'an-filters', label: 'Filters', icon: '•' },
      { id: 'an-panic', label: 'Panic Mode', icon: '•' },
    ] },
    { group: 'joins', label: 'Server Joins', icon: '➜', items: [
      { id: 'join-gate', label: 'Join Gate', icon: '•' },
      { id: 'join-raid', label: 'Join Raid', icon: '•' },
    ] },
    { id: 'welcome', label: 'Welcome', icon: '♡' },
    { id: 'reactionroles', label: 'Reaction roles', icon: '☺' },
    { id: 'tickets', label: 'Tickets', icon: '✉' },
    { id: 'embeds', label: 'Embeds', icon: '▤' },
    { id: 'autoresponder', label: 'Autoresponder', icon: '↩' },
    { id: 'autoreaction', label: 'Autoreaction', icon: '★' },
    { id: 'starboard', label: 'Starboard', icon: '✧' },
    { id: 'giveaways', label: 'Giveaways', icon: '🎉' },
    { id: 'utility', label: 'Utility', icon: '🛠' },
    { id: 'commands', label: 'Commands', icon: '⌘' },
  ];

  const TITLES = {
    overview: 'Overview', wizard: 'Setup Wizard', general: 'General Settings', permits: 'Permits',
    guilds: 'Choose a server', logging: 'Logging', backups: 'Backups', lockdown: 'Lockdown',
    'am-general': 'Auto Mod • General', 'am-filters': 'Auto Mod • Filters', 'am-whitelist': 'Auto Mod • Whitelist', 'am-panic': 'Auto Mod • Panic Mode',
    'an-general': 'Anti Nuke • General', 'an-filters': 'Anti Nuke • Filters', 'an-panic': 'Anti Nuke • Panic Mode',
    'join-gate': 'Server Joins • Join Gate', 'join-raid': 'Server Joins • Join Raid',
    welcome: 'Welcome & Goodbye', reactionroles: 'Reaction roles', tickets: 'Tickets', embeds: 'Embeds',
    autoresponder: 'Autoresponder', autoreaction: 'Autoreaction', starboard: 'Starboard',
    giveaways: 'Giveaways', utility: 'Utility', commands: 'Commands',
  };

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function esc(value) {
    return String(value === undefined || value === null ? '' : value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  let toastTimer = null;
  function toast(message, isError) {
    const node = $('#toast');
    node.textContent = message;
    node.className = 'toast show' + (isError ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { node.className = 'toast'; }, 3800);
  }

  // ---------------------------------------------------------------- API

  function apiBase() {
    return String(state.api || '').replace(/\/+$/, '');
  }

  async function request(path, options) {
    const opts = Object.assign({ method: 'GET' }, options || {});
    opts.headers = Object.assign({}, opts.headers || {});
    if (state.token) opts.headers.Authorization = 'Bearer ' + state.token;
    if (opts.body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    if (!apiBase()) {
      const err = new Error('Set the bot API address in Connection first.');
      err.noApi = true;
      throw err;
    }
    let res;
    try {
      res = await fetch(apiBase() + path, opts);
    } catch (e) {
      const err = new Error('Cannot reach the bot API at ' + apiBase() + '. Check the address and that the port is open.');
      err.network = true;
      throw err;
    }
    let data = {};
    try { data = await res.json(); } catch (e) { data = {}; }
    if (res.status === 401) {
      if (path !== '/api/health') {
        signOut('Discord login expired. Sign in again.');
      }
      throw new Error(data.error || 'Login required.');
    }
    if (!res.ok) throw new Error(data.error || ('Request failed (' + res.status + ')'));
    return data;
  }

  async function checkHealth(showText) {
    const target = $('#api-status');
    const label = $('#health-login');
    if (!apiBase()) {
      target.className = 'status-dot bad';
      if (label) label.textContent = 'No API address yet. Enter the bot API address above.';
      return false;
    }
    try {
      const res = await fetch(apiBase() + '/api/health');
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error('bad health');
      target.className = 'status-dot ok';
      if (label) label.textContent = 'Connected: ' + (data.bot ? data.bot.tag : 'Zorv') + ' v' + data.version + ' • ' + data.guilds + ' server(s) • ' + data.commands + ' commands.';
      if (showText) toast('Bot API connected.');
      return true;
    } catch (e) {
      target.className = 'status-dot bad';
      if (label) label.textContent = 'Bot API not reachable at ' + apiBase() + '. The bot must run with DASHBOARD_PORT open to the internet.';
      if (showText) toast('Bot API not reachable.', true);
      return false;
    }
  }

  function setApi(value) {
    state.api = String(value || '').trim();
    localStorage.setItem(LS_API, state.api);
    const inputs = ['#api-input-login', '#api-input'];
    inputs.forEach((sel) => { const el = $(sel); if (el && el.value !== state.api) el.value = state.api; });
    checkHealth(true);
  }

  // ---------------------------------------------------------------- auth

  function loginUrl() {
    const redirect = window.location.origin;
    const stateToken = Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem(SS_STATE, stateToken);
    const params = new URLSearchParams({
      client_id: CFG.clientId,
      redirect_uri: redirect,
      response_type: 'token',
      scope: CFG.scopes || 'identify guilds',
      state: stateToken,
    });
    return 'https://discord.com/oauth2/authorize?' + params.toString();
  }

  function readHashToken() {
    if (!window.location.hash || window.location.hash.length < 3) return false;
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get('access_token');
    const returnedState = params.get('state');
    const expected = sessionStorage.getItem(SS_STATE);
    try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) { /* ignore */ }
    if (!token) return false;
    if (expected && returnedState && expected !== returnedState) {
      toast('Login check failed. Try again.', true);
      return false;
    }
    const expires = Number(params.get('expires_in') || 3600);
    saveSession(token, expires);
    return true;
  }

  function saveSession(token, expiresInSec) {
    state.token = token;
    state.expiresAt = Date.now() + (Number(expiresInSec) || 3600) * 1000;
    sessionStorage.setItem(SS_TOKEN, token);
    sessionStorage.setItem(SS_EXP, String(state.expiresAt));
  }

  function signOut(message) {
    state.token = '';
    state.expiresAt = 0;
    state.user = null;
    state.guilds = [];
    state.guildId = '';
    state.data = null;
    sessionStorage.removeItem(SS_TOKEN);
    sessionStorage.removeItem(SS_EXP);
    sessionStorage.removeItem(SS_GUILD);
    $('#app').classList.add('hidden');
    $('#login').classList.remove('hidden');
    if (message) toast(message, true);
  }

  function tokenValid() {
    return Boolean(state.token) && Date.now() < state.expiresAt;
  }

  // ---------------------------------------------------------------- navigation

  function buildNav() {
    const nav = $('#nav');
    nav.innerHTML = '';
    NAV.forEach((entry) => {
      if (entry.items) {
        const group = document.createElement('div');
        group.className = 'nav-group' + (state.openGroups[entry.group] ? ' open' : '');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'nav-group-btn';
        btn.innerHTML = '<span class="nav-icon">' + entry.icon + '</span><span>' + esc(entry.label) + '</span><span class="chev">▶</span>';
        const sub = document.createElement('div');
        sub.className = 'nav-sub';
        entry.items.forEach((item) => sub.appendChild(navItem(item, group, entry.group)));
        btn.addEventListener('click', () => {
          const open = group.classList.toggle('open');
          state.openGroups[entry.group] = open;
        });
        group.appendChild(btn);
        group.appendChild(sub);
        nav.appendChild(group);
      } else {
        nav.appendChild(navItem(entry, null, null));
      }
    });
    highlightNav();
  }

  function navItem(item, group, groupId) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'nav-item' + (state.page === item.id ? ' active' : '');
    el.dataset.page = item.id;
    el.innerHTML = '<span class="nav-icon">' + item.icon + '</span><span>' + esc(item.label) + '</span>';
    el.addEventListener('click', () => go(item.id, groupId));
    return el;
  }

  function highlightNav() {
    $$('.nav-item').forEach((el) => el.classList.toggle('active', el.dataset.page === state.page));
    $$('.nav-group').forEach((g) => {
      const active = g.querySelector('.nav-item.active');
      if (active) g.classList.add('open');
    });
  }

  function go(page, groupId) {
    if (groupId) state.openGroups[groupId] = true;
    state.page = page;
    closeSidebar();
    highlightNav();
    render();
  }

  function closeSidebar() {
    $('#sidebar').classList.remove('open');
    $('#overlay').classList.remove('show');
  }

  // ---------------------------------------------------------------- rendering

  function render() {
    const view = $('#view');
    $('#page-title').textContent = TITLES[state.page] || 'Dashboard';
    if (typeof window.ZORV_PAGES === 'undefined') {
      view.innerHTML = '<div class="empty">Page scripts are still loading.</div>';
      return;
    }
    if (state.page === 'guilds') {
      window.ZORV_PAGES.guilds(view);
      return;
    }
    if (!state.data) {
      view.innerHTML = '<div class="empty">Loading server settings...</div>';
      return;
    }
    const fn = window.ZORV_PAGES[state.page];
    if (!fn) {
      view.innerHTML = '<div class="card"><h2>' + esc(TITLES[state.page] || 'Page') + '</h2><p class="lead">This page is not ready yet.</p></div>';
      return;
    }
    view.innerHTML = '';
    fn(view);
  }

  const ctx = {
    get cfg() { return state.data ? state.data.config : null; },
    get guild() { return state.data ? state.data.guild : null; },
    get meta() { return state.data ? state.data.meta : { roles: [], channels: [] }; },
    get backups() { return state.data ? state.data.backups || [] : []; },
    get guildId() { return state.guildId; },
    get user() { return state.user; },
    get api() { return apiBase(); },
    esc,
    toast,
    go,
    render,
    request,
    async loadGuild(id) {
      state.guildId = id;
      sessionStorage.setItem(SS_GUILD, id);
      const data = await request('/api/guilds/' + encodeURIComponent(id) + '/config');
      state.data = { guild: data.guild, config: data.config, meta: data.meta, backups: data.backups || [] };
      const g = state.guilds.find((x) => x.id === id);
      $('#side-guild').textContent = g ? g.name : data.guild.name;
      render();
    },
    async save(patch, message) {
      try {
        const res = await request('/api/guilds/' + encodeURIComponent(state.guildId) + '/config', { method: 'PATCH', body: patch });
        if (res.config) state.data.config = res.config;
        if (res.errors && res.errors.length) {
          toast('Saved with warnings: ' + res.errors.join('; '), true);
        } else {
          toast(message || 'Saved.');
        }
        render();
        return true;
      } catch (e) {
        toast(e.message, true);
        return false;
      }
    },
    async action(name, body, message) {
      try {
        const res = await request('/api/guilds/' + encodeURIComponent(state.guildId) + '/actions/' + name, { method: 'POST', body: body || {} });
        if (res.config) state.data.config = res.config;
        toast(res.message || message || 'Done.');
        render();
        return res;
      } catch (e) {
        toast(e.message, true);
        return null;
      }
    },
    async refresh() {
      try {
        const data = await request('/api/guilds/' + encodeURIComponent(state.guildId) + '/config');
        state.data = { guild: data.guild, config: data.config, meta: data.meta, backups: data.backups || [] };
        render();
      } catch (e) {
        toast(e.message, true);
      }
    },
  };

  window.ZORV = { state, ctx, nav: NAV, titles: TITLES, esc, toast, request, go, render, setApi, checkHealth, signOut, buildNav, highlightNav, closeSidebar };

  // ---------------------------------------------------------------- boot

  async function boot() {
    $('#login').classList.add('hidden');
    $('#app').classList.remove('hidden');
    checkHealth(false);
    try {
      const me = await request('/api/me');
      state.user = me.user;
      $('#user-chip').textContent = '@' + (me.user.globalName || me.user.username);
      const list = await request('/api/guilds');
      state.guilds = list.guilds || [];
      if (!state.guilds.length) {
        state.page = 'guilds';
        buildNav();
        render();
        return;
      }
      const wanted = state.guilds.find((g) => g.id === state.guildId);
      if (!wanted) {
        state.page = 'guilds';
        buildNav();
        render();
        return;
      }
      await ctx.loadGuild(wanted.id);
      if (state.page === 'overview' || state.page === 'guilds') state.page = 'overview';
      buildNav();
      render();
    } catch (e) {
      if (!e.message || !/expired|Login/.test(e.message)) toast(e.message, true);
    }
  }

  function init() {
    $('#login-btn').href = loginUrl();
    const inputs = ['#api-input-login'];
    inputs.forEach((sel) => { const el = $(sel); if (el) el.value = state.api; });
    $('#api-save-login').addEventListener('click', () => setApi($('#api-input-login').value));
    $('#menu-btn').addEventListener('click', () => {
      $('#sidebar').classList.add('open');
      $('#overlay').classList.add('show');
    });
    $('#overlay').addEventListener('click', closeSidebar);
    $('#logout-btn').addEventListener('click', () => signOut('Signed out.'));
    $('#switch-guild').addEventListener('click', async () => {
      try {
        const list = await request('/api/guilds');
        state.guilds = list.guilds || [];
      } catch (e) { /* keep cached list */ }
      state.page = 'guilds';
      closeSidebar();
      render();
    });
    readHashToken();
    checkHealth(false);
    if (tokenValid()) {
      boot();
    } else {
      $('#login').classList.remove('hidden');
      $('#app').classList.add('hidden');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
