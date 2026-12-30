/* Fundos da Dashboard (refeito em 29/12): 20 fotos em alta (e as dele) + 8 cores, 4 efeitos.
 * m e p = brilho médio e das partes claras de cada foto (medidos). Com eles o escurecimento sai certo sozinho:
 * foto clara escurece mais, foto escura quase nada, e o número branco lê bem em todas.
 * Leve: miniatura só ao abrir a janela; grande, só a escolhida; o desfoque já vem pronto do servidor. */
(() => {
  const FOTOS = [
    /* do Rhuan: fica no próprio site, já nas 4 versões */
    ['money',     'Money Talks',       'img/fundos/money',                .16, .67, '#121215', 'm', .82], /* traço fino atrás de número: escurece mais, vira marca d'água */
    /* clássicas */
    ['elcapitan', 'El Capitan',        'photo-1634144286188-abdb3655d6e3', .35, .83, '#65564f', 'c'],
    ['yosemite',  'Yosemite',          'photo-1597792788830-a239d80ee5d6', .40, .85, '#62695d', 'c'],
    ['sierra2',   'Sierra Nevada',     'photo-1507315991476-aece7be22af9', .31, .69, '#544b5a', 'c'],
    ['bigsur2',   'Big Sur',           'photo-1465700679083-8d390e5af3b0', .38, .88, '#58655d', 'c'],
    ['mojave2',   'Dunas do Mojave',   'photo-1708748513828-2227f6d39c04', .24, .54, '#5b3624', 'c'],
    ['serra',     'Serra Azul',        'photo-1552845108-5f775a2ccb9b',    .27, .63, '#1a4c7c', 'c'],
    ['fuji',      'Monte Fuji',        'photo-1635861105962-ff85ca1ce355', .26, .79, '#224a64', 'c'],
    ['lago',      'Lago ao Anoitecer', 'photo-1598971003065-77168a673f02', .24, .72, '#393e46', 'c'],
    ['terra',     'Terra à Noite',     'photo-1451187580459-43490279c0fa', .10, .28, '#161a23', 'c'],
    ['aurora2',   'Aurora Boreal',     'photo-1604608672516-f1b9b1d37076', .23, .56, '#134641', 'c'],
    /* variadas */
    ['pico',      'Pico Nevado',       'photo-1554176259-aa961fc32671',    .18, .33, '#25303a', 'v'],
    ['himalaia',  'Himalaia',          'photo-1485470733090-0aae1788d5af', .23, .49, '#224249', 'v'],
    ['alpes2',    'Alpes Rosados',     'photo-1797170254948-b6485d2d92c8', .45, .71, '#786d98', 'v'],
    ['violeta',   'Ilha Violeta',      'photo-1760507388388-5aa97a025267', .26, .71, '#523b6a', 'v'],
    ['nuvens',    'Nuvens Douradas',   'photo-1500835176302-48dbd01f6437', .29, .78, '#544836', 'v'],
    ['mar',       'Mar Profundo',      'photo-1484387436194-cf7cb70800ce', .10, .31, '#0a1c24', 'v'],
    ['floresta',  'Floresta na Névoa', 'photo-1506452305024-9d3f02d1c9b5', .27, .64, '#424641', 'v'],
    ['duna',      'Duna Negra',        'photo-1655815226187-113f3b3d7510', .21, .40, '#353535', 'v'],
    ['seda',      'Seda Grafite',      'photo-1635151227785-429f420c6b9d', .22, .65, '#35383f', 'v'],
    ['ondas',     'Ondas Verdes',      'photo-1655841439659-0afc60676b70', .11, .38, '#0c1f1e', 'v'],
  ].map(([id, nome, foto, m, p, cor, g, min]) => ({id, nome, foto, m, p, cor, g, min}));
  const CORES = [
    ['preto', 'Preto', '#060607'],
    ['grafite', 'Grafite', '#161618'],
    ['carvao', 'Carvão', 'linear-gradient(165deg,#34343a,#111113 75%)'],
    ['ardosia', 'Ardósia', 'linear-gradient(165deg,#2b3846,#0d1116 75%)'],
    ['petroleo', 'Petróleo', 'linear-gradient(165deg,#16414d,#081216 75%)'],
    ['mata', 'Mata', 'linear-gradient(165deg,#1f4236,#09120e 75%)'],
    ['ameixa', 'Ameixa', 'linear-gradient(165deg,#3d2a51,#100b16 75%)'],
    ['vinho', 'Vinho', 'linear-gradient(165deg,#4c2433,#140a0e 75%)'],
  ].map(([id, nome, css]) => ({id, nome, css}));
  const EFEITOS = {
    nitido:   ['Nítido',      'w=2560&q=85'],
    suave:    ['Suave',       'w=1920&q=80&blur=45'],
    embacado: ['Embaçado',    'w=1200&q=75&blur=260'],
    cores:    ['Só as cores', 'w=800&q=75&blur=1200&sat=30'],
  };
  const url = (f, ef) => f.g === 'm' ? `${f.foto}-${ef}.webp` : `https://images.unsplash.com/${f.foto}?${EFEITOS[ef][1]}&auto=format&fit=crop`;
  const mini = f => f.g === 'm' ? `${f.foto}-mini.webp` : `https://images.unsplash.com/${f.foto}?w=480&h=270&q=80&auto=format&fit=crop`;
  /* quanto escurecer: 50 na régua = o ponto certo daquela foto; para os lados, mais claro ou mais escuro */
  const veu = (f, ef, regua) => {
    const certo = Math.min(.84, Math.max(ef === 'nitido' && f.min || .3, 1 - (ef === 'nitido' ? .105 : .13) / f.m, ef === 'nitido' ? 1 - .24 / f.p : 0));
    return +Math.min(.94, Math.max(.1, certo + (regua - 50) / 50 * .35)).toFixed(3);
  };
  /* quem já tinha um fundo antigo cai no parecido, em foco */
  const ANTIGO = {sonoma:'elcapitan', sequoia:'floresta', yosemite:'yosemite', tahoe:'lago', bigsur:'bigsur2', monterey:'himalaia', ventura:'duna', mojave:'aurora2', catalina:'mar', sierra:'pico', elcap:'nuvens', aurora:'aurora2', alpes:'floresta', fiordes:'serra', horizonte:'nuvens', obsidiana:'grafite', meianoite:'ardosia'};
  const arruma = s => {
    const st = {id:'pico', ef:'nitido', regua:50, cards:true, cardE:0, cardB:14}; /* cardE: escurecer os cards em %; cardB: desfoque deles em px */
    if (!s || typeof s !== 'object') return st;
    for (const [k, max] of [['cardE', 100], ['cardB', 40]]) if (s[k] != null && Number.isFinite(+s[k])) st[k] = Math.min(max, Math.max(0, +s[k]));
    if (s.cards === false) st.cards = false;
    if (s.v === 2){ st.ef = EFEITOS[s.ef] ? s.ef : st.ef; st.regua = Number.isFinite(+s.regua) ? Math.min(100, Math.max(0, +s.regua)) : 50; }
    const id = s.v === 2 ? s.id : ANTIGO[s.id] || s.id;
    if (FOTOS.some(f => f.id === id) || CORES.some(c => c.id === id)) st.id = id;
    return st;
  };
  /* cor do card: branco a 5% por cima de um escuro de 0 a 80% */
  const card = e => { const a = e / 100 * .8, t = .05 + a * .95, c = Math.round((.05 * 255 + a * .95 * 14) / t); return `rgba(${c},${c},${c},${+t.toFixed(3)})`; };
  globalThis.FUNDO = {FOTOS, CORES, EFEITOS, url, veu, arruma, card};
  if (typeof document === 'undefined') return; /* teste em qa/fundo.test.js */

  const KEY = 'painel-bg-v1';
  let salvo = null; try { salvo = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch(_) {}
  const st = arruma(salvo);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({v:2, ...st})); } catch(_) {} };

  const layer = document.createElement('div');
  layer.id = 'bgLayer';
  layer.innerHTML = '<div class="bg-solid"></div><div class="bg-img"></div><div class="bg-img"></div><div class="bg-calma"></div><div class="bg-scrim"></div>';
  document.body.prepend(layer);
  const solidEl = layer.querySelector('.bg-solid'), scrimEl = layer.querySelector('.bg-scrim'), calmaEl = layer.querySelector('.bg-calma');
  let [cima, baixo] = layer.querySelectorAll('.bg-img'), noAr = '', vez = 0;

  function apply(){
    const raiz = document.documentElement.style;
    raiz.setProperty('--fo', st.cards ? card(st.cardE) : 'transparent'); raiz.setProperty('--card-b', st.cardB + 'px');
    document.body.classList.toggle('card-b', st.cards && st.cardB > 0);
    document.body.classList.toggle('sem-card', !st.cards);
    const f = FOTOS.find(x => x.id === st.id), n = ++vez; /* só a última escolha vale, mesmo que uma foto antiga demore a chegar */
    document.body.dataset.bgMode = f ? st.ef : 'cor';
    document.body.classList.toggle('has-bg-photo', !!f);
    scrimEl.style.opacity = f ? veu(f, st.ef, st.regua) : 0;
    /* fora do Resumo só tem tabela: a mesma foto entra desfocada por cima, para nada brigar com os números */
    calmaEl.style.backgroundImage = f && st.ef !== 'cores' ? `url("${url(f, 'embacado')}")` : '';
    if (!f){
      solidEl.style.background = CORES.find(c => c.id === st.id).css;
      cima.classList.remove('on'); baixo.classList.remove('on'); noAr = '';
      return;
    }
    const u = url(f, st.ef); if (noAr === u) return;
    if (!noAr) solidEl.style.background = f.cor; /* a cor da foto enquanto ela chega: sem tela preta */
    const pre = new Image();
    pre.onload = async () => {
      try { await pre.decode(); } catch(_) {}
      if (n !== vez) return;
      noAr = u; [cima, baixo] = [baixo, cima];
      /* a nova aparece por cima e a antiga só sai depois: sem piscada escura no meio */
      cima.classList.remove('on'); cima.style.transition = 'none'; cima.style.zIndex = 1; baixo.style.zIndex = 0;
      cima.style.backgroundImage = `url("${u}")`; void cima.offsetWidth; cima.style.transition = '';
      cima.classList.add('on');
      setTimeout(() => { if (n === vez) baixo.classList.remove('on'); }, 700);
    };
    pre.onerror = () => { if (n !== vez) return; solidEl.style.background = f.cor; cima.classList.remove('on'); baixo.classList.remove('on'); noAr = ''; }; /* foto fora do ar: fica a cor dela */
    pre.src = u;
  }
  const resumo = document.getElementById('sec-resumo');
  const tela = () => { layer.dataset.tela = !resumo || resumo.classList.contains('on') ? 'resumo' : 'tabela'; };
  if (resumo) new MutationObserver(tela).observe(resumo, {attributes:true, attributeFilter:['class']});
  tela();
  apply();
  if (salvo && salvo.v !== 2) save();

  let modal = null;
  function marca(){
    if (!modal) return;
    const foto = FOTOS.some(f => f.id === st.id);
    modal.querySelectorAll('[data-bgm]').forEach(b => { b.classList.toggle('on', foto && b.dataset.bgm === st.ef); b.disabled = !foto; });
    modal.querySelectorAll('[data-bgid]').forEach(b => { const on = b.dataset.bgid === st.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    modal.querySelectorAll('[data-bgcard]').forEach(b => { const on = (b.dataset.bgcard === '1') === st.cards; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    modal.querySelector('.bg-ctrls').classList.toggle('off', !foto);
    modal.querySelector('#bgCardE').value = st.cardE; modal.querySelector('#bgCardEV').textContent = st.cardE ? st.cardE + '%' : 'Não';
    modal.querySelector('#bgCardB').value = st.cardB; modal.querySelector('#bgCardBV').textContent = st.cardB ? Math.round(st.cardB / 40 * 100) + '%' : 'Não';
    const r = modal.querySelector('#bgDim'); r.disabled = !foto; r.value = st.regua;
    modal.querySelector('#bgDimV').textContent = st.regua === 50 ? 'Ideal' : (st.regua > 50 ? '+' : '−') + Math.abs(st.regua - 50) * 2 + '%';
  }
  const grade = g => `<div class="bg-grid">${FOTOS.filter(f => f.g === g).map(f => `<button type="button" class="bg-ph" data-bgid="${f.id}" style="background:${f.cor}"><img src="${mini(f)}" alt=""><span>${f.nome}</span></button>`).join('')}</div>`;
  function openBg(){
    if (!modal){
      modal = document.createElement('div');
      modal.id = 'bgModal';
      modal.className = 'ov';
      modal.innerHTML = `<div class="card modal bg-box" role="dialog" aria-modal="true" aria-label="Fundos">
        <div class="m-head"><div><h3>Fundos</h3><small class="cfg-sub">Clique e veja na hora, atrás desta janela</small></div><button class="m-x" data-close aria-label="Fechar">×</button></div>
        <div class="bg-ctrls">
          <div class="seg" role="group" aria-label="Efeito da foto">${Object.entries(EFEITOS).map(([k, [nome]]) => `<button type="button" data-bgm="${k}">${nome}</button>`).join('')}</div>
          <label class="bg-dim"><span>Escurecer o Fundo</span><input type="range" id="bgDim" min="0" max="100" step="5"><em id="bgDimV"></em></label>
        </div>
        <div class="bg-ctrls bg-cards">
          <div class="seg" role="group" aria-label="Fundo dos cards"><button type="button" data-bgcard="1">Com Cards</button><button type="button" data-bgcard="0">Sem Fundo</button></div>
          <label class="bg-dim"><span>Escurecer os Cards</span><input type="range" id="bgCardE" min="0" max="100" step="5"><em id="bgCardEV"></em></label>
          <label class="bg-dim"><span>Desfocar os Cards</span><input type="range" id="bgCardB" min="0" max="40" step="2"><em id="bgCardBV"></em></label>
        </div>
        <div class="bg-sec">Seus</div>${grade('m')}
        <div class="bg-sec">Clássicos</div>${grade('c')}
        <div class="bg-sec">Variados</div>${grade('v')}
        <div class="bg-sec">Cores</div>
        <div class="bg-solids">${CORES.map(c => `<button type="button" class="bg-sw" data-bgid="${c.id}"><i style="background:${c.css}"></i><span>${c.nome}</span></button>`).join('')}</div>
      </div>`;
      document.body.appendChild(modal);
      modal.addEventListener('mousedown', e => { if (e.target === modal) modal.classList.remove('on'); });
      modal.addEventListener('click', e => {
        if (e.target.closest('[data-close]')){ modal.classList.remove('on'); return; }
        const k = e.target.closest('[data-bgcard]'); if (k){ st.cards = k.dataset.bgcard === '1'; save(); apply(); marca(); return; }
        const m = e.target.closest('[data-bgm]'), g = e.target.closest('[data-bgid]');
        if (m) st.ef = m.dataset.bgm; else if (g) st.id = g.dataset.bgid; else return;
        save(); apply(); marca();
      });
      const REGUA = {bgDim:'regua', bgCardE:'cardE', bgCardB:'cardB'};
      modal.addEventListener('input', e => { const k = REGUA[e.target.id]; if (!k) return; st[k] = +e.target.value; if (k !== 'regua') st.cards = true; /* mexeu no card = quer ver o card */ save(); apply(); marca(); });
    }
    marca();
    modal.classList.add('on');
  }

  window.BG = {open: openBg, apply};
})();
