// Les métadonnées et fils d'Ariane sont présents dans le HTML.
(() => {
  'use strict';
  const nav = document.querySelector('nav.nav');
  if (nav) {
    const update = () => nav.classList.toggle('nav--scrolled', window.scrollY > 60);
    update();
    window.addEventListener('scroll', update, { passive: true });
  }
  const menu = document.querySelector('.mobile-nav');
  if (menu) {
    menu.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
  }
})();

// Préremplissage des champs visibles, sans envoyer la demande.
(() => {
  const form = document.getElementById('demande-devis');
  if (!form) return;
  const params = new URLSearchParams(window.location.search);
  const commune = params.get('commune');
  const communeInput = form.elements.namedItem('commune');
  if (commune && commune.length <= 150 && communeInput) communeInput.value = commune;
  const besoin = params.get('besoin');
  const select = form.elements.namedItem('besoin');
  if (select && [...select.options].some(option => option.value === besoin)) select.value = besoin;
})();

// Libellé compact de contact, sans modifier le numéro ni le lien.
document.querySelectorAll('.mobile-action-bar a[href^="tel:"]').forEach(link => { if (!link.hasAttribute('aria-label')) link.setAttribute('aria-label', link.textContent.trim()); link.textContent = 'Appeler'; });

// Masquer uniquement les compteurs décoratifs, sans toucher aux données chiffrées.
(() => {
 const clean = () => {
  document.querySelectorAll('main span, main small, main b, main strong, main h2, main h3, main h4, main p, main .need-number').forEach(el => {
   if (el.children.length === 0 && /^0[1-9](?:[.·])?$/.test(el.textContent.trim()) && !el.closest('a, button, label, time, [data-roof-label]')) { el.style.display = 'none'; el.setAttribute('aria-hidden','true'); }
   else if (el.matches('h2,h3,h4') && el.firstChild?.nodeType === 3) el.firstChild.textContent = el.firstChild.textContent.replace(/^\s*0[1-9][.·]\s+/, '');
  });
 };
 if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded',clean,{once:true}); else clean();
})();

// Mesure facultative des devis confirmés. Aucun champ client dans l'événement.
(() => {
  'use strict';
  if (location.hostname !== 'couvreur974.fr' || location.protocol !== 'https:') return;
  const id = 'AW-18651990359';
  const choiceKey = 'ms974-ads-v1';
  const pendingKey = 'ms974-quote';
  const lifetime = 180 * 86400000;
  const readChoice = () => {
    try {
      const item = JSON.parse(localStorage.getItem(choiceKey));
      if (item && item.until > Date.now() && typeof item.allow === 'boolean') return item.allow;
    } catch {}
    return null;
  };
  let allowed = readChoice();
  let active = false;
  const form = document.querySelector('form#demande-devis');
  const next = form?.querySelector('input[name="_next"]');
  const original = next?.value;
  if (next && original === 'https://couvreur974.fr/merci.html') {
    form.addEventListener('submit', event => {
      next.value = original;
      if (!allowed || readChoice() !== true || event.defaultPrevented || form.elements._honey?.value) return;
      try {
        const token = crypto.randomUUID();
        sessionStorage.setItem(pendingKey, JSON.stringify({token, at: Date.now()}));
        next.value = original + '?confirmation=' + token;
      } catch { /* Le formulaire reste utilisable même sans stockage. */ }
    });
  }
  let conversion;
  if (location.pathname === '/merci.html') {
    const token = new URLSearchParams(location.search).get('confirmation');
    try {
      const pending = JSON.parse(sessionStorage.getItem(pendingKey));
      if (token && pending?.token === token) {
        sessionStorage.removeItem(pendingKey);
        const age = Date.now() - pending.at;
        if (allowed && age >= 0 && age < 1800000) conversion = token;
      }
    } catch {}
    if (token) {
      try { history.replaceState(history.state, '', location.pathname); } catch {}
    }
  }
  function tag() { window.dataLayer.push(arguments); }
  const denied = {ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied', analytics_storage:'denied'};
  function start() {
    if (active || !allowed) return;
    active = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = tag;
    tag('consent', 'default', denied);
    tag('consent', 'update', {...denied, ad_storage:'granted', ad_user_data:'granted'});
    tag('js', new Date());
    const safeURL = new URL(location.pathname, location.origin);
    for (const key of ['gclid','gbraid','wbraid']) {
      const value = new URLSearchParams(location.search).get(key);
      if (value && /^[a-zA-Z0-9._-]+$/.test(value)) safeURL.searchParams.set(key, value);
    }
    tag('config', id, {allow_enhanced_conversions:false, allow_ad_personalization_signals:false,
      page_location:safeURL.href, page_referrer:document.referrer.split(/[?#]/)[0]});
    if (conversion) {
      tag('event','conversion',{send_to:id+'/8N7vCPTs89IdENeS-71F', value:1, currency:'EUR', transaction_id:conversion});
      conversion = null;
    }
    if (document.getElementById('ms974-ads-tag')) return;
    const script = document.createElement('script');
    script.id = 'ms974-ads-tag';
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  window.addEventListener('storage', event => {
    if (event.key !== choiceKey && event.key !== null) return;
    if (readChoice() !== true && active) {
      allowed = false;
      tag('consent','update',denied);
      active = false;
    }
  });
  const panel = document.createElement('aside');
  panel.setAttribute('aria-label','Mesure des demandes de devis');
  panel.style.cssText = 'position:fixed;z-index:80;bottom:calc(78px + env(safe-area-inset-bottom));left:12px;width:min(390px,calc(100vw - 24px));max-height:58vh;overflow:auto;box-sizing:border-box;padding:16px;border:1px solid #d6ddd9;border-radius:16px;background:white;color:#102b28;box-shadow:0 6px 26px #102b282b;font:15px/1.4 system-ui;text-align:left';
  panel.innerHTML = '<strong>Cookies de mesure Google Ads</strong><p style="font:inherit;color:inherit;margin:7px 0 12px">Avec votre accord, MS Couverture et Google utilisent des cookies et des identifiants de clic pour mesurer les demandes de devis issues des annonces. Vous pouvez refuser et demander un devis. Modifiez votre choix en bas de page. <a style="color:inherit;text-decoration:underline" href="https://policies.google.com/technologies/partner-sites?hl=fr" target="_blank" rel="noopener noreferrer">En savoir plus</a></p><div style="display:flex;gap:10px"></div>';
  const settings = document.createElement('button');
  settings.type = 'button';
  settings.textContent = 'Gérer mes cookies';
  settings.style.cssText = 'display:block;margin:14px auto;padding:10px 15px;border:1px solid currentColor;border-radius:12px;font:inherit;color:#102b28;background:white;cursor:pointer';
  settings.onclick = () => { panel.hidden = false; panel.querySelector('button').focus(); };
  for (const allow of [false,true]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.style.cssText = 'min-width:0;flex:1;padding:11px 6px;min-height:44px;background:#103d36;color:white;border:0;border-radius:10px;font:inherit;cursor:pointer';
    button.textContent = allow ? 'Accepter' : 'Refuser';
    button.onclick = () => {
      allowed = allow;
      try { localStorage.setItem(choiceKey, JSON.stringify({allow, until:Date.now()+lifetime})); } catch {}
      panel.hidden = true;
      if (allow) start();
      else {
        try { sessionStorage.removeItem(pendingKey); } catch {}
        if (active) {
          tag('consent','update',denied);
          for (const name of document.cookie.split(';').map(c=>c.trim().split('=')[0]).filter(n=>/^_gcl_[a-z0-9_]+$/i.test(n))) {
            for (const domain of ['', '; Domain=couvreur974.fr']) document.cookie = name+'=; Max-Age=0; Path=/'+domain;
          }
          active = false;
        }
      }
    };
    panel.querySelector('div').append(button);
  }
  panel.hidden = allowed !== null;
  (document.querySelector('footer .container') || document.body).append(settings);
  document.body.append(panel);
  start();
})();
