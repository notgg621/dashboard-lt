/* Calendário da barra de períodos: um dia único ou um intervalo (pedido de 16/12).
   O período escolhido fica em S.ui.period como "d:AAAA-MM-DD:AAAA-MM-DD" e quem lê é perPick(), no index.html. */
(() => {
  const bar = document.getElementById('perBar'); if (!bar) return;
  const MES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const pop = document.createElement('div'); pop.className = 'cal'; pop.hidden = true; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Escolher um dia ou um período');
  bar.appendChild(pop);
  let a = '', b = '', hov = '', ym = '', foc = '';
  const btn = () => bar.querySelector('[data-cal]');
  const minDay = () => addDays(today(), -36 * 30); /* a Meta guarda cerca de 3 anos */
  const moveYm = (s, n) => { const [y, m] = s.split('-').map(Number), d = new Date(y, m - 1 + n, 1); return iso(d).slice(0, 7); };
  const ends = () => { const e = b || (hov && a ? hov : a); return a ? [a, e].sort() : ['', '']; };
  const info = () => {
    if (!a) return '<b>Escolha um dia</b><span>ou dois, para ver um período</span>';
    const [s, e] = ends(), n = daysBetween(s, e) + 1;
    return n === 1 ? `<b>${WD[parseISO(s).getDay()]}, ${br(s)}</b><span>ou clique até outro dia</span>` : `<b>${brShort(s)} a ${br(e)}</b><span>${n} dias</span>`;
  };
  function paint(){ /* só as marcas: passar o mouse não redesenha o calendário */
    const [s, e] = ends();
    pop.querySelectorAll('[data-day]').forEach(x => { const d = x.dataset.day;
      x.classList.toggle('cal-in', !!s && s !== e && d >= s && d <= e); x.classList.toggle('cal-s', d === s); x.classList.toggle('cal-e', d === e); x.setAttribute('aria-pressed', String(!!s && d >= s && d <= e)); });
    pop.querySelector('.cal-i').innerHTML = info(); pop.querySelector('[data-ok]').disabled = !a;
  }
  function draw(){
    const [y, m] = ym.split('-').map(Number), t = today(), mn = minDay(), first = new Date(y, m - 1, 1).getDay(), dim = new Date(y, m, 0).getDate();
    const days = Array.from({length:dim}, (_, i) => `${ym}-${pad(i + 1)}`), tab = days.includes(foc) ? foc : days.includes(a) ? a : days.includes(t) ? t : days[0];
    pop.innerHTML = `<div class="cal-h"><button type="button" data-mv="-1" aria-label="Mês anterior" ${ym <= mn.slice(0, 7) ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b aria-live="polite">${MES[m - 1]} <span>${y}</span></b><button type="button" data-mv="1" aria-label="Próximo mês" ${ym >= t.slice(0, 7) ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>
      <div class="cal-g cal-w" aria-hidden="true">${['D','S','T','Q','Q','S','S'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="cal-g cal-d">${'<span></span>'.repeat(first)}${days.map((d, i) => `<button type="button" data-day="${d}" class="${d === t ? 'cal-t' : ''}" tabindex="${d === tab ? 0 : -1}" aria-label="${br(d)}" ${d > t || d < mn ? 'disabled' : ''}><i>${i + 1}</i></button>`).join('')}</div>
      <div class="cal-f"><div class="cal-i" aria-live="polite"></div><button type="button" class="cal-ok" data-ok>Ver</button></div>`;
    paint();
  }
  function place(){
    const r = bar.getBoundingClientRect(), k = (r.width / bar.offsetWidth) || 1, c = btn().getBoundingClientRect(), w = pop.offsetWidth;
    pop.style.left = Math.max(0, Math.min(bar.offsetWidth - w, ((c.left + c.right) / 2 - r.left) / k - w / 2)) + 'px';
    pop.style.top = (c.bottom - r.top) / k + 8 + 'px';
  }
  const isOpen = () => !pop.hidden;
  function open(){
    const p = perPick(S.ui.period); a = p ? p.start : ''; b = p && p.end !== p.start ? p.end : ''; hov = foc = '';
    ym = (p ? p.end : today()).slice(0, 7);
    pop.hidden = false; bar.classList.add('cal-on'); btn().setAttribute('aria-expanded', 'true'); draw(); place();
  }
  function close(back){ if (!isOpen()) return; pop.hidden = true; bar.classList.remove('cal-on'); btn()?.setAttribute('aria-expanded', 'false'); if (back) btn()?.focus(); }
  function apply(){
    if (!a) return; const [s, e] = [a, b || a].sort();
    close(); setPer(`d:${s}:${e}`);
  }
  function pick(d){
    if (!a || b){ a = d; b = ''; }          /* começa de novo */
    else if (d === a) return apply();       /* segundo clique no mesmo dia já mostra */
    else { [a, b] = [a, d].sort(); }
    hov = ''; foc = d; paint();
  }
  bar.addEventListener('click', e => {
    if (e.target.closest('[data-cal]')) return isOpen() ? close() : open();
    if (e.target.closest('[data-p]')) return close();
    const mv = e.target.closest('[data-mv]'); if (mv){ const n = +mv.dataset.mv; ym = moveYm(ym, n); hov = ''; draw(); (pop.querySelector(`[data-mv="${n}"]:not(:disabled)`) || pop.querySelector('[data-day][tabindex="0"]'))?.focus({preventScroll:true}); return; }
    const d = e.target.closest('[data-day]'); if (d) return pick(d.dataset.day);
    if (e.target.closest('[data-ok]')) apply();
  });
  pop.addEventListener('pointerover', e => { if (!a || b) return; const d = e.target.closest('[data-day]:not(:disabled)')?.dataset.day; if (d && d !== hov){ hov = d; paint(); } });
  pop.addEventListener('pointerleave', () => { if (hov){ hov = ''; paint(); } });
  pop.addEventListener('keydown', e => {
    const d = e.target.closest('[data-day]')?.dataset.day, st = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7}[e.key]; if (!d || !st) return;
    e.preventDefault(); const n = addDays(d, st); if (n > today() || n < minDay()) return;
    foc = n; if (a && !b) hov = n;
    if (n.slice(0, 7) !== ym){ ym = n.slice(0, 7); draw(); } else paint();
    pop.querySelectorAll('[data-day]').forEach(x => x.tabIndex = x.dataset.day === n ? 0 : -1); pop.querySelector(`[data-day="${n}"]`)?.focus();
  });
  document.addEventListener('pointerdown', e => { if (isOpen() && !pop.contains(e.target) && !e.target.closest('[data-cal]')) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) close(true); });
  addEventListener('resize', () => { if (isOpen()) place(); });
  new MutationObserver(() => { if (bar.hidden) close(); }).observe(bar, {attributes:true, attributeFilter:['hidden']});
})();
