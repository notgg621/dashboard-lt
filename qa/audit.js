/* Automated QA, Invariant Fuzzing & Perf/A11y Harness for Painel LT
 * Run in console: window.AUDIT.run() */
(function(){
  const ok = v => v != null && Number.isFinite(v);
  let clsTotal = 0, longTasks = 0;
  try {
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) clsTotal += e.value; })
      .observe({type:'layout-shift', buffered:true});
  } catch(_) {}
  try {
    new PerformanceObserver(l => { longTasks += l.getEntries().length; })
      .observe({type:'longtask', buffered:true});
  } catch(_) {}

  function checkDom(){
    const issues = [];
    const badText = /\b(NaN|Infinity|undefined)\b/;
    document.querySelectorAll('.sec-b.on .v, .sec-b.on b, .sec-b.on td').forEach(el => {
      const t = (el.textContent || '').trim();
      if (badText.test(t)) issues.push({sev:'S0', msg:'Invalid rendered value: ' + t});
    });
    const dx = document.documentElement.scrollWidth - window.innerWidth;
    if (dx > 2) issues.push({sev:'S2', msg:`Horizontal overflow: +${dx}px`});
    document.querySelectorAll('.wgi').forEach(w => {
      if (w.scrollWidth > w.clientWidth + 4) issues.push({sev:'S2', msg:`Widget overflow: ${w.dataset.w || w.id}`});
    });
    const imgs = [...document.querySelectorAll('img')].filter(i => i.complete && i.naturalWidth === 0 && i.getAttribute('src'));
    if (imgs.length) issues.push({sev:'S2', msg:`${imgs.length} broken image(s)`});
    return issues;
  }

  function fuzzInvariants(CR){
    const issues = [];
    if (CR?.fuzz){
      const res = CR.fuzz(50);
      if (res?.failures?.length) res.failures.forEach(f => issues.push({sev:'S0', msg:f}));
    }
    const s = CR?.snap?.();
    if (s && Array.isArray(s.top)){
      for (const c of s.top){
        if (ok(c.lu) && ok(c.sp) && ok(c.roi) && c.sp > 0){
          const calcRoi = (c.lu + c.sp) / c.sp;
          if (Math.abs(calcRoi - c.roi) > 0.02){
            issues.push({sev:'S0', msg:`ROI/Lucro mismatch on ${c.label}: ${calcRoi.toFixed(3)} vs ${c.roi.toFixed(3)}`});
          }
        }
      }
    }
    return issues;
  }

  async function run(){
    const t0 = performance.now();
    const domIssues = checkDom();
    const invIssues = fuzzInvariants(window.CR);
    const all = [...domIssues, ...invIssues];
    let rules = 0, imp = 0;
    for (const sh of document.styleSheets){
      try {
        rules += sh.cssRules?.length || 0;
        for (const r of sh.cssRules || []) if (r.cssText?.includes('!important')) imp++;
      } catch(_) {}
    }
    const report = {
      at: new Date().toISOString(),
      ms: Math.round(performance.now() - t0),
      screen: document.body.dataset.screen,
      cls: +clsTotal.toFixed(4),
      longTasks,
      cssRules: rules,
      importantRules: imp,
      issues: all,
      pass: all.filter(x => x.sev === 'S0' || x.sev === 'S1').length === 0
    };
    console.table(all);
    console.log('[QA AUDIT]', report);
    return report;
  }

  window.AUDIT = { run, checkDom, fuzzInvariants };
})();
