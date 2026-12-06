(function(){
  let shown = false;
  function report(title, detail) {
    if (shown) return;
    shown = true;
    let panel = document.getElementById('startup-diagnostic');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'startup-diagnostic';
      panel.style.cssText = 'position:fixed;z-index:99999;inset:12px;display:flex;align-items:center;justify-content:center;background:rgba(5,10,8,.96);color:#fff;font:14px/1.5 system-ui;padding:22px;text-align:left';
      document.body.appendChild(panel);
    }
    const card = document.createElement('div');
    card.style.cssText = 'max-width:520px;border:1px solid #78936a;border-radius:14px;padding:22px;background:#17251d';
    const h = document.createElement('h2'); h.textContent = title; h.style.marginTop='0';
    const p = document.createElement('p'); p.textContent = detail || 'The game script did not finish loading.';
    const tip = document.createElement('p'); tip.textContent = 'Please take a screenshot of this message and send it to ChatGPT. It will show what stopped the game.';
    const reload = document.createElement('button'); reload.textContent='RELOAD GAME'; reload.style.cssText='padding:12px 18px;border:0;border-radius:8px;background:#c1e77b;color:#172516;font-weight:800';
    reload.addEventListener('click', function(){ location.reload(); });
    card.append(h,p,tip,reload); panel.replaceChildren(card);
  }
  window.addEventListener('error', function(e) {
    const target = e.target;
    const detail = e.message || (target && (target.src || target.href)) || 'A game file or graphics resource failed to load.';
    report('BLOCKWORLD COULD NOT START', String(detail).slice(0,500));
  }, true);
  window.addEventListener('unhandledrejection', function(e) {
    const reason = e.reason && (e.reason.message || String(e.reason));
    report('BLOCKWORLD STARTUP ERROR', String(reason || 'A required game module failed.').slice(0,500));
  });
  setTimeout(function() {
    if (!window.__BLOCKWORLD_READY__) report('GAME DID NOT FINISH LOADING', 'The game module has not completed startup after 15 seconds. Check your internet connection, then reload. If it happens again, send a screenshot of this screen.');
  }, 15000);
})();