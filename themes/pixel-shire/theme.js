// Pixel Shire: Samwise runs along the calendar and lights up an upcoming event where he stops.
// The two TVs take turns by the clock (TV 1 on even 7-second slots, TV 2 on odd ones),
// so it looks like one Samwise visiting both screens.
(() => {
  const SLOT_MS = 7000; // a visit every 7 seconds, alternating TVs: about 14 seconds between visits on each TV
  const GLOW_MS = 2000;
  const BASE = (document.currentScript && document.currentScript.src.replace(/[^/]*$/, '')) || 'themes/pixel-shire/';
  const reduced = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  let ctx = null;        // { app, screen, settings, preview } from the TV page
  let sam = null;        // the sprite element
  let timer = null, arrival = null, cleanup = null, trip = null;
  let last = null, pos = null, lit = [];

  // ---------- tiny pixel ornaments on some empty days ----------
  const ink = { x: '#25251e', j: '#658453', v: '#91a962', k: '#415339', b: '#694a36', l: '#aa7050', m: '#a6b881', f: '#d78f99', a: '#fff0a6', y: '#f5c870' };
  const tiles = [
    ['...xxx...', '..xjjjx..', '.xjvvjjx.', 'xjvvvvjjx', 'xjvjvjjkx', '.xkjkkkx.', '..xxbxx..', '...bl....', '..mllm...'],
    ['..f...y..', '.faf.yay.', '..f...y..', '..j...v..', '.jjj.vvv.', '...v.....', '..vv.j...', '...jvvv..', '..mjmjm..'],
    ['...xxx...', '..xlllx..', '.xlvvvlx.', 'xlvjvjvlx', 'xljvavjlx', 'xljvjvjlx', '.xljjjlx.', '..xxxxx..', '..mmmmm..'],
    ['.........', '.b....b..', '.l....l..', 'xlllllllx', '.bb..bb..', '.bl..bl..', 'xllllllll', '.b....b..', 'mjmmjmmm.']
  ];
  function tileCanvas(art) {
    const c = document.createElement('canvas');
    c.width = 9; c.height = 9; c.className = 'cell-art'; c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d');
    if (g) art.forEach((row, y) => [...row].forEach((ch, x) => { if (ink[ch]) { g.fillStyle = ink[ch]; g.fillRect(x, y, 1, 1); } }));
    return c;
  }
  function ornaments() {
    ctx.app.querySelectorAll('.week').forEach((week, wi) => {
      const cells = week.querySelectorAll('.cell');
      const bodies = week.querySelectorAll('.body');
      const nums = week.querySelectorAll('.dh .num');
      cells.forEach((cell, i) => {
        const body = bodies[i], n = Number(nums[i] && nums[i].textContent) || 0;
        const empty = body && !body.querySelector('.ev');
        if (empty && (n % 3 === 0 || n % 4 === 2)) cell.appendChild(tileCanvas(tiles[(n + wi) % tiles.length]));
      });
    });
  }

  // ---------- Samwise ----------
  function ensureSam() {
    if (sam) return;
    sam = document.createElement('div');
    sam.className = 'ps-sam';
    sam.hidden = true;
    sam.setAttribute('aria-hidden', 'true');
    sam.innerHTML = `<img src="${BASE}samwise.png" alt="">`;
    document.body.appendChild(sam);
  }

  function clearGlow() {
    clearTimeout(cleanup);
    lit.forEach((el) => el.classList.remove('spark'));
    lit = [];
  }
  function stopTrip() {
    clearTimeout(arrival);
    if (trip) trip.cancel();
    trip = null;
    if (sam) sam.classList.remove('run');
  }

  // Events still on screen that he can visit: not faded, not in the past, not scrolled out of view.
  function targets() {
    const list = [...ctx.app.querySelectorAll('.ev, .bar, .sitem')].filter((el) => {
      if (el.matches('.faint, .past') || el.closest('.body.past')) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return false;
      const box = el.closest('.body');
      if (box) {
        const b = box.getBoundingClientRect();
        if (r.top < b.top - 1 || r.bottom > b.bottom + 1) return false;
      }
      return true;
    });
    if (list.length) return list;
    // Nothing on the calendar: visit today or a day after it
    const cells = [...ctx.app.querySelectorAll('.cell')];
    const t = cells.findIndex((c) => c.classList.contains('today'));
    return t >= 0 ? cells.slice(t) : cells;
  }

  // The day cell that goes with an event (cells and bodies share a grid column in the week).
  function dayFor(el) {
    if (el.classList.contains('cell')) return null;
    if (el.classList.contains('sitem')) return el.closest('.sday');
    const body = el.closest('.body'), week = el.closest('.week');
    if (!body || !week) return null;
    const i = [...week.querySelectorAll('.body')].indexOf(body);
    return week.querySelectorAll('.cell')[i] || null;
  }

  function visit() {
    if (!ctx || document.hidden || document.body.classList.contains('slides-on')) return;
    stopTrip();
    clearGlow();
    const pool = targets().filter((el) => el !== last);
    const next = pool[Math.floor(Math.random() * pool.length)];
    if (!next) return;
    last = next;
    const day = dayFor(next);
    const r = next.getBoundingClientRect();
    const size = sam.offsetWidth || innerWidth * 0.033;
    sam.hidden = false;
    const x = Math.max(5, Math.min(innerWidth - size - 11, r.right - size * 0.87));
    const y = Math.max(5, r.top - size * 0.53);
    const start = pos || { x: 7, y };
    const move = (a, b) => `translate(${a}px,${b}px)`;
    sam.classList.toggle('left', x < start.x);
    sam.style.transform = move(x, y);
    const arrive = () => {
      sam.classList.remove('run');
      pos = { x, y };
      lit = day ? [day, next] : [next];
      lit.forEach((el) => el.classList.add('spark'));
      cleanup = setTimeout(() => { clearGlow(); sam.hidden = true; }, GLOW_MS);
    };
    if (reduced.matches || !sam.animate) return arrive();
    // Run up or down the column first, then across the row, like walking the grid lines.
    const dist = (Math.abs(x - start.x) + Math.abs(y - start.y)) * 1920 / innerWidth;
    const duration = Math.min(1500, 550 + dist * 1.2);
    sam.classList.add('run');
    trip = sam.animate([
      { transform: move(start.x, start.y) },
      { transform: move(start.x, y), offset: 0.42 },
      { transform: move(x, y) }
    ], { duration, easing: 'cubic-bezier(.33,.65,.65,1)' });
    arrival = setTimeout(arrive, duration);
  }

  // Wake up at each slot boundary; act only on this TV's turn.
  function schedule() {
    if (timer) return;
    const wait = SLOT_MS - (Date.now() % SLOT_MS) + 30;
    timer = setTimeout(() => {
      timer = null;
      const slot = Math.floor(Date.now() / SLOT_MS);
      if (slot % 2 === (ctx.screen === 2 ? 1 : 0)) visit();
      schedule();
    }, wait);
  }

  function stop() {
    clearTimeout(timer); timer = null;
    stopTrip();
    clearGlow();
    if (sam) { sam.remove(); sam = null; }
    pos = null; last = null; ctx = null;
  }

  RTC_THEMES.hooks['pixel-shire'] = {
    afterRender(c) {
      // The page was redrawn: old highlights and positions point at elements that are gone.
      stopTrip(); clearGlow(); last = null;
      if (sam) sam.hidden = true;
      ctx = c;
      ornaments();
      ensureSam();
      schedule();
    },
    stop
  };
})();
