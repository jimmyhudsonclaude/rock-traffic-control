(() => {
  const id = "deep-sea-station";
  const mode = "swim";
  const slotMs = 7000;
  const base = document.currentScript?.src || new URL("themes/" + id + "/theme.js", document.baseURI);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let ctx, actor, timer, arrival, cleanup, motion, previous, position, highlighted;

  function image(file, className) {
    const node = document.createElement("img");
    node.src = new URL(file, base).href;
    node.alt = "";
    node.className = className;
    return node;
  }

  function makeActor() {
    const node = document.createElement("div");
    node.className = "rtc-adventure-runner";
    node.hidden = true;
    node.setAttribute("aria-hidden", "true");
    const costume = document.createElement("div");
    costume.className = "rtc-adventure-costume";
    costume.append(image("samwise.png", "rtc-cozy-main"));
    if (mode === "read") costume.append(image("samwise-closed.png", "rtc-cozy-closed"));
    const effect = document.createElement("span");
    effect.className = "rtc-adventure-effect";
    costume.append(effect);
    node.append(costume);
    document.body.append(node);
    return node;
  }

  function clearVisit() {
    clearTimeout(arrival);
    clearTimeout(cleanup);
    motion?.cancel();
    motion = null;
    if (actor) {
      actor.hidden = true;
      actor.classList.remove("run", "arrive");
    }
    highlighted?.classList.remove("rtc-adventure-lit");
    highlighted = null;
  }

  function findSpot(width, height) {
    const open = [];
    const active = [];
    for (const week of ctx.app.querySelectorAll(".week")) {
      const bodies = new Map([...week.querySelectorAll(".body")].map(body => [body.style.gridColumnStart, body]));
      const bars = [...week.querySelectorAll(".bar")].map(bar => bar.getBoundingClientRect());
      for (const cell of week.querySelectorAll(".cell:not(.past)")) {
        const rect = cell.getBoundingClientRect();
        if (rect.width < width || rect.height < height || rect.bottom > innerHeight || rect.top < 0) continue;
        const body = bodies.get(cell.style.gridColumnStart);
        const events = body ? [...body.querySelectorAll(".ev")].map(event => event.getBoundingClientRect()) : [];
        const overlap = bars.filter(bar => bar.left < rect.right - 2 && bar.right > rect.left + 2);
        const floor = Math.max(rect.top + innerWidth * .021, ...[...events, ...overlap].map(item => item.bottom));
        if (rect.bottom - floor < height + innerWidth * .004) continue;
        (events.length ? active : open).push({ cell, rect });
      }
    }
    const candidates = active.length ? active : open;
    const available = candidates.length > 1 ? candidates.filter(item => item.cell !== previous) : candidates;
    return available[Math.floor(Math.random() * available.length)];
  }

  const translate = (point, angle = 0) => `translate(${point.x}px,${point.y}px) rotate(${angle}deg)`;

  function visit() {
    if (!ctx || document.hidden || document.body.classList.contains("slides-on")) return;
    clearVisit();
    const width = innerWidth * .0475;
    const height = innerWidth * .0475;
    const spot = findSpot(width, height);
    if (!spot) return;
    const { cell, rect } = spot;
    const margin = innerWidth * .006;
    const end = { x: rect.right - width - margin, y:rect.bottom - height - margin };
    const start = position || { x: margin, y:end.y };
    previous = cell;
    position = end;

    function finish() {
      actor.classList.remove("run");
      actor.classList.add("arrive");
      highlighted = cell;
      highlighted.classList.add("rtc-adventure-lit");
      cleanup = setTimeout(clearVisit, 2190);
    }

    if (reduced.matches) {
      finish();
      return;
    }
    actor.hidden = false;
    actor.style.transform = translate(end);
    actor.classList.toggle("left", end.x < start.x);
    if (!actor.animate) {
      finish();
      return;
    }
    const middle = mode === "swim"
      ? { x:start.x + (end.x - start.x) * .55, y:Math.max(0, (start.y + end.y) / 2 - height * .64) }
      : { x:start.x, y:end.y };
    const duration = Math.min(1550, 570 + (Math.abs(end.x - start.x) + Math.abs(end.y - start.y)) * 1920 / innerWidth);
    actor.classList.add("run");
    motion = actor.animate([
      { transform:translate(start) },
      { transform:translate(middle,mode === "swim" ? 11 : 0), offset:.42 },
      { transform:translate(end) }
    ], { duration, easing:"ease-in-out" });
    arrival = setTimeout(finish, duration);
  }

  function schedule() {
    if (!ctx || timer != null) return;
    timer = setTimeout(() => {
      timer = null;
      if (Math.floor(Date.now() / slotMs) % 2 === (ctx.screen === 2 ? 1 : 0)) visit();
      schedule();
    }, slotMs - (Date.now() % slotMs) + 35);
  }

  RTC_THEMES.hooks[id] = {
    afterRender(next) {
      clearVisit();
      ctx = next;
      previous = position = null;
      if (!actor) actor = makeActor();
      schedule();
    },
    stop() {
      clearTimeout(timer);
      timer = null;
      clearVisit();
      actor?.remove();
      actor = ctx = previous = position = null;
    }
  };
})();
