/* Seletor de Backgrounds 4K (Paisagens estilo macOS + Sólidos Grafite)
 * Leve: thumbs lazy-load só ao abrir o seletor; 4K carrega apenas a imagem ativa. */
(() => {
  const KEY = 'painel-bg-v1';
  const SOLIDS = [
    { id:'grafite', name:'Grafite Puro', css:'#050506' },
    { id:'obsidiana', name:'Obsidiana', css:'radial-gradient(ellipse 80% 60% at 50% 0%, #17171c, #050506)' },
    { id:'carvao', name:'Carvão Fosco', css:'linear-gradient(160deg, #141418 0%, #050506 75%)' },
    { id:'ardosia', name:'Ardósia', css:'radial-gradient(ellipse 90% 70% at 20% 10%, #1c1e24, #050506)' },
    { id:'meianoite', name:'Meia-Noite', css:'radial-gradient(ellipse 85% 65% at 80% 0%, #0e1726, #050506)' },
  ];
  const PHOTOS = [
    ['sonoma', 'Sonoma · Colinas', 'photo-1506744038136-46273834b3fb'],
    ['sequoia', 'Sequoia · Floresta', 'photo-1448375240586-882707db888b'],
    ['yosemite', 'Yosemite · Vale', 'photo-1426604966848-d7adac402bff'],
    ['tahoe', 'Tahoe · Lago', 'photo-1439066615861-d1af74d74000'],
    ['bigsur', 'Big Sur · Costa', 'photo-1507525428034-b723cf961d3e'],
    ['monterey', 'Monterey · Picos', 'photo-1464822759023-fed622ff2c3b'],
    ['ventura', 'Ventura · Dunas', 'photo-1509316975850-ff9c5deb0cd9'],
    ['mojave', 'Mojave · Noite', 'photo-1519681393784-d120267933ba'],
    ['catalina', 'Catalina · Oceano', 'photo-1505118380757-91f5f5632de0'],
    ['sierra', 'Sierra · Neve', 'photo-1454496522488-7a8e488e8606'],
    ['elcap', 'El Capitan · Amanhecer', 'photo-1469474968028-56623f02e42e'],
    ['aurora', 'Aurora · Islândia', 'photo-1531366936337-7c912a4589a7'],
    ['alpes', 'Alpes · Neblina', 'photo-1470071459604-3b5ec3a7fe05'],
    ['fiordes', 'Fiordes · Noruega', 'photo-1501785888041-af3ef285b470'],
    ['horizonte', 'Horizonte · Pôr do Sol', 'photo-1472214103451-9374bd1c798e'],
  ].map(([id, name, slug]) => ({
    id, name,
    thumb: `https://images.unsplash.com/${slug}?w=420&q=75&auto=format&fit=crop`,
    /* a foto já vem desfocada do servidor (29/12): antes o navegador desfocava 2.560 px, e cada widget de novo, a cada quadro */
    full: m => `https://images.unsplash.com/${slug}?w=1600&q=70&auto=format&fit=crop&blur=${m === 'grad' ? 90 : 220}`
  }));

  let st = { id:'grafite', mode:'liquid', dim:64 };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch(_) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch(_) {} };

  const layer = document.createElement('div');
  layer.id = 'bgLayer';
  layer.innerHTML = '<div class="bg-solid"></div><div class="bg-img"></div><div class="bg-scrim"></div>';
  document.body.prepend(layer);
  const solidEl = layer.querySelector('.bg-solid');
  const imgEl = layer.querySelector('.bg-img');
  const scrimEl = layer.querySelector('.bg-scrim');

  let loadedUrl = '';
  function apply(){
    const s = SOLIDS.find(x => x.id === st.id);
    const p = PHOTOS.find(x => x.id === st.id);
    const mode = st.mode || 'liquid';
    layer.dataset.mode = mode;
    document.body.dataset.bgMode = mode;
    scrimEl.style.setProperty('--bg-dim', (Math.max(20, Math.min(96, +st.dim || 64)) / 100).toFixed(2));
    if (s || !p){
      solidEl.style.background = (s || SOLIDS[0]).css;
      imgEl.classList.remove('on');
      imgEl.style.backgroundImage = '';
      loadedUrl = '';
      document.body.classList.remove('has-bg-photo');
      return;
    }
    document.body.classList.add('has-bg-photo');
    solidEl.style.background = '#050506';
    const url = p.full(mode); if (loadedUrl === url){ imgEl.classList.add('on'); return; }
    if (!loadedUrl) imgEl.classList.remove('on');
    const pre = new Image();
    pre.onload = () => {
      if (st.id !== p.id || st.mode && st.mode !== mode) return;
      loadedUrl = url;
      imgEl.style.backgroundImage = `url("${url}")`;
      requestAnimationFrame(() => imgEl.classList.add('on'));
    };
    pre.src = url;
  }
  apply();

  let modal = null;
  function renderGrid(){
    if (!modal) return;
    modal.querySelectorAll('[data-bgm]').forEach(b => b.classList.toggle('on', b.dataset.bgm === st.mode));
    modal.querySelectorAll('[data-bgid]').forEach(b => b.classList.toggle('on', b.dataset.bgid === st.id));
    const em = modal.querySelector('#bgDimV'); if (em) em.textContent = st.dim + '%';
  }
  function openBg(){
    if (!modal){
      modal = document.createElement('div');
      modal.id = 'bgModal';
      modal.className = 'ov';
      modal.innerHTML = `<div class="card modal bg-box" role="dialog" aria-modal="true" aria-label="Backgrounds">
        <div class="m-head"><div><h3>Backgrounds</h3><small class="cfg-sub">Paisagens 4K estilo MacBook & fundos Grafite</small></div><button class="m-x" data-close aria-label="Fechar">×</button></div>
        <div class="bg-ctrls">
          <div class="bg-modes">
            <span>Efeito</span>
            <div class="seg">
              <button type="button" data-bgm="grad">Degradê</button>
              <button type="button" data-bgm="blur">Embaçado</button>
              <button type="button" data-bgm="liquid">Liquid (iPhone)</button>
            </div>
          </div>
          <label class="bg-dim"><span>Escurecer</span><input type="range" id="bgDim" min="20" max="96" step="2" value="${st.dim}"><em id="bgDimV">${st.dim}%</em></label>
        </div>
        <div class="bg-sec">Sólidos</div>
        <div class="bg-solids">${SOLIDS.map(s => `<button type="button" class="bg-sw" data-bgid="${s.id}" title="${s.name}"><i style="background:${s.css}"></i><span>${s.name}</span></button>`).join('')}</div>
        <div class="bg-sec">Paisagens 4K (15)</div>
        <div class="bg-grid">${PHOTOS.map(p => `<button type="button" class="bg-ph" data-bgid="${p.id}"><img src="${p.thumb}" alt="${p.name}" loading="lazy"><span>${p.name}</span></button>`).join('')}</div>
      </div>`;
      document.body.appendChild(modal);
      modal.addEventListener('mousedown', e => { if (e.target === modal) modal.classList.remove('on'); });
      modal.addEventListener('click', e => {
        if (e.target.closest('[data-close]')){ modal.classList.remove('on'); return; }
        const m = e.target.closest('[data-bgm]'); if (m){ st.mode = m.dataset.bgm; save(); apply(); renderGrid(); return; }
        const g = e.target.closest('[data-bgid]'); if (g){ st.id = g.dataset.bgid; save(); apply(); renderGrid(); return; }
      });
      modal.querySelector('#bgDim').addEventListener('input', e => {
        st.dim = +e.target.value || 58; save(); apply(); renderGrid();
      });
    }
    renderGrid();
    modal.classList.add('on');
  }

  window.BG = { open: openBg, apply };
})();
