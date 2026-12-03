/* Topo do Resumo: dia da semana, data, hora e clima da localização atual (Open-Meteo, sem chave) */
(() => {
  const el = () => document.getElementById('greetSub');
  const KEY = 'painel-clima-v1';
  const WMO = c => c === 0 ? ['Céu Limpo', 'sun'] : c <= 2 ? ['Poucas Nuvens', 'psun'] : c === 3 ? ['Nublado', 'cloud'] : c <= 48 ? ['Neblina', 'fog']
    : c <= 57 ? ['Garoa', 'rain'] : c <= 67 ? ['Chuva', 'rain'] : c <= 77 ? ['Neve', 'snow'] : c <= 82 ? ['Pancadas de Chuva', 'rain'] : ['Tempestade', 'storm'];
  const IC = {
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    psun:'<path d="M12 2v2M4.9 4.9l1.4 1.4M2 12h2M19.1 4.9l-1.4 1.4"/><path d="M15.9 13A4 4 0 1 0 8 12"/><path d="M17 20H9a4 4 0 1 1 .8-7.9A5 5 0 0 1 19 14a3 3 0 0 1-2 6z"/>',
    cloud:'<path d="M17.5 19H8a5 5 0 1 1 1.3-9.8A6 6 0 0 1 20 11.5 3.8 3.8 0 0 1 17.5 19z"/>',
    fog:'<path d="M4 10h16M4 14h16M6 18h12M7 6h10"/>',
    rain:'<path d="M17.5 15H8a5 5 0 1 1 1.3-9.8A6 6 0 0 1 20 7.5 3.8 3.8 0 0 1 17.5 15z"/><path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2"/>',
    snow:'<path d="M17.5 15H8a5 5 0 1 1 1.3-9.8A6 6 0 0 1 20 7.5 3.8 3.8 0 0 1 17.5 15z"/><path d="M8 19h.01M12 20h.01M16 19h.01"/>',
    storm:'<path d="M17.5 15H8a5 5 0 1 1 1.3-9.8A6 6 0 0 1 20 7.5 3.8 3.8 0 0 1 17.5 15z"/><path d="M12 15l-2 4h4l-2 4"/>'};
  const svg = k => `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
  let wx = null; try { wx = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch(_){}
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function paint(){
    const e = el(); if (!e) return;
    const d = new Date(), wd = cap(d.toLocaleDateString('pt-BR', {weekday:'long'})), dd = d.toLocaleDateString('pt-BR', {day:'numeric', month:'long'});
    const hh = d.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
    let w = '';
    if (wx && wx.t != null){ const [lbl, k] = WMO(wx.c); w = `<span class="hs-chip">${svg(k)}<b>${Math.round(wx.t)}°C</b><span>${lbl}${wx.city ? ` · ${wx.city}` : ''}</span></span>`; }
    e.innerHTML = `<span class="hs-date"><b>${wd}</b>, ${dd}</span><span class="hs-sep"></span><span class="hs-time">${hh}</span>${w ? `<span class="hs-sep"></span>${w}` : ''}`;
  }
  async function loc(){
    try { const c = JSON.parse(localStorage.getItem(KEY + '-loc') || 'null'); if (c) return c; } catch(_){}
    const viaGeo = () => new Promise(res => { if (!navigator.geolocation) return res(null);
      navigator.geolocation.getCurrentPosition(p => res({lat:p.coords.latitude, lon:p.coords.longitude}), () => res(null), {timeout:8000, maximumAge:3600e3}); });
    let c = await viaGeo(), city = '';
    try {
      const u = 'https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=pt' + (c ? `&latitude=${c.lat}&longitude=${c.lon}` : '');
      const j = await (await fetch(u)).json(); city = j.city || j.locality || '';
      if (!c && j.latitude) c = {lat:j.latitude, lon:j.longitude};
    } catch(_){}
    if (!c) return null; c.city = city; localStorage.setItem(KEY + '-loc', JSON.stringify(c)); return c;
  }
  async function weather(){
    if (wx && Date.now() - wx.at < 20 * 60e3) return;
    const c = await loc(); if (!c) return;
    try {
      const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code&timezone=auto`)).json();
      wx = {t:j.current.temperature_2m, c:j.current.weather_code, city:c.city, at:Date.now()}; localStorage.setItem(KEY, JSON.stringify(wx)); paint();
    } catch(_){}
  }
  paint(); weather();
  setInterval(paint, 20e3); setInterval(weather, 20 * 60e3);
  window.HERO = {paint, weather};
})();
