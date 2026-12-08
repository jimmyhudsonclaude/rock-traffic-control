(() => {
  const id = "christmas-village";
  const slotMs = 7000;
  const base = document.currentScript?.src || new URL("themes/" + id + "/theme.js", document.baseURI);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let ctx, actor, timer, arrival, cleanup, motion, previous, position, highlighted;
  const decorated = new Set();
  const months = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];

  function monthFrom(text) {
    const part = text?.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\b/i);
    return part ? months.indexOf(part[1].toLowerCase()) : null;
  }

  function calendarDates(app) {
    return [...app.querySelectorAll(".week")].flatMap(week => {
      const cells = [...week.querySelectorAll(".cell")];
      return [...week.querySelectorAll(".dh")].map(heading => ({
        heading,
        day: Number(heading.querySelector(".num")?.textContent),
        month: monthFrom(heading.querySelector(".mon")?.textContent),
        today: Boolean(heading.querySelector(".badge")),
        cell: cells.find(node => node.style.gridColumnStart === heading.style.gridColumnStart)
      }));
    }).filter(({ day, cell }) => day >= 1 && day <= 31 && cell);
  }

  function firstMonth(app, dates) {
    const rangeMonth = monthFrom(app.querySelector(".range-title span")?.textContent);
    if (rangeMonth != null) return rangeMonth;
    let index = dates.findIndex(date => date.month != null);
    let month = index >= 0 ? dates[index].month : null;
    if (month == null) {
      index = dates.findIndex(date => date.today);
      month = monthFrom(app.querySelector(".sday.today .sh span")?.textContent)
        ?? monthFrom(app.querySelector("#date")?.textContent);
    }
    if (index < 0 || month == null) return null;
    for (let i = index; i > 0; i--) {
      if (dates[i].day < dates[i-1].day) month = (month + 11) % 12;
    }
    return month;
  }

  function decorate(app) {
    const dates = calendarDates(app);
    let month = firstMonth(app, dates);
    let last = 0;
    dates.forEach(({ heading, day, month: label, today, cell }, i) => {
      if (label != null) month = label;
      else if (month != null && day < last) month = (month + 1) % 12;
      last = day;
      const christmas = month === 11 && day === 25;
      if (christmas || (day * 13 + i * 3) % 11 < 4) {
        cell.classList.add("rtc-christmas-snow");
        decorated.add(cell);
      }
      if (christmas) {
        cell.classList.add("rtc-christmas-day");
        heading.classList.add("rtc-christmas-heading");
        if (today) heading.classList.add("rtc-christmas-today");
        decorated.add(heading);
      }
    });
  }

  function clearDecoration() {
    for (const element of decorated) {
      element.classList.remove("rtc-christmas-snow", "rtc-christmas-day", "rtc-christmas-heading", "rtc-christmas-today");
    }
    decorated.clear();
  }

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

  const translate = point => `translate(${point.x}px,${point.y}px)`;

  function visit() {
    if (!ctx || document.hidden || document.body.classList.contains("slides-on")) return;
    clearVisit();
    const width = innerWidth * .057;
    const height = innerWidth * .048;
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
      cleanup = setTimeout(clearVisit, 2180);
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
    const middle = { x:start.x, y:end.y };
    const duration = Math.min(1550, 570 + (Math.abs(end.x - start.x) + Math.abs(end.y - start.y)) * 1920 / innerWidth);
    actor.classList.add("run");
    motion = actor.animate([
      { transform:translate(start) },
      { transform:translate(middle), offset:.42 },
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
      clearDecoration();
      ctx = next;
      decorate(next.app);
      previous = position = null;
      if (!actor) actor = makeActor();
      schedule();
    },
    stop() {
      clearTimeout(timer);
      timer = null;
      clearVisit();
      clearDecoration();
      actor?.remove();
      actor = ctx = previous = position = null;
    }
  };
})();
