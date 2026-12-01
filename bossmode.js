/* 校霸模式 · 彩蛋
   按一下：全站「九天」→「校霸」，顶部出现「校霸牛逼」
   再按一下：恢复原样（原文缓存在内存里，不写死在代码里） */
(function () {
  'use strict';

  const KEY = 'nhuavc_boss';
  const FROM = '九天';
  const TO = '校霸';

  let on = false;
  let saved = [];          /* [{node, text}] */
  let observer = null;

  function isSkippable(node) {
    let p = node.parentNode;
    while (p && p.nodeType === 1) {
      const tag = p.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') return true;
      if (p.id === 'bossBtn' || p.id === 'bossBanner') return true;
      p = p.parentNode;
    }
    return false;
  }

  function collect(root) {
    const out = [];
    const walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || node.nodeValue.indexOf(FROM) < 0) return NodeFilter.FILTER_REJECT;
        if (isSkippable(node)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let n;
    while ((n = walker.nextNode())) out.push(n);
    return out;
  }

  function apply() {
    if (on) return;
    on = true;
    saved = [];
    collect().forEach(function (node) {
      saved.push({ n: node, t: node.nodeValue });
      node.nodeValue = node.nodeValue.split(FROM).join(TO);
    });

    document.title = document.title.split(FROM).join(TO);

    if (!document.getElementById('bossBanner')) {
      const b = document.createElement('div');
      b.id = 'bossBanner';
      b.textContent = '校霸牛逼';
      document.body.appendChild(b);
    }
    document.body.classList.add('boss-on');

    /* 后加载的内容（比如弹窗）也一起替换 */
    observer = new MutationObserver(function (muts) {
      if (!on) return;
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (el) {
          if (el.nodeType === 1) {
            collect(el).forEach(function (node) {
              saved.push({ n: node, t: node.nodeValue });
              node.nodeValue = node.nodeValue.split(FROM).join(TO);
            });
          }
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function remove() {
    if (!on) return;
    on = false;
    if (observer) { observer.disconnect(); observer = null; }
    saved.forEach(function (s) {
      try { s.n.nodeValue = s.t; } catch (e) {}
    });
    saved = [];
    document.title = document.title.split(TO).join(FROM);
    const b = document.getElementById('bossBanner');
    if (b) b.remove();
    document.body.classList.remove('boss-on');
  }

  function sync() {
    const btn = document.getElementById('bossBtn');
    if (btn) btn.textContent = on ? '退出校霸' : '校霸模式';
  }

  function toggle() {
    on ? remove() : apply();
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    sync();
  }

  function boot() {
    const btn = document.getElementById('bossBtn');
    if (btn) {
      btn.addEventListener('click', function (e) { e.preventDefault(); toggle(); });
    }
    let want = false;
    try { want = localStorage.getItem(KEY) === '1'; } catch (e) {}
    if (want) apply();
    sync();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
