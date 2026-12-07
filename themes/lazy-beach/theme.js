(() => {
  const id = "lazy-beach";
  const mode = "rest";
  const slotMs = 7000;
  const holdMs = 4850;
  const base = document.currentScript?.src || new URL("themes/" + id + "/theme.js", document.baseURI);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  let ctx, actor, timer, arrival, cleanup, trip, previous, position, highlighted;

  function image(file, className) {
    const node = document.createElement("img");
    node.src = new URL(file, base).href;
    node.alt = "";
    if (className) node.className = className;
    return node;
  }

  function makeActor() {
    const node = document.createElement("div");
    node.className = "rtc-adventure-runner";
    node.hidden = true;
    node.setAttribute("aria-hidden", "true");
    const costume = document.createElement("div");
    costume.className = "rtc-adventure-costume";
    costume.append(image("samwise.png", "rtc-sam-main"));
    if (mode === "play") costume.append(image("cabinet.png", "rtc-sam-cabinet"));
    if (mode === "rest") costume.append(image("samwise-peek.png", "rtc-sam-peek"));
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
    highlighted?.classList.remove("rtc-adventure-lit");
    highlighted = null;
  }

  function fitsViewport(element) {
    const rect = element.getBoundingClientRect();
    return rect.width > 4 && rect.height > 4 &&
      rect.top >= 0 && rect.bottom <= innerHeight &&
      rect.left >= 0 && rect.right <= innerWidth + 1;
  }

  function calendarCell(node) {
    if (node.matches(".cell")) return node;
    const week = node.closest(".week");
    const column = (node.closest(".body") || node).style.gridColumnStart;
    return week && column
      ? [...week.querySelectorAll(".cell")].find(cell => cell.style.gridColumnStart === column)
      : null;
  }

  function eventCount(cell) {
    const column = cell.style.gridColumnStart;
    const body = [...cell.parentElement.querySelectorAll(".body")].find(item => item.style.gridColumnStart === column);
    return body?.querySelectorAll(".ev").length ?? 0;
  }

  function selectCell() {
    const cells = [...ctx.app.querySelectorAll(".week .cell:not(.past)")].filter(fitsViewport);
    if (mode === "fly") {
      const events = [...ctx.app.querySelectorAll(".week .ev, .week .bar")].filter(event => {
        if (event.closest(".faint, .past") || !fitsViewport(event)) return false;
        const body = event.closest(".body");
        const bounds = body?.getBoundingClientRect();
        return !bounds || event.getBoundingClientRect().bottom <= bounds.bottom + 1;
      });
      const eventCells = [...new Set(events.map(calendarCell))].filter(cell => cell && !cell.matches(".past"));
      if (eventCells.length) return choose(eventCells);
    }
    if (mode !== "fly") {
      if (mode === "rest") {
        return choose(cells.filter(cell => {
          const { width, height } = cell.getBoundingClientRect();
          return width >= innerWidth * .085 && height >= innerWidth * .075 && eventCount(cell) === 0;
        }));
      }
      const quiet = cells.filter(cell => eventCount(cell) === 0);
      if (quiet.length) return choose(quiet);
      const light = cells.filter(cell => eventCount(cell) < 2);
      if (light.length) return choose(light);
      return null;
    }
    return choose(cells);
  }

  function choose(cells) {
    const pool = cells.length > 1 ? cells.filter(cell => cell !== previous) : cells;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function receive(cell) {
    actor.classList.remove("run");
    actor.classList.add("arrive");
    if (mode !== "rest") {
      highlighted = cell;
      highlighted.classList.add("rtc-adventure-lit");
    }
    cleanup = setTimeout(clearVisit, holdMs);
  }

  const move = (point, tilt = 0) => `translate(${point.x}px,${point.y}px) rotate(${tilt}deg)`;

  function flight(start, end, duration) {
    const angle = start.x < end.x ? 9 : -9;
    const rise = Math.min(innerWidth * .04, end.y * .63);
    return actor.animate([
      { transform: move(start) },
      { transform: move({ x: start.x + (end.x - start.x) * .48, y: end.y - rise }, angle), offset:.49 },
      { transform: move(end) }
    ], { duration, easing: "cubic-bezier(.25,.55,.53,1)" });
  }

  function walk(start, end, duration) {
    return actor.animate([
      { transform: move(start) },
      { transform: move({ x:start.x, y:end.y }), offset:.42 },
      { transform: move(end) }
    ], { duration, easing: "ease-in-out" });
  }

  function visit() {
    if (!ctx || document.hidden || document.body.classList.contains("slides-on")) return;
    clearVisit();
    const cell = selectCell();
    if (!cell) return;
    previous = cell;
    const rect = cell.getBoundingClientRect();
    const reduced = reduce.matches;
    actor.hidden = reduced && mode !== "rest";
    const width = actor.offsetWidth || innerWidth * .05;
    const height = actor.offsetHeight || innerWidth * .033;
    const end = {
      x:Math.max(0, Math.min(innerWidth - width, rect.right - width - innerWidth * .005)),
      y:Math.max(0, rect.bottom - height - innerWidth * .003)
    };
    const start = position || { x:mode === "fly" ? -width : innerWidth * .011, y:end.y };
    position = end;
    actor.style.transform = move(end);
    actor.classList.toggle("left", mode !== "rest" && end.x < start.x);
    if (reduced || !actor.animate || mode === "rest") {
      receive(cell);
      return;
    }
    const distance = (Math.abs(end.x - start.x) + Math.abs(end.y - start.y)) * 1920 / innerWidth;
    const duration = Math.min(mode === "fly" ? 1900 : 1450, 630 + distance);
    actor.classList.add("run");
    trip = mode === "fly" ? flight(start, end, duration) : walk(start, end, duration);
    arrival = setTimeout(() => receive(cell), duration);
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
