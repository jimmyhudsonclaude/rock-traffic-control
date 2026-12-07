// Makes the sample pages behave like the real TVs: a ticking clock, the theme's files, and its moving parts.
//   tv1.html            your theme (../my-theme/theme.css and theme.js if you made one)
//   tv1.html?example    the Pixel Shire example theme, to see how a finished theme works
//   tv1.html?blank      the Original look (no theme)
(function () {
  var q = location.search;
  //   tv1.html?theme=harvest-barn   a theme in the ../harvest-barn/ folder
  var m = /[?&]theme=([\w-]+)/.exec(q);
  var id = m ? m[1] : 'my-theme', folder = '../' + id + '/';
  if (/example/.test(q)) { id = 'pixel-shire'; folder = '../example-pixel-shire/'; }
  var css = document.getElementById('theme-css');
  document.body.classList.remove('theme-my-theme');
  if (/blank/.test(q)) { css.remove(); document.body.classList.add('theme-original'); }
  else { css.href = folder + 'theme.css'; document.body.classList.add('theme-' + id); }

  function tick() {
    var now = new Date(), t = document.getElementById('time'), d = document.getElementById('date');
    if (t) t.textContent = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' });
    if (d) d.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' });
  }
  tick(); setInterval(tick, 15000);

  // Same hook the real TVs use: a theme's theme.js registers RTC_THEMES.hooks['<id>'] = { afterRender(ctx), stop() }
  window.RTC_THEMES = { hooks: {}, list: [] };
  if (/blank/.test(q)) return;
  var s = document.createElement('script');
  s.src = folder + 'theme.js';
  s.onload = function () {
    var h = window.RTC_THEMES.hooks[id];
    var screen = document.body.classList.contains('screen-2') ? 2 : 1;
    if (h && h.afterRender) h.afterRender({ app: document.getElementById('app'), screen: screen, settings: {}, preview: true });
  };
  s.onerror = function () { /* no theme.js: a CSS-only theme, which is fine */ };
  document.body.appendChild(s);
})();
