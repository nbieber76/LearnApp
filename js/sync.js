// Abgleich über das Repository. Jedes Gerät schreibt nur seine eigene, verschlüsselte Datei im Zweig "daten".
const REPO = 'nbieber76/LearnApp', ZWEIG = 'daten', API = `https://api.github.com/repos/${REPO}/contents/stand`;
const te = new TextEncoder(), td = new TextDecoder(), schluessel = new Map();
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function key(pw, salt) {
  const k = pw + '|' + b64(salt);
  if (!schluessel.has(k)) {
    const roh = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']);
    schluessel.set(k, await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, roh, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
  }
  return schluessel.get(k);
}
export async function verschluessele(obj, pw, salt) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pw, salt), te.encode(JSON.stringify(obj)));
  return JSON.stringify({ v: 1, salt: b64(salt), iv: b64(iv), ct: b64(new Uint8Array(ct)) });
}
export async function entschluessele(text, pw) {
  const o = JSON.parse(text);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(o.iv) }, await key(pw, ub64(o.salt)), ub64(o.ct));
  return JSON.parse(td.decode(pt));
}
export function neuesPasswort() {
  const z = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(20));
  return [...r].map(x => z[x % z.length]).join('').replace(/(.{5})(?=.)/g, '$1-');
}
export const codeAus = z => 'LA1.' + b64(te.encode(JSON.stringify([z.token, z.pw])));
export function ausCode(c) { try { const [token, pw] = JSON.parse(td.decode(ub64(c.trim().replace(/^LA1\./, '')))); return token && pw ? { token, pw } : null; } catch { return null; } }

async function ruf(z, url, opt = {}) {
  let r;
  try { r = await fetch(url, { cache: 'no-store', ...opt, headers: { Authorization: `Bearer ${z.token}`, Accept: 'application/vnd.github+json', ...opt.headers } }); }
  catch { throw new Error('Keine Verbindung. Dein Stand bleibt auf dem Gerät und wird später abgeglichen.'); }
  if (r.status === 401) throw new Error('GitHub lehnt den Zugangsschlüssel ab. Ist er abgelaufen oder unvollständig kopiert?');
  if (r.status === 403) throw new Error('Der Zugangsschlüssel darf hier nicht schreiben. Er braucht „Contents: Read and write“ für LearnApp.');
  return r;
}
/** z: Zugang {token, pw}; lokal: {geraet, salt, eigene[], fremd{}, shas{}, hoch}. Gibt die geänderten Felder zurück. */
export async function gleicheAb(z, lokal) {
  const r = await ruf(z, `${API}?ref=${ZWEIG}`);
  if (r.status !== 404 && !r.ok) throw new Error(`GitHub antwortet mit Fehler ${r.status}.`);
  const dateien = r.status === 404 ? [] : (await r.json()).filter(f => f.name.endsWith('.json'));
  const fremd = { ...lokal.fremd }, shas = { ...lokal.shas }, name = lokal.geraet + '.json';
  for (const f of dateien) {
    if (f.name === name || shas[f.name] === f.sha) continue;
    const a = await ruf(z, `${API}/${f.name}?ref=${ZWEIG}`, { headers: { Accept: 'application/vnd.github.raw+json' } });
    if (!a.ok) throw new Error(`GitHub antwortet mit Fehler ${a.status}.`);
    try { fremd[f.name] = await entschluessele(await a.text(), z.pw); }
    catch { throw new Error('Das Passwort passt nicht zum gespeicherten Lernstand. Nutze auf allen Geräten dasselbe.'); }
    shas[f.name] = f.sha;
  }
  let hoch = lokal.hoch; const anzahl = lokal.eigene.length;
  if (anzahl && anzahl !== hoch) {
    const inhalt = b64(te.encode(await verschluessele(lokal.eigene.slice(0, anzahl), z.pw, ub64(lokal.salt))));
    const p = await ruf(z, `${API}/${name}`, { method: 'PUT', body: JSON.stringify({ message: 'Lernstand', branch: ZWEIG, content: inhalt, sha: dateien.find(f => f.name === name)?.sha }) });
    if (p.status === 404) throw new Error('Der Zugangsschlüssel hat keinen Schreibzugriff auf LearnApp.');
    if (!p.ok) throw new Error(`Speichern fehlgeschlagen (Fehler ${p.status}). Der nächste Versuch läuft automatisch.`);
    hoch = anzahl;
  }
  return { fremd, shas, hoch };
}
