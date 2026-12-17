// Visit Vrådal – samtykke til informasjonskapsler (GA4 + Meta Pixel)
// ---------------------------------------------------------------
// Ingen sporing lastes før den besøkende har sagt ja.
// Fyll inn ID-ene under. Står en ID tom, lastes ikke det verktøyet.
(function () {
  const CONFIG = {
    ga4Id: '',          // f.eks. 'G-ABC123XYZ'
    metaPixelId: '',    // f.eks. '1234567890123456'
    version: 1,         // øk tallet hvis kategoriene endres → alle spørres på nytt
    maxAgeDays: 365,    // samtykke spørres på nytt etter ett år
    policyUrl: 'personvern.html'
  };

  const KEY = 'vv-consent';
  const read = () => {
    try {
      const c = JSON.parse(localStorage.getItem(KEY));
      if (!c || c.v !== CONFIG.version) return null;
      if (Date.now() - c.t > CONFIG.maxAgeDays * 864e5) return null;
      return c;
    } catch (e) { return null; }
  };
  const save = (stats, marketing) => {
    const prev = read();
    const c = { v: CONFIG.version, t: Date.now(), stats: !!stats, marketing: !!marketing };
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
    // Trekker man tilbake et samtykke, slettes cookies og siden lastes på nytt
    if (prev && ((prev.stats && !c.stats) || (prev.marketing && !c.marketing))) {
      clearCookies(!c.stats, !c.marketing);
      location.reload();
      return;
    }
    apply(c);
  };

  function clearCookies(stats, marketing) {
    const names = document.cookie.split(';').map(s => s.split('=')[0].trim());
    const kill = n => {
      const host = location.hostname.replace(/^www\./, '');
      [location.hostname, '.' + host, host].forEach(d => {
        document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${d}`;
      });
      document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    };
    names.forEach(n => {
      if (stats && /^(_ga|_gid|_gat)/.test(n)) kill(n);
      if (marketing && /^(_fbp|_fbc|fr)$/.test(n)) kill(n);
    });
  }

  let gaLoaded = false, metaLoaded = false;
  function loadGA4(c) {
    if (!CONFIG.ga4Id || gaLoaded) return;
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: c.marketing ? 'granted' : 'denied',
      ad_user_data: c.marketing ? 'granted' : 'denied',
      ad_personalization: c.marketing ? 'granted' : 'denied'
    });
    gtag('js', new Date());
    gtag('config', CONFIG.ga4Id, { anonymize_ip: true });
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.ga4Id);
    document.head.appendChild(s);
  }
  function loadMeta() {
    if (!CONFIG.metaPixelId || metaLoaded) return;
    metaLoaded = true;
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    fbq('init', CONFIG.metaPixelId);
    fbq('track', 'PageView');
  }
  function apply(c) {
    if (c.stats) loadGA4(c);
    else if (gaLoaded && window.gtag) gtag('consent', 'update', { analytics_storage: 'denied' });
    if (c.marketing) loadMeta();
    if (gaLoaded && window.gtag) {
      const m = c.marketing ? 'granted' : 'denied';
      gtag('consent', 'update', { ad_storage: m, ad_user_data: m, ad_personalization: m });
    }
  }

  // ---------- Banner ----------
  const box = document.createElement('div');
  box.className = 'cc';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'false');
  box.setAttribute('aria-labelledby', 'cc-title');
  box.hidden = true;
  box.innerHTML = `
    <div class="cc-inner">
      <h2 id="cc-title">Vi bruker informasjonskapsler</h2>
      <p>Noen er nødvendige for at nettstedet skal fungere. Med ditt samtykke bruker vi også informasjonskapsler til statistikk (Google Analytics) og markedsføring (Meta). Du kan endre valget ditt når som helst. <a href="${CONFIG.policyUrl}">Les mer i personvernerklæringen</a>.</p>
      <div class="cc-prefs" hidden>
        <label class="cc-row"><input type="checkbox" checked disabled>
          <span><b>Nødvendige</b> Husker valget ditt om informasjonskapsler. Kan ikke slås av.</span></label>
        <label class="cc-row"><input type="checkbox" data-cc="stats">
          <span><b>Statistikk</b> Google Analytics viser oss hvordan nettstedet brukes, slik at vi kan gjøre det bedre.</span></label>
        <label class="cc-row"><input type="checkbox" data-cc="marketing">
          <span><b>Markedsføring</b> Meta Pixel måler effekten av annonser på Facebook og Instagram og kan vise deg relevante annonser.</span></label>
      </div>
      <div class="cc-actions">
        <button class="btn btn-primary" data-act="all">Godta alle</button>
        <button class="btn btn-primary" data-act="none">Kun nødvendige</button>
        <button class="btn cc-link" data-act="prefs">Tilpass</button>
        <button class="btn btn-primary" data-act="save" hidden>Lagre valg</button>
      </div>
    </div>`;

  const prefs = box.querySelector('.cc-prefs');
  const btn = a => box.querySelector(`[data-act="${a}"]`);
  const chk = k => box.querySelector(`[data-cc="${k}"]`);
  const showPrefs = on => {
    prefs.hidden = !on;
    btn('prefs').hidden = on;
    btn('save').hidden = !on;
  };
  const open = (withPrefs) => {
    const c = read();
    chk('stats').checked = !!(c && c.stats);
    chk('marketing').checked = !!(c && c.marketing);
    showPrefs(!!withPrefs);
    box.hidden = false;
    btn('all').focus();
  };
  const close = () => { box.hidden = true; };

  btn('all').addEventListener('click', () => { save(true, true); close(); });
  btn('none').addEventListener('click', () => { save(false, false); close(); });
  btn('prefs').addEventListener('click', () => showPrefs(true));
  btn('save').addEventListener('click', () => { save(chk('stats').checked, chk('marketing').checked); close(); });

  window.vvConsent = { open: () => open(true) };
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-cookie-settings]');
    if (t) { e.preventDefault(); open(true); }
  });

  const start = () => {
    document.body.appendChild(box);
    const c = read();
    if (c) apply(c); else open(false);

    // Kart (OpenStreetMap) lastes først når den besøkende klikker
    document.querySelectorAll('iframe[data-src]').forEach(f => {
      const ph = document.createElement('button');
      ph.type = 'button';
      ph.className = 'map-placeholder';
      ph.innerHTML = '<span>Vis kart</span><small>Kartet lastes fra OpenStreetMap</small>';
      f.hidden = true;
      f.parentNode.insertBefore(ph, f);
      ph.addEventListener('click', () => { f.src = f.dataset.src; f.hidden = false; ph.remove(); });
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
