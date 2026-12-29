/* Notifications de repos du carnet, téléphone verrouillé.
   Le carnet envoie ici les prochains rappels au début de chaque repos ; un réveil les expédie à l'heure dite.
   Rien d'autre n'est gardé : l'abonnement de l'appareil, ses rappels en attente et la réponse au dernier envoi. */
import { DurableObject } from 'cloudflare:workers';
import { deB64u, nouvellesCles, vapid, chiffre, b64u } from './push.js';

/* services de notification des navigateurs : aucune autre adresse n'est appelée */
const SERVICES = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const MAX_APPAREILS = 20, UNE_HEURE = 3600e3, VERSION = 2;

const lis = (o, carnet) => {
  const s = o?.sub, k = s?.keys, u = URL.parse(s?.endpoint || '');
  if (!u || u.protocol !== 'https:' || u.port || !SERVICES.test(u.hostname) || u.href.length > 1000) return null;
  try { if (deB64u(k.p256dh).length !== 65 || deB64u(k.auth).length !== 16) return null; } catch { return null; }
  if (!Array.isArray(o.items) || o.items.length > 4) return null;
  const items = [];
  for (const i of o.items) {
    if (!(i?.dans >= 0 && i.dans <= UNE_HEURE) || typeof i.titre !== 'string' || !i.titre) return null;
    items.push({ dans: +i.dans, titre: i.titre.slice(0, 80), corps: String(i.corps ?? '').slice(0, 160), url: String(i.url ?? '').startsWith(carnet) ? String(i.url).slice(0, 300) : carnet });
  }
  return { sub: { e: u.href, p: k.p256dh, a: k.auth }, items };
};

export class Minuteur extends DurableObject {
  async cles() {
    let k = await this.ctx.storage.get('cles');
    if (!k) { k = await nouvellesCles(); await this.ctx.storage.put('cles', k); }
    return k;
  }
  async clePublique() { return (await this.cles()).pub; }

  /* la même signature resservie 6 heures : Apple demande de ne pas en changer plus d'une fois par heure */
  async jeton(endpoint) {
    const k = 'j:' + new URL(endpoint).origin, t = Date.now(), j = await this.ctx.storage.get(k);
    if (j && t - j.t < 6 * UNE_HEURE) return j.v;
    const v = await vapid(await this.cles(), endpoint, new URL(this.env.CARNET).origin);
    await this.ctx.storage.put(k, { t, v });
    return v;
  }

  /* au plus MAX_APPAREILS fiches de chaque sorte, la plus ancienne laisse sa place */
  async garde(prefix, id, v) {
    const L = await this.ctx.storage.list({ prefix });
    if (!L.has(prefix + id) && L.size >= MAX_APPAREILS) await this.ctx.storage.delete([...L].sort((a, b) => a[1].t - b[1].t)[0][0]);
    await this.ctx.storage.put(prefix + id, v);
  }
  /* réponse du service de notification au dernier envoi : il y a combien de ms, code, raison */
  async etat(id) {
    const r = await this.ctx.storage.get('r:' + id);
    return r ? { age: Date.now() - r.t, code: r.code, raison: r.raison } : null;
  }

  /* un nouveau plan remplace celui de l'appareil ; un plan vide l'annule */
  async plan(id, sub, items) {
    const t = Date.now();
    if (items.length) await this.garde('p:', id, { t, sub, items: items.map(({ dans, ...i }) => ({ ...i, t: t + dans })) });
    else await this.ctx.storage.delete('p:' + id);
    await this.arme();
    return this.etat(id);
  }
  async arme() {
    let t = Infinity;
    for (const [, p] of await this.ctx.storage.list({ prefix: 'p:' })) for (const i of p.items) t = Math.min(t, i.t);
    if (t < Infinity) await this.ctx.storage.setAlarm(t); else await this.ctx.storage.deleteAlarm();
  }
  async alarm() {
    const t = Date.now(), envois = [];
    for (const [k, p] of await this.ctx.storage.list({ prefix: 'p:' })) {
      const du = p.items.filter(i => i.t <= t + 100), reste = p.items.filter(i => i.t > t + 100);
      if (!du.length) continue;
      if (reste.length) await this.ctx.storage.put(k, { ...p, items: reste }); else await this.ctx.storage.delete(k);
      /* en cas de retard, seul le dernier rappel a encore un sens */
      envois.push([k, p.sub, du.sort((a, b) => a.t - b.t).at(-1)]);
    }
    await this.arme();
    await Promise.all(envois.map(e => this.envoie(...e).catch(x => console.error('envoi', x?.message))));
  }
  async envoie(k, sub, i) {
    /* format « declarative web push » : Safari l'affiche même sans réveiller le carnet */
    const texte = JSON.stringify({ web_push: 8030, notification: { title: i.titre, body: i.corps, navigate: i.url, tag: 'repos', lang: 'fr' } });
    const dit = (code, raison = '') => this.garde('r:', k.slice(2), { t: Date.now(), code, raison });
    for (let n = 0; n < 2; n++) {
      let r;
      /* Topic : 8 caractères base64url, pour rester lisible par un service qui le décode */
      try { r = await fetch(sub.e, { method: 'POST', body: await chiffre(texte, sub.p, sub.a), headers: { Authorization: await this.jeton(sub.e), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '30', Urgency: 'high', Topic: 'minuteur' } }); }
      catch (x) { await dit(0, String(x?.message).slice(0, 80)); continue; }
      if (r.ok) return dit(r.status);
      const m = await r.text();
      let raison = m;
      try { raison = JSON.parse(m).reason ?? m; } catch {}
      console.error('envoi', r.status, m.slice(0, 200));
      await dit(r.status, String(raison).slice(0, 80));
      if (r.status === 403) await this.ctx.storage.delete('j:' + new URL(sub.e).origin);
      if (r.status === 404 || r.status === 410) return this.ctx.storage.delete(k);
      if (r.status < 500) return;
    }
  }
}

const page = (carnet, ici) => `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Notifications du carnet</title><style>:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:21px;padding:21px;font:400 17px/1.45 -apple-system,BlinkMacSystemFont,Inter,sans-serif;text-align:center;background:light-dark(#fff,#000);color:light-dark(#1d1d1f,#f5f5f7)}h1{margin:0;font-size:28px;letter-spacing:-.024em}p{margin:0;max-width:34em}a{background:#2da7ff;color:#1d1d1f;border-radius:99px;padding:13px 34px;font-weight:600;text-decoration:none}code{user-select:all;overflow-wrap:anywhere}</style><h1>Ton serveur est prêt</h1><p>Il ne reste qu’à le relier au carnet, sur l’appareil où il est déjà synchronisé. Les autres suivront tout seuls.</p><a href="${carnet}#serveur-${ici}">Relier au carnet</a><p>Ou copie cette adresse dans le carnet, menu Plus, Notifications :<br><code>https://${ici}</code></p></html>`;

export default {
  async fetch(req, env) {
    const u = new URL(req.url), carnet = env.CARNET, origine = new URL(carnet).origin;
    const cors = { 'Access-Control-Allow-Origin': origine, Vary: 'Origin' };
    const dit = (o, status = 200) => Response.json(o, { status, headers: { ...cors, 'Cache-Control': 'no-store' } });
    const min = env.MINUTEUR.get(env.MINUTEUR.idFromName('carnet'));
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' } });
    if (req.method === 'GET' && u.pathname === '/') return new Response(page(carnet, u.host), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'", 'Referrer-Policy': 'no-referrer' } });
    if (req.method === 'GET' && u.pathname === '/cle') return dit({ cle: await min.clePublique(), version: VERSION });
    if (req.method === 'POST' && (u.pathname === '/plan' || u.pathname === '/etat')) {
      if (req.headers.get('Origin') !== origine) return dit({ erreur: 'origine' }, 403);
      const b = await req.text();
      let p = null;
      try { if (b.length <= 4096) p = lis(JSON.parse(b), carnet); } catch {}
      if (!p) return dit({ erreur: 'demande' }, 400);
      const id = b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(p.sub.e))).slice(0, 22);
      if (u.pathname === '/etat') return dit({ dernier: await min.etat(id) });
      return dit({ ok: p.items.length, dernier: await min.plan(id, p.sub, p.items) });
    }
    return dit({ erreur: 'inconnu' }, 404);
  }
};
