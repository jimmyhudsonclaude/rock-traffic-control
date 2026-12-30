(() => {
  const id = 'flightpath';
  let changes = [];
  function stop() {
    for (const el of changes) el.removeAttribute('data-rtc-month');
    changes = [];
  }
  RTC_THEMES.hooks[id] = {
    afterRender({app, screen}) {
      stop();
      if (Number(screen) !== 1) return;
      const headers = Array.from(app.querySelectorAll('.tv1 .dh'));
      const current = headers.findIndex(h => h.querySelector('.badge') || h.previousElementSibling?.classList.contains('today'));
      if (current < 0) return;
      const now = new Date();
      const parts = new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(now);
      const date = Object.fromEntries(parts.map(p=>[p.type,Number(p.value)]));
      const anchor = Date.UTC(date.year,date.month-1,date.day);
      const month = new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short'});
      headers.forEach((header,index)=>{
        const el = header.querySelector('.num');
        const day = new Date(anchor+(index-current)*86400000);
        if (!el || el.children.length || header.querySelector('.mon') || Number(el.textContent)!==day.getUTCDate()) return;
        el.setAttribute('data-rtc-month',month.format(day));
        changes.push(el);
      });
    }, stop
  };
})();
