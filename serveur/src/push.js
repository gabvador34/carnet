/* Web Push : signature VAPID (RFC 8292) et chiffrement aes128gcm (RFC 8291), avec l'API crypto des navigateurs. */
const te = new TextEncoder();
export const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const deB64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const colle = (...l) => {
  const r = new Uint8Array(l.reduce((n, a) => n + a.length, 0));
  let i = 0;
  for (const a of l) { r.set(a, i); i += a.length; }
  return r;
};
const hkdf = async (salt, cle, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', cle, 'HKDF', false, ['deriveBits']), n * 8));

/* clés de signature du serveur, créées une fois pour toutes */
export const nouvellesCles = async () => {
  const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { pub: b64u(await crypto.subtle.exportKey('raw', p.publicKey)), prv: await crypto.subtle.exportKey('jwk', p.privateKey) };
};

export const vapid = async (cles, endpoint, sub, t = Date.now()) => {
  const j = o => b64u(te.encode(JSON.stringify(o)));
  const corps = j({ typ: 'JWT', alg: 'ES256' }) + '.' + j({ aud: new URL(endpoint).origin, exp: Math.floor(t / 1000) + 12 * 3600, sub });
  const k = await crypto.subtle.importKey('jwk', cles.prv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return `vapid t=${corps}.${b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(corps)))}, k=${cles.pub}`;
};

/* texte lisible seulement par l'appareil abonné. sel et paire ne se donnent que dans les tests */
export const chiffre = async (texte, p256dh, auth, sel = crypto.getRandomValues(new Uint8Array(16)), paire = null) => {
  paire ??= await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const ua = deB64u(p256dh), moi = new Uint8Array(await crypto.subtle.exportKey('raw', paire.publicKey));
  const commun = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, paire.privateKey, 256));
  const ikm = await hkdf(deB64u(auth), commun, colle(te.encode('WebPush: info\0'), ua, moi), 32);
  const cek = await hkdf(sel, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const iv = await hkdf(sel, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), colle(te.encode(texte), new Uint8Array([2])));
  return colle(sel, new Uint8Array([0, 0, 16, 0, moi.length]), moi, new Uint8Array(c));
};
