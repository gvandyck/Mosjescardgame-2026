/* Bench v2: Settings in your menu (js/app/me-menu.js, Gandalf 25 Dec 2026): Game, Battle, Cards, Showcase.
   Every setting is saved and applied at once, where it always was (js/ui/fx-settings.js, popups.js, app.js, js/app/theme.js,
   sfx.js, auto-speed.js, profile-share.js). The buttons came from the Collection, the Profile and the battle menu.
   MosjesMeSettings: TABS, start() → the part that fits this screen, html(tab), tap(button, then), slide(input, done). */
(function (global) {
  'use strict';
  const TABS = [['game', 'Game'], ['battle', 'Battle'], ['cards', 'Cards'], ['showcase', 'Showcase']];
  const START = { game: 'battle', autobattle: 'battle', play: 'battle', collection: 'cards', deck: 'cards', packs: 'cards', 'auto-open': 'cards', profile: 'showcase', looks: 'showcase' };
  const start = () => START[global.document.body.dataset.route] || 'game';

  const UI = () => global.UI, me = () => (global.MosjesSave.current() ? global.MosjesSave.me() : null);
  const choice = (label, name, options, now, note) => '<div class="me-set' + (options.length > 3 || options[0][1].length > 8 ? ' wide' : '') + '" role="group" aria-label="' + label + '"><span>' + label + '</span>' +
    UI().seg(name, options, now) + (note ? '<p>' + note + '</p>' : '') + '</div>';
  const flip = (label, name, on) => '<div class="me-set"><span>' + label + '</span><button type="button" class="me-sw" role="switch" aria-checked="' + on + '" aria-label="' + label + '" data-me-flip="' + name + '"><i></i></button></div>';
  /* One slider for every sound (Gandalf, 30 Dec: "let users have an audio slider for volume instead"). 0 = off. */
  const volume = () => {
    const v = global.MosjesSfx.volume();
    return '<label class="me-set me-vol"><span>Volume</span><input type="range" min="0" max="100" step="1" value="' + v + '" style="--at:' + v / 100 + '" aria-label="Volume" data-me-volume><output>' + (v || 'Off') + '</output></label>';
  };
  const acts = (list) => (list.length ? '<div class="me-acts">' + list.map(([k, label]) => '<button type="button" class="btn" data-me-act="' + k + '">' + label + '</button>').join('') + '</div>' : '');

  const mosOwned = (p) => !!(global.MosjesTrophies && p && p.flex && p.flex.mos);
  const battleActs = () => (global.document.body.dataset.route === 'game' && UI().st.g ? UI().battleActs() : []);
  const HTML = {
    game: () => choice('Animations', 'anim', UI().ANIM_NAMES, UI().animSetting(), UI().reducedMotion() ? 'Stays off: your device asks for reduced motion.' : '') +
      choice('Look', 'theme', global.MosjesTheme.NAMES, global.MosjesTheme.setting()) + volume() +
      (global.MosjesWheelScroll.hasMouse() ? flip('Mouse wheel moves carousel', 'wheel', global.MosjesWheelScroll.on()) : ''),
    battle: () => choice('Pop-ups', 'popups', UI().POPUP_NAMES, UI().popWait()) + choice('Bot vs Bot speed', 'speed', UI().SPEED_NAMES, UI().st.speed) +
      choice('Card draw speed', 'drawspeed', UI().DRAW_SPEEDS, UI().drawSpeed()) + choice('Dice speed', 'dicespeed', UI().DICE_SPEEDS, UI().diceSpeed()) +
      acts([['rules', 'How to play']].concat(battleActs().map((x) => [x[0], x[1]]))),
    cards: () => {
      const S = global.MosjesAutoSpeed, p = me(), un = S.unlocked(p);
      return choice('Auto opener speed', 'autospeed', S.LIST.filter((s) => un.includes(s.id)).map((s) => [s.id, s.label]), S.current(p)) + (p ? acts([['sellmode', 'Sell cards'], ['sellbulk', 'Sell bulk']]) : '');
    },
    showcase: () => {
      const p = me();
      if (!p) return '';
      return (mosOwned(p) ? flip('Show De Gouden Mos', 'mos', !global.MosjesTrophies.mosHidden(p)) : '') + flip('Friends see my prices', 'prices', !global.MosjesShare.hidesPrices(p)) +
        acts(((p.slabs || []).length ? [['pick', 'Choose slabs']] : []).concat(global.MosjesCaseUI.moveLabel(p) ? [['casemove', global.MosjesCaseUI.moveLabel(p)]] : [], [['trophies', 'All trophies'], ['looks', 'Looks']]));
    }
  };

  const SET = {
    anim: (v) => UI().animSetting(v), theme: (v) => global.MosjesTheme.setting(v), popups: (v) => UI().popWait(v), speed: (v) => UI().botSpeed(v), drawspeed: (v) => UI().drawSpeed(v), dicespeed: (v) => UI().diceSpeed(v),
    autospeed: (v) => { global.MosjesAutoSpeed.setChosen(v); global.MosjesAutoSpeedUI.paint(); }
  };
  const FLIP = {
    wheel: (on) => global.MosjesWheelScroll.set(on),
    /* Friends see my prices (19 Dec): your shared profile is published again at once. */
    prices: (on) => {
      global.MosjesSave.changeMe((p) => { p.stats = p.stats || {}; if (on) delete p.stats.hidePrices; else p.stats.hidePrices = true; });
      global.MosjesShare.publish();
    },
    /* De Gouden Mos in your cabinet, shown or hidden (9 Dec). Only once you own it. */
    mos: (on) => { global.MosjesSave.changeMe((p) => global.MosjesTrophies.setMosHidden(p, !on)); global.MosjesProfile.redraw(); }
  };
  /* [what it does, does it take you off this screen] */
  const ACT = {
    rules: [() => UI().rulesSheet()],
    sellmode: [() => global.MosjesCollection.sell('sellmode'), true], sellbulk: [() => global.MosjesCollection.sell('sellbulk'), true],
    pick: [() => { global.MosjesCaseUI.choose(); global.MosjesMeMenu.visit('profile'); }, true],
    casemove: [() => global.MosjesCaseUI.move(() => { if (global.Shell.current() === 'profile') global.Shell.showNow('profile'); })],
    trophies: [() => global.MosjesCabinetUI.all(() => { if (global.Shell.current() === 'profile') global.Shell.showNow('profile'); })],
    looks: [() => global.Shell.go('looks'), true]
  };

  function tap(b, then) {
    const d = b.dataset;
    if (d.meAct) {
      const own = battleActs().find((x) => x[0] === d.meAct), a = own ? [own[2]] : ACT[d.meAct];
      then(a[0], a[1]);
    } else if (d.meFlip) {
      const on = b.getAttribute('aria-checked') !== 'true';
      FLIP[d.meFlip](on);
      b.setAttribute('aria-checked', String(on));
    } else if (SET[d.do]) {
      SET[d.do](d.v);
      b.parentNode.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    }
  }

  /* The slider moves: at once on what is playing. done: you let go, and hear how loud it is now. */
  function slide(input, done) {
    const v = global.MosjesSfx.volume(input.value);
    input.style.setProperty('--at', v / 100);
    input.parentNode.querySelector('output').textContent = v || 'Off';
    if (done && v) global.MosjesSfx.sample();
  }

  global.MosjesMeSettings = { TABS, start, html: (tab) => HTML[tab](), tap, slide };
})(window);
