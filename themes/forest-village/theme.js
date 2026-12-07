(() => {
  const id = "forest-village";
  const slotMs = 7000;
  const base = document.currentScript?.src || new URL("themes/" + id + "/theme.js", document.baseURI);
  const spriteUrl = new URL("samwise.png", base).href;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let ctx, actor, timer, arrival, cleanup, trip, last, position;
  let highlighted = [];

  function makeActor() {
    const node = document.createElement("div");
    node.className = "rtc-adventure-runner";
    node.hidden = true;
    node.setAttribute("aria-hidden", "true");
    const costume = document.createElement("div");
    costume.className = "rtc-adventure-costume";
    const sprite = document.createElement("img");
    sprite.src = spriteUrl;
    sprite.alt = "";
    const effect = document.createElement("span");
    effect.className = "rtc-adventure-effect";
    costume.append(sprite, effect);
    node.append(costume);
    document.body.append(node);
    return node;
  }

  function clearVisit() {
    clearTimeout(arrival);
    clearTimeout(cleanup);
    trip?.cancel();
    trip = null;
    if (actor) {
      actor.hidden = true;
      actor.classList.remove("run", "arrive");
    }
    for (const element of highlighted) element.classList.remove("rtc-adventure-lit");
    highlighted = [];
  }

  function visible(element) {
    const rect = element.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4 || rect.bottom > innerHeight || rect.top < 0) return false;
    const clip = element.closest(".body");
    if (!clip) return true;
    const bounds = clip.getBoundingClientRect();
    return rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1;
  }

  function chooseTarget() {
    const visibleEvents = [...ctx.app.querySelectorAll(".ev, .bar, .sitem")].filter(
      element => !element.closest(".faint, .past") && visible(element)
    );
    const cells = visibleEvents.length ? visibleEvents : [...ctx.app.querySelectorAll(".cell:not(.past)")].filter(visible);
    const pool = cells.length > 1 ? cells.filter(element => element !== last) : cells;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function matchingDay(event) {
    if (event.matches(".cell")) return null;
    if (event.matches(".sitem")) return event.closest(".sday");
    const week = event.closest(".week");
    const column = (event.closest(".body") || event).style.gridColumnStart;
    return week && column ? [...week.querySelectorAll(".cell")].find(cell => cell.style.gridColumnStart === column) : null;
  }

  function visit() {
    if (!ctx || document.hidden || document.body.classList.contains("slides-on")) return;
    clearVisit();
    const target = chooseTarget();
    if (!target) return;
    last = target;
    const day = matchingDay(target);
    const rect = target.getBoundingClientRect();

    function finish() {
      actor.classList.remove("run");
      actor.classList.add("arrive");
      highlighted = day ? [day, target] : [target];
      for (const element of highlighted) element.classList.add("rtc-adventure-lit");
      cleanup = setTimeout(clearVisit, 1850);
    }

    if (reduced.matches) {
      finish();
      return;
    }
    actor.hidden = false;
    const size = actor.offsetWidth || innerWidth * .0455;
    const end = {
      x: Math.max(size * .7, Math.min(innerWidth - size * 1.65, rect.right - size * .87)),
      y: Math.max(size * .33, rect.top - size * .76)
    };
    const start = position || { x: size * .7, y: end.y };
    const at = point => `translate(${point.x}px,${point.y}px)`;
    position = end;
    actor.style.transform = at(end);
    actor.classList.toggle("left", end.x < start.x);
    if (!actor.animate) {
      finish();
      return;
    }
    const distance = (Math.abs(start.x - end.x) + Math.abs(start.y - end.y)) * 1920 / innerWidth;
    const duration = Math.min(1450, 570 + distance);
    actor.classList.add("run");
    trip = actor.animate([
      { transform: at(start) },
      { transform: at({ x: start.x, y: end.y }), offset: .42 },
      { transform: at(end) }
    ], { duration, easing: "ease-in-out" });
    arrival = setTimeout(finish, duration);
  }

  function schedule() {
    if (!ctx || timer != null) return;
    const wait = slotMs - (Date.now() % slotMs) + 35;
    timer = setTimeout(() => {
      timer = null;
      const screenSlot = ctx.screen === 2 ? 1 : 0;
      if (Math.floor(Date.now() / slotMs) % 2 === screenSlot) visit();
      schedule();
    }, wait);
  }

  RTC_THEMES.hooks[id] = {
    afterRender(next) {
      clearVisit();
      ctx = next;
      position = null;
      last = null;
      if (!actor) actor = makeActor();
      schedule();
    },
    stop() {
      clearTimeout(timer);
      timer = null;
      clearVisit();
      actor?.remove();
      actor = ctx = last = position = null;
    }
  };
})();
