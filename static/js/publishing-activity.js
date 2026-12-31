(() => {
  const root = document.querySelector('[data-publishing-activity]');
  if (!root) return;
  const select = root.querySelector('[data-publishing-year]');
  const panels = [...root.querySelectorAll('[data-publishing-year-panel]')];
  const boundPanels = new WeakSet();
  const filters = root.querySelector('[data-publishing-filters]');
  const buttons = [...filters.querySelectorAll('button')];
  const summary = root.querySelector('[data-publishing-summary]');
  const source = panels.filter(p => p.dataset.publishingYearPanel !== 'recent')
    .flatMap(p => [...p.querySelectorAll('[data-published-date]')].flatMap(group =>
      [...group.querySelectorAll('[data-content-lane]')].map(row => ({day: group.dataset.publishedDate, lane: row.dataset.contentLane}))));
  // Retain the published article groups from calendar years as the source of truth.
  const articleGroups = panels.filter(p => p.dataset.publishingYearPanel !== 'recent')
    .flatMap(p => [...p.querySelectorAll('[data-published-date]')]);
  const dayKey = date => date.toISOString().slice(0, 10);
  const utcDate = day => new Date(`${day}T00:00:00Z`);
  const addDays = (date, days) => { const next = new Date(date); next.setUTCDate(next.getUTCDate() + days); return next; };
  const todayKey = () => {
    const parts = new Intl.DateTimeFormat('en', {
      timeZone: root.dataset.timeZone || 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date());
    const part = type => parts.find(p => p.type === type).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  };
  let renderedToday;
  let lane = 'all';
  const matches = row => lane === 'all' || row.lane === lane;
  const dateLabel = day => new Intl.DateTimeFormat('en', {month:'long', day:'numeric', year:'numeric', timeZone:'UTC'}).format(new Date(`${day}T00:00:00Z`));
  const articleLabel = n => `${n} article${n === 1 ? '' : 's'}`;
  function updateSummary() {
    const records = source.filter(matches);
    const thisYear = records.filter(r => r.day.startsWith(root.dataset.currentYear));
    const latest = records.map(r => r.day).sort().at(-1);
    summary.replaceChildren();
    for (const [label, value] of [
      [`Articles in ${root.dataset.currentYear}`, thisYear.length],
      [`Publishing days in ${root.dataset.currentYear}`, new Set(thisYear.map(r => r.day)).size],
      ['Latest article', latest ? dateLabel(latest) : 'No articles yet']
    ]) {
      const group = document.createElement('div');
      const dt = document.createElement('dt'); dt.textContent = label;
      const dd = document.createElement('dd'); dd.textContent = value;
      group.append(dt, dd); summary.append(group);
    }
  }
  function filterPanels() {
    for (const panel of panels) {
      const counts = new Map();
      let total = 0;
      panel.querySelectorAll('[data-published-date]').forEach(group => {
        let count = 0;
        group.querySelectorAll('[data-content-lane]').forEach(row => {
          row.hidden = !matches({lane: row.dataset.contentLane});
          if (!row.hidden) count++;
        });
        group.hidden = count === 0;
        if (count) counts.set(group.dataset.publishedDate, count);
        total += count;
      });
      panel.querySelectorAll('[data-date]').forEach(cell => {
        const day = cell.dataset.date;
        const count = counts.get(day) || 0;
        const future = day > renderedToday;
        cell.classList.toggle('publishing-future', future);
        const label = `${dateLabel(day)}: ${future ? 'future date' : `${articleLabel(count)} published`}`;
        cell.dataset.level = Math.min(4, count);
        cell.dataset.dayLabel = label; cell.title = label;
        if (cell.tagName === 'A') {
          cell.setAttribute('aria-label', label);
          if (count) {
            const prefix = panel.dataset.publishingYearPanel === 'recent' ? 'published-recent-' : 'published-';
            cell.href = `#${prefix}${day}`;
            cell.removeAttribute('aria-disabled'); cell.removeAttribute('tabindex');
          } else {
            cell.removeAttribute('href'); cell.setAttribute('aria-disabled', 'true'); cell.tabIndex = -1;
          }
        }
      });
      const period = panel.dataset.periodLabel;
      panel.querySelector('h2').textContent = `${articleLabel(total)} published ${period}`;
      const status = panel.querySelector('[data-publishing-day-status]');
      status.dataset.defaultLabel = `${counts.size} publishing day${counts.size === 1 ? '' : 's'} ${period}`;
      status.textContent = status.dataset.defaultLabel;
      panel.querySelector('[data-publishing-empty]').hidden = total !== 0;
    }
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.publishingLane === lane)));
    updateSummary();
  }
  function renderCalendar(panel, start, end) {
    const offset = start.getUTCDay();
    const days = Math.round((end - start) / 86400000);
    const calendar = panel.querySelector('.publishing-calendar');
    calendar.style.setProperty('--publishing-weeks', Math.ceil((days + offset) / 7));
    const months = panel.querySelector('.publishing-months');
    const cells = panel.querySelector('.publishing-cells');
    months.replaceChildren(); cells.replaceChildren();
    const datesWithArticles = new Set([...panel.querySelectorAll('[data-published-date]')].map(g => g.dataset.publishedDate));
    for (let i = 0; i < offset; i++) {
      const pad = document.createElement('span');
      pad.className = 'publishing-day publishing-padding'; pad.setAttribute('aria-hidden', 'true'); cells.append(pad);
    }
    for (let i = 0; i < days; i++) {
      const date = addDays(start, i);
      const day = dayKey(date);
      if (date.getUTCDate() === 1) {
        const label = document.createElement('span');
        label.style.gridColumn = 1 + Math.floor((i + offset) / 7);
        label.textContent = new Intl.DateTimeFormat('en', {month:'short', timeZone:'UTC'}).format(date);
        months.append(label);
      }
      const cell = document.createElement(datesWithArticles.has(day) ? 'a' : 'span');
      cell.className = 'publishing-day'; cell.dataset.date = day; cells.append(cell);
    }
    panel.querySelector('.publishing-note').textContent = `${dateLabel(dayKey(start))} – ${dateLabel(dayKey(addDays(end, -1)))}`;
  }
  function refreshDates() {
    const today = todayKey();
    if (today === renderedToday) return;
    renderedToday = today;
    const currentYear = Number(today.slice(0, 4));
    root.dataset.currentYear = currentYear;
    const latestYear = Math.max(...panels.filter(p => p.dataset.publishingYearPanel !== 'recent').map(p => Number(p.dataset.publishingYearPanel)));
    for (let year = latestYear + 1; year <= currentYear; year++) {
      const panel = panels.find(p => p.dataset.publishingYearPanel === String(latestYear)).cloneNode(true);
      panel.id = `publishing-${year}`; panel.dataset.publishingYearPanel = year;
      panel.dataset.periodLabel = `in ${year}`;
      panel.setAttribute('aria-labelledby', `publishing-heading-${year}`);
      panel.querySelector('h2').id = `publishing-heading-${year}`;
      const empty = panel.querySelector('[data-publishing-empty]').cloneNode(true);
      empty.textContent = `No articles published in ${year}.`;
      panel.querySelector('.publishing-articles').replaceChildren(empty);
      panel.querySelector('.publishing-scroll').setAttribute('aria-label', `${year} publishing calendar; scroll horizontally on small screens`);
      renderCalendar(panel, utcDate(`${year}-01-01`), utcDate(`${year + 1}-01-01`));
      const firstYearPanel = panels.find(p => p.dataset.publishingYearPanel !== 'recent');
      firstYearPanel.before(panel); panels.push(panel);
      const option = document.createElement('option'); option.value = year; option.textContent = year;
      select.options[0].after(option);
      bindPanel(panel);
    }
    const recent = panels.find(p => p.dataset.publishingYearPanel === 'recent');
    const end = addDays(utcDate(today), 1);
    const start = new Date(end); start.setUTCFullYear(start.getUTCFullYear() - 1);
    const groups = articleGroups.filter(g => g.dataset.publishedDate >= dayKey(start) && g.dataset.publishedDate <= today)
      .sort((a,b) => b.dataset.publishedDate.localeCompare(a.dataset.publishedDate))
      .map(group => { const clone = group.cloneNode(true); clone.id = `published-recent-${clone.dataset.publishedDate}`; return clone; });
    const empty = recent.querySelector('[data-publishing-empty]');
    recent.querySelector('.publishing-articles').replaceChildren(...groups, empty);
    renderCalendar(recent, start, end);
    filterPanels(); showYear(select.value);
  }
  function showYear(year, scrollToLatest = true) {
    if (![...select.options].some(option => option.value === year)) year = 'recent';
    select.value = year;
    panels.forEach(panel => {
      panel.hidden = panel.dataset.publishingYearPanel !== year;
      if (!panel.hidden && scrollToLatest) {
        const scroll = panel.querySelector('.publishing-scroll');
        const activeDays = panel.querySelectorAll('a.publishing-day[href]');
        const latest = activeDays[activeDays.length - 1];
        scroll.scrollLeft = 0;
        if (latest) scroll.scrollLeft = Math.max(0, latest.getBoundingClientRect().right - scroll.getBoundingClientRect().right + 28);
      }
    });
  }
  function saveLane() {
    const url = new URL(location.href);
    if (lane === 'all') url.searchParams.delete('type'); else url.searchParams.set('type', lane);
    history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }
  function revealHash() {
    const target = document.getElementById(location.hash.slice(1));
    const panel = target?.closest('[data-publishing-year-panel]');
    if (panel) {
      if (target.matches('[data-published-date]') && target.hidden) { lane = 'all'; filterPanels(); saveLane(); }
      showYear(panel.dataset.publishingYearPanel);
      target.scrollIntoView({block:'start'});
      if (target.classList.contains('publishing-date-group')) target.focus({preventScroll:true});
    }
  }
  const requestedLane = new URLSearchParams(location.search).get('type');
  if (buttons.some(b => b.dataset.publishingLane === requestedLane)) lane = requestedLane;
  select.closest('label').hidden = false;
  filters.hidden = false; summary.hidden = false;
  refreshDates(); revealHash();
  select.addEventListener('change', () => {
    showYear(select.value);
    history.replaceState(null, '', `${location.pathname}${location.search}#publishing-${select.value}`);
  });
  buttons.forEach(button => button.addEventListener('click', () => {
    lane = button.dataset.publishingLane;
    filterPanels(); showYear(select.value);
    history.replaceState(null, '', `${location.pathname}${location.search}#publishing-${select.value}`);
    saveLane();
  }));
  window.addEventListener('hashchange', revealHash);
  function bindPanel(panel) {
    if (boundPanels.has(panel)) return;
    boundPanels.add(panel);
    const status = panel.querySelector('[data-publishing-day-status]');
    function describe(event) {
      const cell = event.target.closest('[data-day-label]');
      if (cell) status.textContent = cell.dataset.dayLabel;
    }
    panel.addEventListener('pointerover', describe); panel.addEventListener('focusin', describe);
    const reset = () => { status.textContent = status.dataset.defaultLabel; };
    panel.querySelector('.publishing-scroll').addEventListener('pointerleave', reset);
    panel.querySelector('.publishing-scroll').addEventListener('focusout', event => { if (!event.currentTarget.contains(event.relatedTarget)) reset(); });
  }
  panels.forEach(bindPanel);
  window.addEventListener('pageshow', refreshDates);
  window.addEventListener('focus', refreshDates);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshDates(); });
  // Also advance a tab that stays open overnight; no site rebuild is needed.
  window.setInterval(refreshDates, 60000);
})();
