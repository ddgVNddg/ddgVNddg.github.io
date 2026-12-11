/* =========================================================
   九天无人机社团 · 云端接口客户端
   没有配置 window.NHUAVC.api 时全部降级为"不可用"，绝不阻塞页面
   ========================================================= */
(function () {
  var cfg = window.NHUAVC || {};
  var base = String(cfg.api || '').replace(/\/+$/, '');
  var enabled = /^https?:\/\//i.test(base);
  var TO = 4000;

  function timed(ms) {
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, ms);
    return { signal: ctrl ? ctrl.signal : undefined, stop: function () { clearTimeout(timer); } };
  }

  function req(path, opts) {
    opts = opts || {};
    if (!enabled) return Promise.resolve({ ok: false, disabled: true });
    var g = timed(opts.timeout || TO);
    var init = { method: opts.method || 'GET', cache: 'no-store' };
    if (g.signal) init.signal = g.signal;
    if (opts.body) {
      init.headers = { 'Content-Type': 'application/json' };
      init.body = JSON.stringify(opts.body);
    }
    return fetch(base + path, init)
      .then(function (res) {
        if (!res.ok) return { ok: false, status: res.status };
        return res.json();
      })
      .catch(function () { return { ok: false, offline: true }; })
      .then(function (r) { g.stop(); return r; });
  }

  window.NHUAVC_API = {
    enabled: enabled,
    base: base,

    /* 健康检查 */
    ping: function () { return req('/api/health', { timeout: 3000 }); },

    /* 排行榜 */
    getScores: function (game) {
      return req('/api/score?game=' + encodeURIComponent(game));
    },
    postScore: function (game, name, score) {
      return req('/api/score', { method: 'POST', body: { game: game, name: name, score: score } });
    },

    /* 报名表 */
    apply: function (data) {
      return req('/api/apply', { method: 'POST', body: data, timeout: 8000 });
    },

    /* 宠物存档 */
    getPet: function (id) {
      return req('/api/pet?id=' + encodeURIComponent(id));
    },
    savePet: function (id, state) {
      return req('/api/pet', { method: 'POST', body: { id: id, state: state } });
    }
  };

  /* 首次访问时静默探活，结果放进 window.NHUAVC_ONLINE 供页面判断 */
  window.NHUAVC_ONLINE = false;
  if (enabled) {
    window.NHUAVC_API.ping().then(function (r) {
      window.NHUAVC_ONLINE = !!(r && r.ok);
      document.documentElement.setAttribute('data-api', window.NHUAVC_ONLINE ? 'online' : 'offline');
    });
  }
})();
