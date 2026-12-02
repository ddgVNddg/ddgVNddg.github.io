/* 校霸模式 · 彩蛋（两档）
   一档「温和版」：全站「九天」→「校霸」
   二档「狂暴版」：全站所有文字 →「校霸牛逼」
   按钮循环：关闭 → 温和 → 狂暴 → 关闭
   任意状态都可完全还原（原文逐节点缓存在内存里） */
(function () {
  'use strict';

  const KEY = 'nhuavc_boss_mode';   /* '0' / '1' / '2' */
  const FROM = '九天';
  const TO = '校霸';
  const RAGE = '校霸牛逼';

  let mode = 0;
  let saved = [];
  let observer = null;
  let origTitle = null;

  function skip(node) {
    let p = node.parentNode;
    while (p && p.nodeType === 1) {
      const tag = p.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') return true;
      if (p.id === 'bossBtn' || p.id === 'bossBanner') return true;
      p = p.parentNode;
    }
    return false;
  }

  function walk(root, test) {
    const out = [];
    const w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (!test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
        if (skip(n)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let x;
    while ((x = w.nextNode())) out.push(x);
    return out;
  }

  function ensureBanner() {
    let b = document.getElementById('bossBanner');
    if (!b) {
      b = document.createElement('div');
      b.id = 'bossBanner';
      document.body.appendChild(b);
    }
    return b;
  }

  function attachObserver() {
    if (observer) observer.disconnect();
    observer = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (el) {
          if (el.nodeType !== 1) return;
          const nodes = mode === 1
            ? walk(el, function (v) { return v.indexOf(FROM) >= 0; })
            : walk(el, function () { return true; });
          nodes.forEach(function (n) {
            saved.push({ n: n, t: n.nodeValue });
            n.nodeValue = mode === 1 ? n.nodeValue.split(FROM).join(TO) : RAGE;
          });
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function restoreAll() {
    if (observer) { observer.disconnect(); observer = null; }
    for (let i = saved.length - 1; i >= 0; i--) {
      try { saved[i].n.nodeValue = saved[i].t; } catch (e) {}
    }
    saved = [];
    const b = document.getElementById('bossBanner');
    if (b) b.remove();
    document.body.classList.remove('boss-on', 'boss-rage');
    if (origTitle !== null) document.title = origTitle;
    mode = 0;
  }

  function apply(m) {
    if (origTitle === null) origTitle = document.title;
    restoreAll();

    if (m === 1) {
      walk(document.body, function (v) { return v.indexOf(FROM) >= 0; }).forEach(function (n) {
        saved.push({ n: n, t: n.nodeValue });
        n.nodeValue = n.nodeValue.split(FROM).join(TO);
      });
      document.title = origTitle.split(FROM).join(TO);
    } else if (m === 2) {
      walk(document.body, function () { return true; }).forEach(function (n) {
        saved.push({ n: n, t: n.nodeValue });
        n.nodeValue = RAGE;
      });
      document.title = RAGE;
    }

    mode = m;
    if (m > 0) {
      ensureBanner().textContent = (m === 2 ? RAGE + '！' : RAGE);
      document.body.classList.add('boss-on');
      if (m === 2) document.body.classList.add('boss-rage');
      attachObserver();
    }
    sync();
  }

  function sync() {
    const btn = document.getElementById('bossBtn');
    if (!btn) return;
    btn.textContent = mode === 0 ? '校霸模式'
                    : mode === 1 ? '温和版 · 再点狂暴'
                    : '狂暴版 · 点我退出';
    btn.classList.toggle('on', mode > 0);
    btn.classList.toggle('rage', mode === 2);
  }

  function cycle() {
    const next = (mode + 1) % 3;
    if (next === 0) { restoreAll(); sync(); }
    else apply(next);
    try { localStorage.setItem(KEY, String(mode)); } catch (e) {}
  }

  function boot() {
    const btn = document.getElementById('bossBtn');
    if (btn) btn.addEventListener('click', function (e) { e.preventDefault(); cycle(); });

    // 网址直达：?boss=0 / 1 / 2
    let fromUrl = -1;
    try {
      const q = new URLSearchParams(location.search).get('boss');
      if (q !== null && q !== '') fromUrl = Math.max(0, Math.min(2, parseInt(q, 10) || 0));
    } catch (e) {}

    if (fromUrl >= 0) {
      if (fromUrl === 0) { restoreAll(); sync(); }
      else apply(fromUrl);
      try { localStorage.setItem(KEY, String(mode)); } catch (e) {}
      try {
        const u = new URL(location.href);
        u.searchParams.delete('boss');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      } catch (e) {}
      return;
    }

    let want = 0;
    try { want = parseInt(localStorage.getItem(KEY) || '0', 10) || 0; } catch (e) {}
    if (want === 1 || want === 2) apply(want);
    else sync();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
