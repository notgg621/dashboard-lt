/* Automated QA & Data Invariant Harness for Painel LT
 * Browser Console: await import('/qa/audit.js').then(m => m.run())
 * Or window.AUDIT?.run() */
(function(){
  const ok = v => v != null && Number.isFinite(v);
  function checkDom(){
    const issues = [];
    const badText = /\b(NaN|Infinity|undefined)\b/;
    document.querySelectorAll('.sec-b.on .v, .sec-b.on b, .sec-b.on td').forEach(el => {
      const t = (el.textContent || '').trim();
      if (badText.test(t)) issues.push({sev:'S0', msg:'Invalid rendered value: ' + t, el});
    });
    const dx = document.documentElement.scrollWidth - window.innerWidth;
    if (dx > 2) issues.push({sev:'S2', msg:`Horizontal overflow: +${dx}px`});
    const imgs = [...document.querySelectorAll('img')].filter(i => i.complete && i.naturalWidth === 0 && i.getAttribute('src'));
    if (imgs.length) issues.push({sev:'S2', msg:`${imgs.length} broken image(s)`});
    return issues;
  }

  function fuzzInvariants(CR){
    if (!CR || !CR.snap) return [{sev:'S1', msg:'CR.snap unavailable for fuzzing'}];
    const issues = [];
    const s = CR.snap();
    if (!s || !Array.isArray(s.top)) return issues;
    // Verify top creative profit = sv - sp (approximated to centavos)
    for (const c of s.top){
      if (ok(c.lu) && ok(c.sp) && ok(c.roi) && c.sp > 0){
        const calcRoi = (c.lu + c.sp) / c.sp;
        if (Math.abs(calcRoi - c.roi) > 0.02){
          issues.push({sev:'S0', msg:`ROI/Lucro mismatch on ${c.label}: ${calcRoi.toFixed(3)} vs ${c.roi.toFixed(3)}`});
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
    const cssRules = [...document.styleSheets].reduce((n, sh) => { try { return n + (sh.cssRules?.length || 0); } catch(_) { return n; } }, 0);
    const report = {
      at: new Date().toISOString(),
      ms: Math.round(performance.now() - t0),
      screen: document.body.dataset.screen,
      cssRules,
      issues: all,
      pass: all.filter(x => x.sev === 'S0' || x.sev === 'S1').length === 0
    };
    console.table(all);
    console.log('[QA AUDIT]', report);
    return report;
  }

  window.AUDIT = { run, checkDom, fuzzInvariants };
})();
