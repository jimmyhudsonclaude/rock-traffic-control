(() => {
  const id = "saturday-morning-cartoons";
  const scene = 3;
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
    const svg=(s,c='')=>'<svg class="'+c+'" viewBox="0 0 24 24" shape-rendering="crispEdges" stroke="#271c24" stroke-width=".7" stroke-linejoin="round">'+s+'</svg>';
    const brass='#f8b641',blue='#253f6a',red='#ce4837',cream='#ffefbf';
    const p=(d,f,c='')=>'<path d="'+d+'" fill="'+f+'" class="'+c+'"/>';
    const dot=(x,y,r,f)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>';
    const g=(c,s)=>'<g class="'+c+'">'+s+'</g>';
    const coat=f=>p('M9 13H14V14H16V18H13V19H9Z',f);
    const props=[
      svg(coat(blue)+p('M5 4V2H7V1H16V2H19V4Z',blue)+p('M6 4H20V5H6Z',brass)+p('M10 5H21L19 6H10Z',blue)+dot(13,3,1,brass)+dot(12,15,.6,brass)+dot(12,17,.6,brass)+g('at',p('M11 11H17V13H14V12H11Z',brass)+g('rise',p('M18 10L21 7L20 11M18 12L23 11L22 13',cream))))+
      svg(p('M-6 18V6H4V10H13V5H17V10H20V16L24 19Z',red)+p('M-7 6V4H6V6ZM4 11H20V16H4Z',blue)+p('M-4 8H1V12H-4Z',cream)+dot(0,19,4,brass)+dot(9,19,4,brass)+dot(18,19,3,brass)+g('rise',dot(15,2,2,cream)+dot(11,-1,3,cream)),'cross'),
      svg(coat('#11767c')+p('M4 5L8 1H16L20 5V11L17 14H7L4 11ZM7 6V10L9 12H15L17 10V6L15 4H9Z',brass)+p('M3 6H5V10H3ZM19 6H21V10H19ZM7 13H17V15H7Z','#c27527')+dot(12,8,5,'#7feeff33')+g('rise',dot(21,8,1,'#aaffff')+dot(23,5,.7,'white')+dot(21,3,.5,'white'))+g('at',p('M18 18H25V22H18Z','#ae562c')+dot(21,18,1.4,brass)+dot(23,18,1,cream)+p('M18 18V16H25V18Z',brass,'lid')+p('M21 19H22V21H21Z',brass))),
      svg(coat('#995929')+p('M5 5V3H18V5Z','#734027')+dot(10,4,2,brass)+dot(15,4,2,brass)+dot(10,4,1,'#82fafa')+dot(15,4,1,'#82fafa')+p('M16 19L18 12L17 9L19 7V10L21 9V7L22 10L20 12L18 19Z','#cce1ea','tool')+g('at',g('turn',Array.from({length:8},(_,i)=>'<rect x="21" y="12" width="2" height="4" transform="rotate('+i*45+' 22 17)" fill="#e09c43"/>').join('')+dot(22,17,3.6,brass)+dot(22,17,1.7,'#4c342b')))),
      svg(coat('#56abc7')+p('M9 14H15V15H9ZM9 17H15V18H9ZM9 19H14V21H9Z','#c6f6fa')+g('bowl',dot(16,15,1,brass)+dot(18,15,1,red)+dot(20,15,1,'#8fd877')+p('M14 15H22L20 18H16Z',cream))+g('at',g('break',p('M9 19H18V21H9Z','#60bad9')+dot(18,20,1.4,'#ffcb97')+p('M11 15H20V18H11Z','#d6ccbe')+p('M12 16H15M13.5 15V18',blue)+dot(18,16.5,.8,red)))),
      svg(p('M2 1H7L8 -2H15L17 1H22L20 3H4Z','#c58141')+p('M7 0H17V1H7Z','#603124')+p('M8 10L12 13L15 10Z',red)+p('M5 16L3 18L1 21V16L5 14Z','#472b21')+p('M6 17H9V23H6ZM17 17H20V23H17Z','#924a2b','leg')+p('M4 15H15L18 10V7L20 9H23L26 13V15H21L20 19H6Z','#cb7940')+p('M8 14H15V17H8Z','#733829')+p('M11 14H14V18H16V19H11Z',blue)+dot(22,11,.7,'black')+p('M23 13H26V15H23Z',cream),'pony')+svg(dot(12,12,10,'#b47839')+p('M2 10L20 5L7 22L8 1L22 16L1 14L16 2L18 22L2 10','#ffcb64'),'cross weed')
    ];

    const effect = document.createElement("span");
    effect.className = "rtc-adventure-effect";
    effect.innerHTML = props[scene];
    costume.append(effect);
    node.append(costume);
    const crossing = effect.querySelector('.cross');
    if(crossing) node.append(crossing);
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
    if (highlighted) {
      highlighted.classList.remove("rtc-adventure-lit");

    }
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
    const width = innerWidth * .067;
    const height = innerWidth * .052;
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
      if(!reduced.matches && (scene===0 || scene===4)){
        const toy = actor.querySelector('.cross');
        const bounds=actor.getBoundingClientRect();
        const distance=rect.left-bounds.left+innerWidth*.004;
        toy.animate([{transform:'translateX('+distance+'px) rotate(0deg)'},{transform:'translateX(-100%) rotate('+(scene===4?540:0)+'deg)'}],{duration:2150,fill:'both'});
      }
      cleanup = setTimeout(clearVisit, 2700);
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
