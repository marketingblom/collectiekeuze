/* Blom Collectiekeuze, lokale testkopie: nagemaakte opslag in plaats van Supabase.
   De lokale server (lokaal/server.js) levert dit bestand uit op de plek van js/blom-supabase.js.
   Er is geen verbinding met Database V1 en geen inlog:
   - dfetch('data/...')       -> bestanden uit de lokale map met collectiedata
   - claude.use('db')         -> keuzes in lokaal/keuzes.json, prijzen uit data/prijzen/<leverancier>.json
   - claude.use('downloads')  -> gewone browserdownload
   Je bent altijd 'ingelogd' als de proefgebruiker hieronder. Andere rol proberen:
   voeg ?rol=beoordelaar of ?rol=beoordelaar_zonder_prijzen toe aan het adres. */
(function () {
  const ROLLEN = ['beheerder', 'beoordelaar', 'beoordelaar_zonder_prijzen'];
  const gevraagd = new URLSearchParams(location.search).get('rol');
  const ROL = ROLLEN.includes(gevraagd) ? gevraagd : 'beheerder';
  const GEBRUIKER = { email: 'proef@lokaal.test', naam: 'Proefgebruiker' };

  const fout = (msg, code) => Object.assign(new Error(msg), { code: code || 'unknown' });
  const snap = (id, data) => ({ id, exists: !!data, data: () => (data ? data : undefined) });
  const rij = r => ({ naam: r.naam, sup: r.sup, c: r.c || {}, laatst: r.laatst });

  /* ---------- bestanden ---------- */
  window.dfetch = async function (pad) {
    const r = await fetch('data/' + String(pad).replace(/^data\//, ''), { cache: 'no-store' });
    if (!r.ok) throw fout('niet gevonden: ' + pad, 'not_found');
    return r;
  };

  /* ---------- keuzes ---------- */
  const luisteraars = new Set();
  async function alleKeuzes() {
    const r = await fetch('api/keuzes', { cache: 'no-store' });
    if (!r.ok) throw fout('keuzes lezen mislukt');
    return r.json();
  }
  async function stuur(body) {
    const r = await fetch('api/keuzes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw fout('keuzes opslaan mislukt');
    luisteraars.forEach(f => f());
  }
  const keuzes = {
    doc(id) {
      return {
        async get() { const a = await alleKeuzes(); return snap(id, a[id] ? rij(a[id]) : null); },
        async set(v) { return stuur({ id, v, vervang: true }); },
        async update(v) { return stuur({ id, v, vervang: false }); }
      };
    },
    where(veld, op, waarde) {
      return {
        onSnapshot(cb, onErr) {
          let gestopt = false;
          const laad = async () => {
            try {
              const a = await alleKeuzes();
              if (gestopt) return;
              cb({ docs: Object.keys(a).filter(id => a[id][veld] === waarde).map(id => snap(id, rij(a[id]))) });
            } catch (e) { if (onErr) onErr(e); }
          };
          luisteraars.add(laad);
          const poll = setInterval(() => { if (document.visibilityState === 'visible') laad(); }, 30000);
          laad();
          return () => { gestopt = true; luisteraars.delete(laad); clearInterval(poll); };
        }
      };
    }
  };
  const DB = {
    collection(naam) {
      if (naam !== 'keuzes') throw new Error('Onbekende collectie ' + naam);
      return keuzes;
    },
    doc(pad) {
      const [col, id] = String(pad).split('/');
      if (col !== 'prijzen') throw new Error('Onbekend document ' + pad);
      return {
        async get() {
          const r = await fetch('data/prijzen/' + id + '.json', { cache: 'no-store' });
          if (r.status === 404) return snap(id, null);
          if (!r.ok) throw fout('prijzen lezen mislukt');
          return snap(id, await r.json());
        }
      };
    }
  };
  const DL = {
    async save({ filename, data }) {
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }
  };
  window.claude = { use: async k => (k === 'db' ? DB : k === 'downloads' ? DL : null) };

  /* ---------- functies die in het echt uit de database komen ---------- */
  const NIET = { message: 'Niet beschikbaar in de lokale testkopie (geen database gekoppeld).' };
  window.blomRpc = async (fn, args) => {
    if (fn === 'keuze_afronden') { await stuur({ id: args.p_id, afgerond: true }); return { data: null, error: null }; }
    if (fn === 'gebruikers_lijst') return { data: [{ email: GEBRUIKER.email, naam: GEBRUIKER.naam, rol: ROL, toegevoegd_op: null, laatst_ingelogd: new Date().toISOString() }], error: null };
    if (fn === 'zichtbaarheid_lijst') return { data: { apps: [], zichtbaar: {}, alleen_lezen: {} }, error: null };
    return { data: null, error: NIET };
  };
  window.blomFunctie = async () => ({ data: null, error: NIET });
  // model, korte uitvoeringsnaam en brandvertragend staan alleen in de database: lokaal leeg, de app valt terug op de collectiedata
  window.blomModellen = async () => ({});
  window.blomBrandvertragend = async () => ({ fr: {}, nfr: {}, oms: {} });

  /* ---------- lettertypes ---------- */
  async function laadFonts() {
    for (const [pad, gewicht] of [['fonts/roc-medium.ttf', '500'], ['fonts/roc-light.ttf', '200']]) {
      try {
        const buf = await (await window.dfetch(pad)).arrayBuffer();
        const f = new FontFace('Roc Grotesk', buf, { weight: gewicht });
        await f.load(); document.fonts.add(f);
      } catch (e) { /* valt terug op Verdana */ }
    }
  }

  function label() {
    document.title = 'LOKAAL · ' + document.title;
    const tag = document.createElement('div');
    tag.title = 'Lokale testkopie · geen database gekoppeld · rol: ' + ROL;
    tag.style.cssText = 'position:fixed;left:0;right:0;top:0;height:3px;z-index:150;background:#3A3A3A;pointer-events:none';
    const lbl = document.createElement('span');
    lbl.textContent = 'Lokaal';
    lbl.style.cssText = 'position:absolute;top:3px;left:50%;transform:translateX(-50%);background:#3A3A3A;color:#FFFFFF;padding:2px 6px 3px;' +
      'font:500 8.5px/1 Verdana,sans-serif;letter-spacing:.12em;text-transform:uppercase';
    tag.appendChild(lbl);
    document.body.appendChild(tag);
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.BLOM_ROL = { email: GEBRUIKER.email, naam: GEBRUIKER.naam, rol: ROL };
    window.BLOM_USER = { email: GEBRUIKER.email, user_metadata: { wachtwoord: true } };
    label();
    laadFonts();
    if (typeof window.__blomBoot === 'function') window.__blomBoot();
  });
})();
