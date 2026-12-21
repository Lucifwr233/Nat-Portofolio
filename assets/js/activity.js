(() => {
  const period = document.querySelector('#activity-year');
  const grid = document.querySelector('.calendar');
  const tip = document.querySelector('#activity-tip');
  const viewport = grid.parentElement;
  const dayMs = 86400000;
  const format = options => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options });
  const month = format({ month: 'short' });
  const fullDate = format({ dateStyle: 'medium' });
  const label = n => n.toLocaleString('en-US') + (n === 1 ? ' contribution' : ' contributions');
  let data = window.githubActivity;
  let cells;

  function render() {
    tip.hidden = true;
    const latest = Date.parse(data.through);
    const year = Number(period.value);
    const end = year ? Math.min(latest, Date.UTC(year, 11, 31)) : latest;
    const start = year ? Date.UTC(year, 0, 1) : end - 364 * dayMs;
    const offset = new Date(start).getUTCDay();
    const length = (end - start) / dayMs + 1;
    const weeks = Math.ceil((offset + length) / 7);
    grid.style.setProperty('--weeks', weeks);
    grid.style.minWidth = (weeks * 13 + 36) + 'px';
    grid.replaceChildren();
    function addLabel(text, col, row) {
      const span = document.createElement('span');
      span.textContent = text;
      span.style.gridArea = row + ' / ' + col;
      span.setAttribute('aria-hidden', 'true');
      grid.append(span);
    }
    ['Mon', 'Wed', 'Fri'].forEach((name, i) => addLabel(name, 1, 3 + i * 2));
    cells = [];
    let total = 0;
    let lastMonth = -5;
    for (let i = 0; i < length; i++) {
      const date = new Date(start + i * dayMs);
      const col = 2 + Math.floor((offset + i) / 7);
      if (date.getUTCDate() === 1 && col - lastMonth >= 3 && col <= weeks) {
        addLabel(month.format(date), col, 1);
        lastMonth = col;
      }
      const count = data.counts[date.toISOString().slice(0, 10)] || 0;
      total += count;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.tabIndex = i === length - 1 ? 0 : -1;
      cell.style.gridArea = (2 + date.getUTCDay()) + ' / ' + col;
      cell.dataset.level = count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 10 ? 3 : 4;
      cell.setAttribute('aria-label', label(count) + ' on ' + fullDate.format(date));
      cells.push(cell);
      grid.append(cell);
    }
    document.querySelector('#activity-total').textContent = label(total) + (year ? ' in ' + year : ' in the last 12 months');
    document.querySelector('#activity-date').textContent = 'Data through ' + fullDate.format(latest);
    viewport.scrollLeft = viewport.scrollWidth;
  }

  function load(snapshot) {
    const selected = period.value;
    data = snapshot;
    period.replaceChildren(new Option('Last 12 months', ''));
    for (let year = Number(data.through.slice(0, 4)); year >= 2021; year--) {
      period.add(new Option(year, year));
    }
    period.value = selected;
    period.hidden = document.querySelector('#activity-content').hidden = false;
    render();
  }

  function show(event) {
    const cell = event.target.closest('button');
    if (!cell) return;
    tip.textContent = cell.getAttribute('aria-label');
    tip.hidden = false;
    const rect = cell.getBoundingClientRect();
    tip.style.left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6,
      rect.left + rect.width / 2 - tip.offsetWidth / 2)) + 'px';
    tip.style.top = (rect.top > 48 ? rect.top - tip.offsetHeight - 6 : rect.bottom + 6) + 'px';
  }
  ['pointerover', 'focusin', 'click'].forEach(name => grid.addEventListener(name, show));
  const hide = () => { tip.hidden = true; };
  grid.addEventListener('pointerleave', hide);
  grid.addEventListener('focusout', hide);
  window.addEventListener('scroll', hide, true);
  window.addEventListener('resize', hide);
  document.addEventListener('pointerdown', event => { if (!grid.contains(event.target)) hide(); });
  grid.addEventListener('keydown', event => {
    if (event.key === 'Escape') return hide();
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = cells[cells.indexOf(event.target) + step];
    if (next) {
      grid.querySelector('[tabindex="0"]').tabIndex = -1;
      next.tabIndex = 0;
      next.focus();
    }
  });
  period.addEventListener('change', render);
  if (data) load(data);

  // The scheduled workflow publishes JSON only. Keep the bundled history offline.
  async function refresh() {
    try {
      const response = await fetch('https://raw.githubusercontent.com/Lucifwr233/Nat-Portofolio/portfolio-activity/activity.json');
      if (!response.ok) return;
      const latest = await response.json();
      if (!/^\d{4}-\d\d-\d\d$/.test(latest.through) || !Number.isFinite(Date.parse(latest.through)) ||
          latest.through > new Date().toISOString().slice(0, 10) || (data && latest.through < data.through) ||
          !latest.counts || !Object.keys(latest.counts).length ||
          !Object.values(latest.counts).every(n => Number.isSafeInteger(n) && n >= 0)) return;
      if (data && latest.through === data.through && JSON.stringify(latest.counts) === JSON.stringify(data.counts)) return;
      load(latest);
    } catch { /* Offline or the first scheduled export has not run yet. */ }
  }
  refresh();
})();
