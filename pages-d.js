(function () {
  'use strict';
  const Z = window.ZORV;
  const { state, ctx, esc, toast } = Z;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const { chOptions, roleOptions, chName, roleName, idList, lines, sw, card, saveBar, num, connectionCard, bindConnection, ACTIONS, ACTION_LABELS, MODULES, HOME_CHANNEL_TYPES } = window.ZORV_UI;
  const pages = window.ZORV_PAGES = window.ZORV_PAGES || {};

})();
